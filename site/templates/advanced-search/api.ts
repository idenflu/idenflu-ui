import { dateOf } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { createTickets, detailOf, savedQueries, type SavedQuery, type Ticket } from "./data";
import { fields, isQuery, isReady, type Condition, type Match, type Query } from "./query";
import { readJson, writeJson } from "./storage";

export type SearchResult = { rows: Ticket[]; total: number };

function meets(ticket: Ticket, { field, operator, values: [first = "", second = ""], values }: Condition): boolean {
  const value = ticket[field];
  if (fields[field].type === "text") {
    const text = String(value).toLowerCase();
    const word = first.toLowerCase();
    if (operator === "equals") return text === word;
    return text.includes(word) === (operator === "contains");
  }
  if (operator === "in" || operator === "notIn") return values.includes(String(value)) === (operator === "in");
  if (operator === "recent") {
    // 오늘까지 포함한 일수입니다.
    const today = new Date();
    return value >= dateOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() - Number(first) + 1));
  }
  // 날짜는 YYYY-MM-DD라 문자열 순서가 시간 순서와 같습니다.
  const [low, high] = fields[field].type === "number" ? [Number(first), Number(second)] : [first, second];
  if (operator === "between") return value >= low && value <= high;
  if (operator === "gte" || operator === "from") return value >= low;
  if (operator === "lte" || operator === "until") return value <= low;
  return value === low;
}

const combine = <T>(match: Match, items: readonly T[], test: (item: T) => boolean) => (match === "all" ? items.every(test) : items.some(test));

const isSaved = (value: unknown): value is SavedQuery => {
  const { id, name, query } = (value ?? {}) as Partial<SavedQuery>;
  return typeof id === "string" && typeof name === "string" && isQuery(query) && isReady(query);
};

/**
 * 저장한 조건은 사용자마다 따로 보관합니다. 예제라 이 브라우저에 두지만, 실제 앱에서는 서버가 로그인한
 * 사용자를 확인하고 저장하세요. 그러면 다른 기기에서도 같은 조건을 씁니다.
 */
export function createSearchApi(empty: boolean) {
  let tickets = empty ? [] : createTickets();
  // '데이터 없이 시작'에서는 브라우저에 저장해 둔 조건을 건드리지 않습니다.
  const memory = new Map<string, SavedQuery[]>();
  const read = (user: string): SavedQuery[] => {
    if (empty) return memory.get(user) ?? [];
    const stored = readJson("localStorage", `${user}:saved`);
    return Array.isArray(stored) ? stored.filter(isSaved) : savedQueries[user] ?? [];
  };
  const write = (user: string, next: SavedQuery[]) => {
    if (empty) memory.set(user, next);
    else try {
      writeJson("localStorage", `${user}:saved`, next);
    } catch {
      throw new Rejection("이 브라우저에 저장할 수 없습니다. 저장 공간과 사이트 데이터 설정을 확인하세요.");
    }
    return next;
  };

  return {
    search: ({ match, groups }: Query, signal: AbortSignal) => respond("read", (): SearchResult => ({
      rows: tickets.filter((ticket) => !groups.length || combine(match, groups, (group) => combine(group.match, group.conditions, (condition) => meets(ticket, condition)))),
      total: tickets.length,
    }), signal),

    /** 삭제된 문의는 조회 실패와 구분하도록 ticket이 null입니다. */
    detail: (id: string, signal: AbortSignal) => respond("read", () => {
      const ticket = tickets.find((item) => item.id === id);
      return { ticket: ticket ? detailOf(ticket) : null };
    }, signal),

    /** 예제에만 있는 기능입니다. 다른 담당자가 문의를 삭제한 상황을 만들고 이 화면에는 알리지 않습니다. */
    removeElsewhere: (id: string) => { tickets = tickets.filter((ticket) => ticket.id !== id); },

    saved: (user: string, signal: AbortSignal) => respond("read", () => read(user), signal),

    save: (user: string, name: string, favorite: boolean, query: Query) => respond("write", () => {
      const current = read(user);
      if (current.some((item) => item.name === name)) throw new Rejection("이미 저장한 이름입니다. 다른 이름을 입력해주세요.", "name");
      let order = current.length + 1;
      while (current.some((item) => item.id === `saved-${order}`)) order += 1;
      const id = `saved-${order}`;
      return { saved: write(user, [...current, { id, name, favorite, query }]), id };
    }),

    update: (user: string, id: string, change: Partial<Pick<SavedQuery, "favorite" | "query">>) => respond("write", () => {
      const current = read(user);
      if (!current.some((item) => item.id === id)) throw new Rejection("다른 창에서 삭제한 조건입니다. 새로고침하면 목록에서 사라집니다.");
      return write(user, current.map((item) => (item.id === id ? { ...item, ...change } : item)));
    }),

    remove: (user: string, id: string) => respond("write", () => write(user, read(user).filter((item) => item.id !== id))),
  };
}

export type SearchApi = ReturnType<typeof createSearchApi>;
