import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import * as sample from "./data";
import { currentUser, periods, type Adjustment, type Closing, type ReasonId } from "./data";
import { matchesOf, totalsOf, type Book } from "./rules";

/**
 * request는 화면이 입력을 시작할 때 정한 번호입니다. 응답을 받지 못해 같은 번호로 다시 보내면 서버가 이미
 * 반영한 조정을 찾아 한 번만 기록합니다. amount는 남은 차액과 같은 부호입니다.
 */
export type AdjustmentInput = { request: string; reference: string; amount: number; reason: ReasonId; note: string };

export function createSettlementApi(empty: boolean) {
  const ledger = empty ? [] : sample.ledger, deposits = empty ? [] : sample.deposits;
  let adjustments: Adjustment[] = empty ? [] : structuredClone(sample.adjustments);
  const closings: Record<string, Closing> = empty ? {} : structuredClone(sample.closings);
  const handled = new Set<string>();
  let sequence = adjustments.length;

  const bookOf = (id: string): Book => {
    const own = ledger.filter((item) => item.period === id), paid = deposits.filter((item) => item.period === id);
    const references = new Set([...own, ...paid].map(({ reference }) => reference));
    return {
      period: periods.find((period) => period.id === id)!, ledger: own, deposits: paid,
      adjustments: adjustments.filter(({ reference }) => references.has(reference)), closing: closings[id] ?? null,
    };
  };
  const editable = (id: string) => {
    if (closings[id]) throw new Rejection("이미 마감한 기간이라 바꿀 수 없습니다.");
    return bookOf(id);
  };

  return {
    book: (id: string, signal: AbortSignal) => respond("read", () => bookOf(id), signal),
    books: (signal: AbortSignal) => respond("read", () => (empty ? [] : periods.map(({ id }) => bookOf(id))), signal),

    adjust: (id: string, { request, reference, amount, reason, note }: AdjustmentInput) => respond("write", () => {
      if (handled.has(request)) return bookOf(id);
      const match = matchesOf(editable(id)).find((item) => item.reference === reference);
      if (!match) throw new Rejection("이 기간에 없는 거래입니다.");
      if (!Number.isInteger(amount) || amount === 0 || Math.sign(amount) !== Math.sign(match.residual) || Math.abs(amount) > Math.abs(match.residual))
        throw new Rejection("남은 차액 안에서 조정해주세요.", "amount");
      if (reason === "etc" && !note.trim()) throw new Rejection("어떤 사유인지 적어주세요.", "note");
      handled.add(request);
      adjustments = [{ id: `A-${(sequence += 1)}`, reference, amount, reason, note: note.trim(), by: currentUser, at: now() }, ...adjustments];
      return bookOf(id);
    }),

    cancelAdjustment: (id: string, adjustment: string) => respond("write", () => {
      if (!editable(id).adjustments.some((item) => item.id === adjustment)) throw new Rejection("이 기간에 없는 조정입니다.");
      adjustments = adjustments.map((item) => (item.id === adjustment && !item.canceled ? { ...item, canceled: { by: currentUser, at: now() } } : item));
      return bookOf(id);
    }),

    /** 화면에서 확인한 뒤에도 서버가 미해결 거래를 다시 셉니다. */
    close: (id: string) => respond("write", () => {
      const { open } = totalsOf(matchesOf(editable(id)));
      if (open) throw new Rejection(`미해결 거래가 ${open}건 있어 마감할 수 없습니다.`);
      closings[id] = { by: currentUser, at: now() };
      return bookOf(id);
    }),
  };
}

export type SettlementApi = ReturnType<typeof createSettlementApi>;
