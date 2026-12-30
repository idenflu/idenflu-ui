import { dateOf, won } from "../shared/format";
import { delegations, people, type ApprovalDocument, type DocumentValues, type HistoryItem } from "./data";

export type Issue = { field: string; message: string };
export const maxSteps = 3;
export const maxParallel = 3;

/** 상신에 필요한 조건입니다. field는 포커스를 옮길 입력의 이름이며 화면 순서대로 확인합니다. */
export function check(values: DocumentValues, author: string): Issue[] {
  const issues: Issue[] = [];
  const need = (field: string, valid: unknown, message: string) => {
    if (!valid) issues.push({ field, message });
  };
  need("title", values.title.trim(), "제목을 입력해주세요.");
  if (values.type === "leave") need("period", values.period[0] && values.period[1], "휴가 시작일과 종료일을 입력해주세요.");
  else need("amount", Number(values.amount) >= 1, "금액을 1원 이상 입력해주세요.");
  need("body", values.body.trim(), "신청 내용을 입력해주세요.");
  const used: string[] = [];
  values.line.forEach((step, order) => step.forEach((approver, index) => {
    const field = approverField(order, index);
    if (!approver) need(field, false, "결재자를 골라주세요.");
    else if (approver === author) need(field, false, "본인은 결재자로 지정할 수 없습니다.");
    else need(field, !used.includes(approver), "같은 사람을 두 번 지정할 수 없습니다.");
    used.push(approver);
  }));
  return issues;
}
export const approverField = (order: number, index: number) => `approver-${order}-${index}`;

/** 상신할 때마다 새 회차가 시작됩니다. 결재자가 본 내용과 승인할 내용이 같은지도 회차로 확인합니다. */
const opens = (entry: HistoryItem) => entry.action === "submitted" || entry.action === "resubmitted";
export const roundOf = (document: ApprovalDocument) => document.history.filter(opens).length;
export const withRounds = (history: readonly HistoryItem[]) => {
  let round = 0;
  return history.map((entry) => ({ entry, round: opens(entry) ? (round += 1) : round }));
};

/** 이번 회차에서 결재선의 approver 자리에 남은 처리 결과입니다. 대결이면 처리한 사람과 원래 결재권자가 다릅니다. */
export const decisionOf = (document: ApprovalDocument, approver: string) => withRounds(document.history)
  .find(({ entry, round }) => round === roundOf(document) && !opens(entry) && entry.action !== "recalled" && (entry.behalfOf ?? entry.by) === approver)?.entry;

/** 앞 단계의 결재자가 모두 승인해야 다음 단계가 됩니다. 진행 중이 아니면 -1입니다. */
export const currentStep = (document: ApprovalDocument) =>
  document.status === "pending" ? document.line.findIndex((step) => step.some((approver) => !decisionOf(document, approver))) : -1;
/** 지금 처리할 수 있는 원래 결재권자입니다. 병렬 단계에서는 여러 명입니다. */
export const waitingApprovers = (document: ApprovalDocument) =>
  (document.line[currentStep(document)] ?? []).filter((approver) => !decisionOf(document, approver));

/** 오늘 approver를 대신할 수 있는 위임입니다. 기안자나 이미 결재선에 있는 사람은 다른 사람의 결재까지 맡지 않습니다. */
export const delegationOf = (document: ApprovalDocument, approver: string) => {
  const today = dateOf(new Date());
  return delegations.find(({ from, to, start, end }) =>
    from === approver && start <= today && today <= end && to !== document.author && !document.line.some((step) => step.includes(to)));
};
/** me가 지금 처리할 결재선의 자리입니다. 본인의 차례가 아니면 위임받은 자리를 찾습니다. */
export const dutyOf = (document: ApprovalDocument, me: string) => {
  const waiting = waitingApprovers(document);
  return waiting.find((approver) => approver === me) ?? waiting.find((approver) => delegationOf(document, approver)?.to === me);
};

const finalLimitOf = (id: string) => people.find((person) => person.value === id)?.finalLimit ?? 0;
/**
 * 전결은 결재선에 지정된 본인만, 한도 안의 금액 문서에서, 뒤에 남은 단계를 생략할 때 합니다. 함께 검토하는
 * 사람의 의견을 건너뛰지 않도록 병렬 단계에서는 할 수 없습니다.
 */
export const canFinalize = (document: ApprovalDocument, me: string) => {
  const step = currentStep(document);
  return dutyOf(document, me) === me && document.type !== "leave" && Number(document.amount) <= finalLimitOf(me)
    && document.line[step].length === 1 && step < document.line.length - 1;
};
export const finalLimitText = (id: string) => won(finalLimitOf(id));

/** 회수는 기안자가 이번 회차의 첫 결재자가 처리하기 전까지만 할 수 있습니다. */
export const canRecall = (document: ApprovalDocument, me: string) =>
  document.status === "pending" && document.author === me && opens(document.history[document.history.length - 1]);

/** 반려되거나 회수한 문서는 기안자가 고쳐 다시 상신합니다. */
export const isReturned = (document: ApprovalDocument | undefined) => document?.status === "rejected" || document?.status === "recalled";

export const nameOf = (id: string | undefined) => people.find((person) => person.value === id)?.label ?? "";
export const namesOf = (ids: readonly string[]) => ids.map((id) => `${nameOf(id)}님`).join(", ");
export const titleOf = (values: DocumentValues) => values.title || "제목 없는 문서";
export function summaryOf({ type, amount, period }: DocumentValues) {
  if (type !== "leave") return amount ? won(Number(amount)) : "금액 미입력";
  if (!period[0] || !period[1]) return "기간 미입력";
  return period[0] === period[1] ? period[0] : `${period[0]} ~ ${period[1]}`;
}

/** 상태를 색만으로 구분하지 않도록 문구와 함께 정합니다. */
export function statusOf(document: ApprovalDocument) {
  if (document.status === "pending") {
    const [first, ...others] = waitingApprovers(document);
    return { label: `${nameOf(first)}${others.length ? ` 외 ${others.length}명` : ""} 결재 대기`, color: "info" } as const;
  }
  if (document.status === "approved") return { label: "결재 완료", color: "success" } as const;
  if (document.status === "rejected") return { label: "반려", color: "danger" } as const;
  if (document.status === "recalled") return { label: "회수", color: "warning" } as const;
  return { label: "작성 중", color: "neutral" } as const;
}
export const actions: Record<HistoryItem["action"], string> = {
  submitted: "상신", resubmitted: "재상신", approved: "승인", rejected: "반려", finalized: "전결", recalled: "회수",
};
/** 결재 이력과 결재선에서 처리 방식을 구분하는 문구입니다. */
export const methodOf = (entry: HistoryItem) => (entry.behalfOf ? `대결 ${actions[entry.action]}` : actions[entry.action]);
export const lastRejection = (document: ApprovalDocument | undefined) =>
  document?.status === "rejected" ? document.history[document.history.length - 1] : undefined;
