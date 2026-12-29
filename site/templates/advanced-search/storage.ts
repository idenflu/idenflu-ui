import { sortIds, users, type SortId } from "./data";
import { isQuery, isReady, type Query } from "./query";

type Area = "localStorage" | "sessionStorage";
const prefix = "idenflu-template-advanced-search:";

/** 저장한 값이 없거나 읽을 수 없으면 null입니다. */
export function readJson(area: Area, key: string): unknown {
  try {
    return JSON.parse(window[area].getItem(prefix + key) ?? "null");
  } catch {
    return null;
  }
}

/** 저장 공간이 없거나 브라우저가 막으면 오류를 던집니다. */
export const writeJson = (area: Area, key: string, value: unknown) => window[area].setItem(prefix + key, JSON.stringify(value));

export function clearStorage(area: Area) {
  try {
    for (const key of Object.keys(window[area])) if (key.startsWith(prefix)) window[area].removeItem(key);
  } catch {
    // 저장소를 쓸 수 없으면 지울 값도 없습니다.
  }
}

/** 결과 표에서 고른 정렬과 페이지입니다. */
export type ResultView = { sort: { columnId: SortId; direction: "asc" | "desc" } | null; page: number; pageSize: number };
export const pageSizes = [10, 20, 50];
export const firstView: ResultView = { sort: { columnId: "receivedOn", direction: "desc" }, page: 1, pageSize: pageSizes[0] };
/**
 * 작성 중인 조건(draft), 결과에 적용한 조건(applied), 불러온 저장 조건과 결과 표의 상태를 나눠 보관합니다. 상세를 보고
 * 돌아오거나 새로고침한 같은 탭에서 이어서 씁니다.
 */
export type Session = { draft: Query; applied: Query; savedId: string | null; view: ResultView };

function readView(value: unknown): ResultView {
  const { sort, page, pageSize } = (value ?? {}) as Partial<ResultView>;
  const sorted = sort && sortIds.includes(sort.columnId) && (sort.direction === "asc" || sort.direction === "desc");
  return {
    sort: sorted ? { columnId: sort.columnId, direction: sort.direction } : sort === null ? null : firstView.sort,
    page: Number.isInteger(page) && page! > 0 ? page! : 1,
    pageSize: pageSizes.includes(pageSize!) ? pageSize! : firstView.pageSize,
  };
}

export function readSession(user: string): Session | null {
  const { draft, applied, savedId, view } = (readJson("sessionStorage", `${user}:session`) ?? {}) as Partial<Session>;
  if (!isQuery(applied) || !isReady(applied)) return null;
  return { draft: isQuery(draft) ? draft : applied, applied, savedId: typeof savedId === "string" ? savedId : null, view: readView(view) };
}

const writeQuietly = (key: string, value: unknown) => {
  try {
    writeJson("sessionStorage", key, value);
  } catch {
    // 새로고침 뒤에 이어 쓰지 못할 뿐, 지금 검색에는 영향이 없습니다.
  }
};
export const writeSession = (user: string, session: Session) => writeQuietly(`${user}:session`, session);

/** 상세를 열 때의 스크롤 위치입니다. 상세에서 새로고침한 뒤 돌아와도 같은 곳을 보여 줍니다. */
export const readScroll = (user: string) => Number(readJson("sessionStorage", `${user}:scroll`)) || 0;
export const writeScroll = (user: string, top: number) => writeQuietly(`${user}:scroll`, Math.round(top));

export const readUser = () => {
  const user = readJson("sessionStorage", "user");
  return users.find((item) => item.value === user)?.value ?? users[0].value;
};
export const writeUser = (user: string) => writeQuietly("user", user);
