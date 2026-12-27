import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { documents as sampleDocuments, type ApprovalDocument, type DocumentValues, type HistoryItem } from "./data";
import { check, currentApprover } from "./rules";

/**
 * 화면이 사용하는 요청 목록입니다. 모든 함수의 me는 요청한 사람이며, 실제 앱에서는 보내지 않고 서버가 로그인
 * 정보로 확인합니다. 저장한 뒤에는 그 사람이 볼 수 있는 최신 문서 목록을 반환합니다.
 */
export function createApprovalsApi(empty: boolean) {
  let documents: ApprovalDocument[] = empty ? [] : structuredClone(sampleDocuments);
  let sequence = 119;

  /** 기안한 문서와, 상신되어 자신의 차례가 왔거나 이미 처리한 문서만 볼 수 있습니다. */
  const visible = (me: string) => documents.filter((item) =>
    item.author === me || currentApprover(item) === me || item.history.some((entry) => entry.by === me));
  const put = (document: ApprovalDocument) => {
    documents = [document, ...documents.filter((item) => item.id !== document.id)];
  };
  /** 상신한 뒤에는 내용이 바뀌지 않아야 하므로 작성 중이거나 반려된 문서만 고칩니다. */
  const write = (me: string, id: string | null, values: DocumentValues): ApprovalDocument => {
    const current = documents.find((item) => item.id === id);
    if (id && (!current || current.author !== me)) throw new Rejection("고칠 수 있는 문서가 아닙니다.");
    if (current?.status === "pending" || current?.status === "approved") throw new Rejection("이미 상신한 문서는 고칠 수 없습니다.");
    return {
      ...structuredClone(values), id: current?.id ?? `AP-2026-${(sequence += 1)}`, author: me, updatedAt: now(),
      status: current?.status ?? "draft", approvedCount: current?.approvedCount ?? 0, history: current?.history ?? [],
    };
  };

  return {
    list: (me: string, signal: AbortSignal) => respond("read", () => visible(me), signal),

    /** 작성 중인 문서는 빠진 값이 있어도 저장합니다. 반려된 문서는 결재자도 보고 있으므로 다시 상신할 때만 바꿉니다. */
    saveDraft: (me: string, id: string | null, values: DocumentValues) => respond("write", () => {
      const saved = write(me, id, values);
      if (saved.status !== "draft") throw new Rejection("반려된 문서는 임시 저장할 수 없습니다. 고친 뒤 다시 상신해주세요.");
      put(saved);
      return { documents: visible(me), id: saved.id };
    }),

    /** 처음 상신하거나 반려된 문서를 다시 상신합니다. 결재는 첫 결재자부터 시작합니다. */
    submit: (me: string, id: string | null, values: DocumentValues) => respond("write", () => {
      const [issue] = check(values, me);
      if (issue) throw new Rejection(issue.message, issue.field);
      const saved = write(me, id, values);
      const action: HistoryItem["action"] = saved.history.length ? "resubmitted" : "submitted";
      put({ ...saved, status: "pending", approvedCount: 0, history: [...saved.history, { at: saved.updatedAt, by: me, action }] });
      return { documents: visible(me), id: saved.id };
    }),

    decide: (me: string, id: string, action: "approved" | "rejected", comment: string) => respond("write", () => {
      const current = documents.find((item) => item.id === id);
      if (!current || currentApprover(current) !== me) throw new Rejection("이미 처리했거나 결재할 차례가 아닌 문서입니다.");
      if (action === "rejected" && !comment) throw new Rejection("반려 사유를 입력해주세요.", "comment");
      const approvedCount = current.approvedCount + (action === "approved" ? 1 : 0), at = now();
      put({
        ...current, approvedCount, updatedAt: at,
        status: action === "rejected" ? "rejected" : approvedCount === current.approvers.length ? "approved" : "pending",
        history: [...current.history, { at, by: me, action, ...(comment && { comment }) }],
      });
      return visible(me);
    }),

    /** 상신한 적이 있는 문서는 이력을 남겨야 하므로 지우지 않습니다. */
    removeDraft: (me: string, id: string) => respond("write", () => {
      documents = documents.filter((item) => item.id !== id || item.author !== me || item.status !== "draft");
      return visible(me);
    }),
  };
}

export type ApprovalsApi = ReturnType<typeof createApprovalsApi>;
