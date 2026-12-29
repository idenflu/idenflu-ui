import { dateOf, now, won } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { createDeals, me, reps, type ActivityInput, type Deal, type DealInput, type EventKind, type LostInput, type OpenStage, type WonInput } from "./data";
import { checkActivity, checkDeal, checkLost, checkWon, isOpen, repName, stageOf, type Issues } from "./rules";

/** 카드에서 바꿀 수 있는 값입니다. 수주와 실주는 금액이나 사유가 필요해 따로 처리합니다. */
export type DealPatch = { columnId: OpenStage } | { assigneeId: string };

/** 화면의 검사를 지나쳐도 서버가 같은 규칙을 다시 확인합니다. */
const verify = (issues: Issues) => {
  const [issue] = Object.entries(issues);
  if (issue) throw new Rejection(issue[1], issue[0]);
};

/**
 * 화면이 사용하는 요청 목록입니다. 저장한 뒤에는 바뀐 기회만 반환합니다. 실제 앱에서는 함수 안을 fetch 호출로
 * 바꾸고, 처리한 사람은 로그인 정보로 확인하세요.
 */
export function createSalesApi(empty: boolean) {
  let deals: Deal[] = empty ? [] : createDeals();
  let sequence = 309;
  const today = () => dateOf(new Date());
  const find = (id: string) => {
    const deal = deals.find((item) => item.id === id);
    if (!deal) throw new Rejection("없는 영업 기회입니다. 목록을 다시 조회해주세요.");
    return deal;
  };
  const running = (id: string) => {
    const deal = find(id);
    if (!isOpen(deal.columnId)) throw new Rejection("마감한 기회입니다. 상세에서 다시 진행한 뒤 바꿔주세요.");
    return deal;
  };
  const log = (deal: Deal, next: Partial<Deal>, kind: EventKind, text: string, note = ""): Deal => ({
    ...deal, ...next, events: [{ id: `${deal.id}-${deal.events.length + 1}`, at: now(), by: me, kind, text, ...(note.trim() && { note: note.trim() }) }, ...deal.events],
  });
  const put = (changed: Deal[]) => {
    deals = deals.map((deal) => changed.find((item) => item.id === deal.id) ?? deal);
    return changed;
  };
  const moved = (deal: Deal, to: string) => `${stageOf(deal.columnId).title} → ${stageOf(to).title}`;

  return {
    deals: (signal: AbortSignal) => respond("read", () => deals, signal),

    create: (input: DealInput) => respond("write", () => {
      verify(checkDeal(input, today()));
      const id = `D-${(sequence += 1)}`;
      const deal: Deal = {
        id, title: input.title.trim(), customer: input.customer, columnId: "lead", assigneeId: input.assigneeId, amount: Number(input.amount), expectedOn: input.expectedOn!, next: null,
        events: [{ id: `${id}-1`, at: now(), by: me, kind: "created", text: "영업 기회 등록" }],
      };
      deals = [...deals, deal];
      return deal;
    }),

    /** 여러 건은 모두 바꾸거나 하나도 바꾸지 않습니다. 이미 그 값인 기회는 이력을 남기지 않습니다. */
    update: (ids: string[], patch: DealPatch) => respond("write", () => {
      if ("assigneeId" in patch && !reps.some((rep) => rep.id === patch.assigneeId)) throw new Rejection("목록에 없는 담당자입니다. 다른 사람을 골라주세요.");
      return put(ids.map(running).map((deal) => {
        if ("columnId" in patch) return deal.columnId === patch.columnId ? deal : log(deal, patch, "stage", moved(deal, patch.columnId));
        return deal.assigneeId === patch.assigneeId ? deal : log(deal, patch, "assignee", `${repName(deal.assigneeId)} → ${repName(patch.assigneeId)}`);
      }));
    }),

    win: (id: string, input: WonInput) => respond("write", () => {
      const deal = running(id);
      verify(checkWon(input));
      const amount = Number(input.amount);
      return put([log(deal, { columnId: "won", amount, next: null }, "stage", moved(deal, "won"), [`계약 금액 ${won(amount)}`, input.note.trim()].filter(Boolean).join(" · "))]);
    }),

    lose: (id: string, input: LostInput) => respond("write", () => {
      const deal = running(id);
      verify(checkLost(input));
      return put([log(deal, { columnId: "lost", next: null }, "stage", moved(deal, "lost"), [input.reason, input.note.trim()].filter(Boolean).join(" · "))]);
    }),

    /** 마감한 기회를 협상 단계로 되돌립니다. 앞선 마감 기록은 이력에 남습니다. */
    reopen: (id: string) => respond("write", () => {
      const deal = find(id);
      if (isOpen(deal.columnId)) throw new Rejection("이미 진행 중인 기회입니다.");
      return put([log(deal, { columnId: "negotiation" }, "stage", moved(deal, "negotiation"), "다시 진행")]);
    }),

    /** 활동을 기록하면 약속했던 후속 활동을 마친 것으로 보고 새 약속으로 바꿉니다. */
    addActivity: (id: string, input: ActivityInput) => respond("write", () => {
      const deal = find(id);
      verify(checkActivity(input, today()));
      const next = input.nextOn && isOpen(deal.columnId) ? { on: input.nextOn, text: input.nextText.trim() } : null;
      const done = log(deal, { next }, "activity", input.type, input.content);
      return put([next ? log(done, {}, "followup", `${next.on} 예정`, next.text) : done]);
    }),
  };
}

export type SalesApi = ReturnType<typeof createSalesApi>;
