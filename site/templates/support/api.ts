import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { agents, customers, reasons, tickets as sampleTickets, type Desk, type Entry, type Ticket } from "./data";
import { canReply } from "./rules";

export type Transfer = { to: string; reason: string; text: string };

/**
 * 화면이 사용하는 요청 목록입니다. 모든 저장 함수의 me는 요청한 사람이며, 실제 앱에서는 보내지 않고 서버가
 * 로그인 정보로 확인합니다. 저장한 뒤에는 최신 상담 목록을 반환합니다.
 */
export function createSupportApi(empty: boolean) {
  const desk: Desk = empty ? { tickets: [], customers: [] } : structuredClone({ tickets: sampleTickets, customers });

  const find = (id: string) => {
    const ticket = desk.tickets.find((item) => item.id === id);
    if (!ticket) throw new Rejection("상담을 찾을 수 없습니다. 목록에서 다시 확인해주세요.");
    return ticket;
  };
  /** 다른 사람이 먼저 처리했을 수 있으므로 저장할 때 담당자를 다시 확인합니다. */
  const mine = (me: string, id: string) => {
    const ticket = find(id);
    if (ticket.assignee !== me) throw new Rejection("담당자만 처리할 수 있는 상담입니다.");
    return ticket;
  };
  /** 상담을 바꾸면서 내역에 기록하고 목록 맨 앞으로 옮깁니다. */
  const record = (ticket: Ticket, change: Partial<Ticket>, entry: Omit<Entry, "at">) => {
    const at = now();
    desk.tickets = [{ ...ticket, ...change, updatedAt: at, entries: [...ticket.entries, { at, ...entry }] }, ...desk.tickets.filter((item) => item.id !== ticket.id)];
    return desk;
  };

  return {
    load: (signal: AbortSignal) => respond("read", () => desk, signal),

    take: (me: string, id: string) => respond("write", () => {
      const ticket = find(id);
      if (ticket.assignee) throw new Rejection("다른 담당자가 먼저 맡은 상담입니다.");
      return record(ticket, { assignee: me, status: "open" }, { kind: "taken", by: me });
    }),

    /** 답변은 고객에게 보내고 회신을 기다립니다. 메모는 담당자가 아니어도 남기며 상태를 바꾸지 않습니다. */
    write: (me: string, id: string, kind: "reply" | "memo", text: string) => respond("write", () => {
      const ticket = find(id);
      if (!text) throw new Rejection("내용을 입력해주세요.", "text");
      if (kind === "reply" && !canReply(ticket, me)) throw new Rejection("담당자만 답변을 보낼 수 있습니다.");
      return record(ticket, kind === "reply" ? { status: "waiting" } : {}, { kind, by: me, text });
    }),

    setDone: (me: string, id: string, done: boolean) => respond("write", () =>
      record(mine(me, id), { status: done ? "done" : "open" }, { kind: done ? "done" : "reopened", by: me })),

    /** 담당자만 바꾸고 상태와 내역은 그대로 넘깁니다. */
    transfer: (me: string, id: string, { to, reason, text }: Transfer) => respond("write", () => {
      const ticket = mine(me, id);
      if (!agents.some((agent) => agent.value === to && agent.value !== me && !agent.away)) throw new Rejection("상담을 받을 수 있는 담당자를 골라주세요.", "to");
      if (!(reasons as readonly string[]).includes(reason)) throw new Rejection("이관 사유를 골라주세요.", "reason");
      if (reason === "기타" && !text) throw new Rejection("이관하는 이유를 적어주세요.", "text");
      return record(ticket, { assignee: to }, { kind: "transfer", by: me, to, reason, ...(text && { text }) });
    }),
  };
}

export type SupportApi = ReturnType<typeof createSupportApi>;
