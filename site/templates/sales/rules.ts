import { reps, type ActivityInput, type Deal, type DealInput, type EventKind, type LostInput, type OpenStage, type Stage, type WonInput } from "./data";

export type Issues = Record<string, string>;

export const stages: { id: Stage; title: string; color: "neutral" | "info" | "primary" | "warning" | "success" | "danger" }[] = [
  { id: "lead", title: "발굴", color: "neutral" },
  { id: "meeting", title: "상담", color: "info" },
  { id: "proposal", title: "제안", color: "primary" },
  { id: "negotiation", title: "협상", color: "warning" },
  { id: "won", title: "수주", color: "success" },
  { id: "lost", title: "실주", color: "danger" },
];
export const isOpen = (stage: string): stage is OpenStage => stage !== "won" && stage !== "lost";
export const openStages = stages.filter((stage) => isOpen(stage.id));
export const stageOf = (id: string) => stages.find((stage) => stage.id === id)!;
export const repName = (id: string) => reps.find((rep) => rep.id === id)?.name ?? "담당자 없음";
export const eventKinds: Record<EventKind, { label: string; color: "neutral" | "info" | "primary" | "success" }> = {
  created: { label: "등록", color: "neutral" },
  stage: { label: "단계 변경", color: "primary" },
  assignee: { label: "담당자 변경", color: "info" },
  activity: { label: "활동", color: "success" },
  followup: { label: "후속 활동", color: "neutral" },
};

export type Totals = { byStage: Record<Stage, { count: number; amount: number }>; open: { count: number; amount: number } };
/** 기회마다 지금 놓인 단계 한 곳에만 더합니다. 수주와 실주는 진행 중 합계에 넣지 않습니다. */
export function totalsOf(deals: readonly Pick<Deal, "columnId" | "amount">[]): Totals {
  const byStage = Object.fromEntries(stages.map((stage) => [stage.id, { count: 0, amount: 0 }])) as Totals["byStage"];
  const open = { count: 0, amount: 0 };
  for (const { columnId, amount } of deals) {
    for (const sum of isOpen(columnId) ? [byStage[columnId], open] : [byStage[columnId]]) {
      sum.count += 1;
      sum.amount += amount;
    }
  }
  return { byStage, open };
}

const amountIssue = (amount: string | null) => (!amount || Number(amount) <= 0 ? "0보다 큰 금액을 입력해주세요." : "");
const found = (issues: Issues): Issues => Object.fromEntries(Object.entries(issues).filter(([, message]) => message));

export const checkDeal = (input: DealInput, today: string) => found({
  title: input.title.trim() ? "" : "기회 이름을 입력해주세요.",
  customer: input.customer ? "" : "고객을 골라주세요.",
  amount: amountIssue(input.amount),
  expectedOn: !input.expectedOn ? "예상 계약일을 입력해주세요." : input.expectedOn < today ? "오늘이나 이후 날짜를 입력해주세요." : "",
  assigneeId: input.assigneeId ? "" : "담당자를 골라주세요.",
});
/** 다음 활동은 날짜와 할 일을 함께 적어야 남길 수 있습니다. */
export const checkActivity = (input: ActivityInput, today: string) => found({
  content: input.content.trim() ? "" : "활동 내용을 입력해주세요.",
  nextOn: input.nextText.trim() && !input.nextOn ? "다음 활동일을 입력해주세요." : input.nextOn && input.nextOn < today ? "오늘이나 이후 날짜를 입력해주세요." : "",
  nextText: input.nextOn && !input.nextText.trim() ? "다음에 할 일을 입력해주세요." : "",
});
export const checkWon = (input: WonInput) => found({ amount: amountIssue(input.amount) });
export const checkLost = (input: LostInput) => found({ reason: input.reason ? "" : "실주 사유를 골라주세요." });
