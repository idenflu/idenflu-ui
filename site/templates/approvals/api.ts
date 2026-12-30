import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { documents as sampleDocuments, type ApprovalDocument, type DocumentValues, type HistoryItem } from "./data";
import { canFinalize, canRecall, check, currentStep, dutyOf, methodOf, nameOf, roundOf, waitingApprovers } from "./rules";

export type Decision = "approved" | "rejected" | "finalized";

/** 다른 사람이 먼저 처리해 요청을 실행하지 않았습니다. 화면을 맞출 수 있게 최신 문서를 함께 전합니다. */
export class Conflict extends Rejection {
  constructor(message: string, readonly documents: ApprovalDocument[]) {
    super(message);
  }
}

/**
 * 화면이 사용하는 요청 목록입니다. 모든 함수의 me는 요청한 사람이며, 실제 앱에서는 보내지 않고 서버가 로그인
 * 정보로 확인합니다. 저장한 뒤에는 그 사람이 볼 수 있는 최신 문서 목록을 반환합니다.
 */
export function createApprovalsApi(empty: boolean) {
  let documents: ApprovalDocument[] = empty ? [] : structuredClone(sampleDocuments);
  let sequence = 119;

  /** 기안한 문서, 지금 처리할 수 있는 문서와 본인이나 대결자가 이미 처리한 문서만 볼 수 있습니다. */
  const visible = (me: string) => documents.filter((item) =>
    item.author === me || dutyOf(item, me) || item.history.some((entry) => entry.by === me || entry.behalfOf === me));
  const put = (document: ApprovalDocument) => {
    documents = [document, ...documents.filter((item) => item.id !== document.id)];
  };
  const record = (current: ApprovalDocument, status: ApprovalDocument["status"], entry: Omit<HistoryItem, "at">) => {
    const at = now(), next = { ...current, status, updatedAt: at, history: [...current.history, { at, ...entry }] };
    // 이 단계에서 마지막으로 승인했고 다음 단계가 없으면 결재를 마칩니다.
    put(status === "pending" && currentStep(next) < 0 ? { ...next, status: "approved" } : next);
  };
  /** 요청한 일을 할 수 없으면 먼저 처리된 결과를 알려 줍니다. 회차가 다르면 결재자가 본 내용이 아닙니다. */
  const current = (me: string, id: string, round: number, allowed: (document: ApprovalDocument) => unknown, action: string) => {
    const document = documents.find((item) => item.id === id);
    if (!document) throw new Rejection("문서를 찾을 수 없습니다. 목록에서 다시 확인해주세요.");
    if (roundOf(document) === round && allowed(document)) return document;
    const last = document.history[document.history.length - 1];
    throw new Conflict(`${nameOf(last.by)}님이 먼저 ${methodOf(last)}했습니다. ${action}하지 않고 최신 상태를 불러왔습니다.`, structuredClone(visible(me)));
  };
  /** 상신한 뒤에는 내용이 바뀌지 않아야 하므로 작성 중이거나 돌아온 문서만 고칩니다. */
  const write = (me: string, id: string | null, values: DocumentValues): ApprovalDocument => {
    const saved = documents.find((item) => item.id === id);
    if (id && (!saved || saved.author !== me)) throw new Rejection("고칠 수 있는 문서가 아닙니다.");
    if (saved?.status === "pending" || saved?.status === "approved") throw new Rejection("이미 상신한 문서는 고칠 수 없습니다.");
    return {
      ...structuredClone(values), id: saved?.id ?? `AP-2026-${(sequence += 1)}`, author: me, updatedAt: now(),
      status: saved?.status ?? "draft", history: saved?.history ?? [],
    };
  };

  return {
    list: (me: string, signal: AbortSignal) => respond("read", () => visible(me), signal),

    /** 작성 중인 문서는 빠진 값이 있어도 저장합니다. 상신한 적이 있는 문서는 다시 상신할 때만 바꿉니다. */
    saveDraft: (me: string, id: string | null, values: DocumentValues) => respond("write", () => {
      const saved = write(me, id, values);
      if (saved.status !== "draft") throw new Rejection("반려되거나 회수한 문서는 임시 저장할 수 없습니다. 고친 뒤 다시 상신해주세요.");
      put(saved);
      return { documents: visible(me), id: saved.id };
    }),

    /** 처음 상신하거나 돌아온 문서를 다시 상신합니다. 결재는 첫 단계부터 시작합니다. */
    submit: (me: string, id: string | null, values: DocumentValues) => respond("write", () => {
      const [issue] = check(values, me);
      if (issue) throw new Rejection(issue.message, issue.field);
      const saved = write(me, id, values);
      record(saved, "pending", { by: me, action: saved.history.length ? "resubmitted" : "submitted" });
      return { documents: visible(me), id: saved.id };
    }),

    /** 병렬 단계에서는 한 명이라도 반려하면 문서를 돌려보내고, 모두 승인해야 다음 단계로 넘어갑니다. */
    decide: (me: string, id: string, round: number, action: Decision, comment: string) => respond("write", () => {
      const document = current(me, id, round, (item) => dutyOf(item, me), action === "rejected" ? "반려" : action === "finalized" ? "전결" : "승인");
      if (action === "rejected" && !comment) throw new Rejection("반려 사유를 입력해주세요.", "comment");
      if (action === "finalized" && !canFinalize(document, me)) throw new Rejection("전결할 수 있는 문서가 아닙니다. 금액과 결재 단계를 확인해주세요.");
      const duty = dutyOf(document, me)!;
      record(document, action === "approved" ? "pending" : action === "finalized" ? "approved" : "rejected",
        { by: me, action, ...(duty !== me && { behalfOf: duty }), ...(comment && { comment }) });
      return visible(me);
    }),

    recall: (me: string, id: string, round: number) => respond("write", () => {
      record(current(me, id, round, (item) => canRecall(item, me), "회수"), "recalled", { by: me, action: "recalled" });
      return visible(me);
    }),

    /** 상신한 적이 있는 문서는 이력을 남겨야 하므로 지우지 않습니다. */
    removeDraft: (me: string, id: string) => respond("write", () => {
      documents = documents.filter((item) => item.id !== id || item.author !== me || item.status !== "draft");
      return visible(me);
    }),

    /**
     * 예제에만 있는 기능입니다. 다른 화면에서 먼저 처리한 상황을 만들고 이 화면에는 알리지 않습니다. 회수할 수 있는
     * 문서는 기안자가 보고 있으면 결재자가 승인하고, 결재자가 보고 있으면 기안자가 회수합니다.
     */
    actElsewhere: (me: string, id: string) => {
      const document = documents.find((item) => item.id === id);
      if (!document || !canRecall(document, document.author)) return;
      if (document.author === me) record(document, "pending", { by: waitingApprovers(document)[0], action: "approved" });
      else record(document, "recalled", { by: document.author, action: "recalled" });
    },
  };
}

export type ApprovalsApi = ReturnType<typeof createApprovalsApi>;
