import { agents, phrases, replyHours, type Customer, type EntryKind, type Ticket, type TicketStatus } from "./data";

/** 상태를 색만으로 구분하지 않도록 문구와 함께 정합니다. */
export const statuses: Record<TicketStatus, { label: string; color: "warning" | "info" | "neutral" | "success" }> = {
  new: { label: "접수", color: "warning" },
  open: { label: "처리 중", color: "info" },
  waiting: { label: "회신 대기", color: "neutral" },
  done: { label: "완료", color: "success" },
};

/** 상담 내역에서 이름 뒤에 붙이는 말입니다. */
export const actions: Record<EntryKind, string> = {
  message: "문의", reply: "답변", memo: "내부 메모", taken: "상담 맡음", transfer: "이관", done: "상담 완료", reopened: "다시 엶",
};

export const agentName = (id: string | null | undefined) => agents.find((agent) => agent.value === id)?.label ?? "담당자 없음";

/** 고객에게는 담당자 한 사람만 답합니다. 완료한 상담은 다시 연 뒤에 답합니다. */
export const canReply = (ticket: Ticket, me: string) => ticket.assignee === me && ticket.status !== "done";

export type WriteKind = "reply" | "memo";
/** 보내지 않은 답변과 메모입니다. 다른 상담을 보고 와도 이어서 쓰도록 사용자·상담·종류마다 보관합니다. */
export type Drafts = Record<string, string>;
export const draftKey = (me: string, ticket: Ticket, kind: WriteKind) => `${me}/${ticket.id}/${kind}`;

const plain = (text: string) => text.toLowerCase().replace(/[\s-]/g, "");
/** 제목, 상담 번호, 고객 이름, 회사와 연락처에서 찾습니다. 띄어쓰기와 하이픈은 무시합니다. */
export function matches(ticket: Ticket, customer: Customer | undefined, query: string) {
  return [ticket.title, ticket.id, customer?.name, customer?.company, customer?.phone].some((text) => plain(text ?? "").includes(plain(query)));
}

const minutesBetween = (from: string, to: string) => Math.round((new Date(to.replace(" ", "T")).getTime() - new Date(from.replace(" ", "T")).getTime()) / 60000);
/** 기한이 이 시간(분) 안에 오면 임박으로 표시합니다. */
const soonMinutes = 60;
const lengthOf = (minutes: number) => {
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return [hours && `${hours}시간`, (rest || !hours) && `${rest}분`].filter(Boolean).join(" ");
};

export type Deadline = { state: "over" | "soon" | "safe"; label: string; left: string; minutes: number };
/**
 * 마지막으로 답변한 뒤 처음 들어온 문의에 요금제별 시간을 더해 기한을 정합니다. 답변을 보냈거나 완료했으면 null입니다.
 * asOf는 목록과 상세가 함께 쓰는 기준 시각이라 같은 상담이 두 곳에서 다르게 보이지 않습니다.
 */
export function deadlineOf(ticket: Ticket, customer: Customer | undefined, asOf: string): Deadline | null {
  if (!customer || ticket.status === "done" || ticket.status === "waiting") return null;
  const replied = ticket.entries.map((entry) => entry.kind).lastIndexOf("reply");
  const asked = ticket.entries.slice(replied + 1).find((entry) => entry.kind === "message");
  if (!asked) return null;
  const minutes = replyHours[customer.plan] * 60 - minutesBetween(asked.at, asOf);
  if (minutes < 0) return { state: "over", label: "기한 지남", left: `${lengthOf(-minutes)} 지남`, minutes };
  return { state: minutes <= soonMinutes ? "soon" : "safe", label: minutes <= soonMinutes ? "기한 임박" : "기한 내", left: `${lengthOf(minutes)} 남음`, minutes };
}

export type Sort = "due" | "recent";
/** 기한이 이른 상담을 먼저 두고, 기한이 없는 상담은 최근에 바뀐 순서로 뒤에 둡니다. */
export const byDeadline = (deadline: (ticket: Ticket) => Deadline | null) => (a: Ticket, b: Ticket) =>
  (deadline(a)?.minutes ?? Infinity) - (deadline(b)?.minutes ?? Infinity) || (a.updatedAt < b.updatedAt ? 1 : -1);

export const maxLength = 1000;
/** 예문을 커서 위치에 넣습니다. 이미 적은 글자는 고르고 있었더라도 지우지 않습니다. 길이를 넘으면 null입니다. */
export function insertPhrase(text: string, at: number, id: string, customer: string) {
  const phrase = phrases.find((item) => item.id === id)!.text.replace("{고객}", customer);
  const before = text.slice(0, at), after = text.slice(at);
  const start = before && !before.endsWith("\n") ? `${before}\n` : before, inserted = start + phrase;
  const next = inserted + (after && !after.startsWith("\n") ? "\n" : "") + after;
  return next.length > maxLength ? null : { text: next, caret: inserted.length };
}
const blanks = phrases.flatMap((phrase) => phrase.text.match(/\[[^\]]+\]/g) ?? []);
/** 예문에서 아직 채우지 않은 자리입니다. */
export const blankOf = (text: string) => blanks.find((blank) => text.includes(blank));

/** 사용자와 상담마다 보내고 있는 요청과 실패한 이유입니다. 답변과 메모의 실패를 섞지 않도록 무엇을 보내다 실패했는지 남깁니다. */
export type RequestKind = WriteKind | "state";
export type Requests = Record<string, { pending?: RequestKind; failure?: { kind: RequestKind; message: string } }>;
