import { agents, type Customer, type EntryKind, type Ticket, type TicketStatus } from "./data";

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
