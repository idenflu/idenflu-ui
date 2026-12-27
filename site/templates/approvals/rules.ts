import { won } from "../shared/format";
import { people, type ApprovalDocument, type DocumentValues, type HistoryItem } from "./data";

export type Issue = { field: string; message: string };
export const maxApprovers = 3;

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
  values.approvers.forEach((approver, index) => {
    const field = `approver-${index}`;
    if (!approver) need(field, false, "결재자를 골라주세요.");
    else if (approver === author) need(field, false, "본인은 결재자로 지정할 수 없습니다.");
    else need(field, values.approvers.indexOf(approver) === index, "같은 사람을 두 번 지정할 수 없습니다.");
  });
  return issues;
}

/** 지금 결재할 사람입니다. 앞사람이 승인해야 다음 사람의 차례가 됩니다. */
export const currentApprover = (document: ApprovalDocument) =>
  document.status === "pending" ? document.approvers[document.approvedCount] : undefined;

export const nameOf = (id: string | undefined) => people.find((person) => person.value === id)?.label ?? "";
export const titleOf = (values: DocumentValues) => values.title || "제목 없는 문서";
export function summaryOf({ type, amount, period }: DocumentValues) {
  if (type !== "leave") return amount ? won(Number(amount)) : "금액 미입력";
  if (!period[0] || !period[1]) return "기간 미입력";
  return period[0] === period[1] ? period[0] : `${period[0]} ~ ${period[1]}`;
}

/** 상태를 색만으로 구분하지 않도록 문구와 함께 정합니다. */
export function statusOf(document: ApprovalDocument) {
  if (document.status === "pending") return { label: `${nameOf(currentApprover(document))} 결재 대기`, color: "info" } as const;
  if (document.status === "approved") return { label: "결재 완료", color: "success" } as const;
  if (document.status === "rejected") return { label: "반려", color: "danger" } as const;
  return { label: "작성 중", color: "neutral" } as const;
}
export const actions: Record<HistoryItem["action"], string> = { submitted: "상신", resubmitted: "재상신", approved: "승인", rejected: "반려" };
export const lastRejection = (document: ApprovalDocument | undefined) =>
  document?.status === "rejected" ? document.history[document.history.length - 1] : undefined;
