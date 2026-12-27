import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Button, Chip, DescriptionList, DescriptionListItem, Dialog, DialogActions, DialogContent, DialogTitle, Heading,
  TextArea, useToast,
} from "@idenflu/idf-ui-react";
import { Rejection, messageOf } from "../shared/server";
import { useLast } from "../shared/hooks";
import type { ApprovalsApi } from "./api";
import { documentTypes, type ApprovalDocument } from "./data";
import { actions, currentApprover, lastRejection, nameOf, statusOf, summaryOf, titleOf } from "./rules";

type Decision = "approved" | "rejected";

/** 승인 의견은 비울 수 있지만 반려하려면 기안자가 고칠 수 있게 사유를 적어야 합니다. */
function DecisionDialog({ document, decision, onClose, onDecide }: {
  document: ApprovalDocument;
  decision: Decision | null;
  onClose: () => void;
  onDecide: (decision: Decision, comment: string) => Promise<void>;
}) {
  const shown = useLast(decision) ?? "approved";
  const rejecting = shown === "rejected";
  const [comment, setComment] = React.useState("");
  const [issue, setIssue] = React.useState("");
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const formId = React.useId();
  React.useEffect(() => {
    if (decision) { setComment(""); setIssue(""); setFailure(""); }
  }, [decision]);
  const report = (message: string) => {
    setIssue(message);
    field.current?.focus();
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (rejecting && !comment.trim()) return report("반려 사유를 입력해주세요.");
    setPending(true);
    setFailure("");
    try {
      await onDecide(shown, comment.trim());
    } catch (error) {
      if (error instanceof Rejection && error.field) report(error.message);
      else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  const next = document.approvers[document.approvedCount + 1];
  return (
    <Dialog open={decision !== null} size={480} initialFocusRef={field} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogTitle>{rejecting ? "문서 반려" : "문서 승인"}</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <p>‘{titleOf(document)}’ 문서를 {rejecting ? `${nameOf(document.author)}님에게 돌려보냅니다.` : next ? `승인하고 ${nameOf(next)}님에게 넘깁니다.` : "승인하고 결재를 마칩니다."}</p>
          <TextArea ref={field} label={rejecting ? "반려 사유" : "결재 의견"} required={rejecting} rows={4} maxLength={200} value={comment} error={issue} readOnly={pending}
            helperText={rejecting ? "무엇을 고쳐야 하는지 적어주세요. 결재 이력에 남습니다." : "비워 두어도 됩니다. 결재 이력에 남습니다."}
            onChange={(event) => { setComment(event.target.value); setIssue(""); }} />
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} color={rejecting ? "danger" : "primary"} loading={pending}>{rejecting ? "반려" : "승인"}</Button>
      </DialogActions>
    </Dialog>
  );
}

/** 결재자마다 이번 상신에서의 상태를 표시합니다. */
function stepOf(document: ApprovalDocument, index: number) {
  if (index < document.approvedCount) return { label: "승인", color: "success" } as const;
  if (index > document.approvedCount || document.status === "draft") return { label: "대기", color: "neutral" } as const;
  return document.status === "rejected" ? { label: "반려", color: "danger" } as const : { label: "결재 차례", color: "info" } as const;
}

export function DocumentDetail({ api, me, document, onBack, onEdit, onDecided }: {
  api: ApprovalsApi;
  me: string;
  document: ApprovalDocument;
  onBack: () => void;
  onEdit: () => void;
  onDecided: (documents: ApprovalDocument[]) => void;
}) {
  const toast = useToast();
  const [decision, setDecision] = React.useState<Decision | null>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => heading.current?.focus(), []);
  const status = statusOf(document), rejection = lastRejection(document), mine = document.author === me;

  const decide = async (action: Decision, comment: string) => {
    const next = await api.decide(me, document.id, action, comment);
    toast.show({ severity: "success", message: `‘${titleOf(document)}’ 문서를 ${actions[action]}했습니다.` });
    onDecided(next);
  };
  return (
    <>
      <div className="app-page-head">
        <div>
          <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{titleOf(document)}</Heading>
          <p className="app-note">{document.id} · {documentTypes[document.type]}</p>
        </div>
        <Button variant="outline" color="secondary" onClick={onBack}>목록으로</Button>
      </div>
      {rejection && (
        <Alert severity="danger" action={mine && <Button size="sm" variant="outline" color="secondary" onClick={onEdit}>수정해서 다시 상신</Button>}>
          <AlertTitle>{nameOf(rejection.by)}님이 반려했습니다</AlertTitle>
          <AlertDescription>{rejection.comment}</AlertDescription>
        </Alert>
      )}
      <div className="apv-detail">
        <section className="app-stack" aria-labelledby="apv-content">
          <Heading as="h2" size="sm" id="apv-content">신청 내용</Heading>
          <DescriptionList labelPosition="left">
            <DescriptionListItem label="상태"><Chip size="sm" color={status.color}>{status.label}</Chip></DescriptionListItem>
            <DescriptionListItem label="기안자">{nameOf(document.author)}</DescriptionListItem>
            <DescriptionListItem label={document.type === "leave" ? "휴가 기간" : "금액"}><span className="app-number">{summaryOf(document)}</span></DescriptionListItem>
          </DescriptionList>
          <p className="apv-body">{document.body}</p>
        </section>
        <div className="app-stack apv-side">
          <section className="app-stack" aria-labelledby="apv-line">
            <Heading as="h2" size="sm" id="apv-line">결재선</Heading>
            <ol className="apv-line">
              {document.approvers.map((approver, index) => {
                const step = stepOf(document, index);
                return (
                  <li key={approver} aria-current={step.label === "결재 차례" ? "step" : undefined}>
                    <span><span className="app-sub">{index + 1}차</span>{nameOf(approver)}</span>
                    <Chip size="sm" color={step.color}>{step.label}</Chip>
                  </li>
                );
              })}
            </ol>
          </section>
          <section className="app-stack" aria-labelledby="apv-history">
            <Heading as="h2" size="sm" id="apv-history">결재 이력</Heading>
            <ol className="apv-history">
              {document.history.map((entry, index) => (
                <li key={index}>
                  <strong>{nameOf(entry.by)} {actions[entry.action]}</strong>
                  <span className="app-sub">{entry.at}</span>
                  {entry.comment && <p>{entry.comment}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
      {currentApprover(document) === me && (
        <div className="apv-actions">
          <Button variant="outline" color="danger" onClick={() => setDecision("rejected")}>반려</Button>
          <Button onClick={() => setDecision("approved")}>승인</Button>
        </div>
      )}
      <DecisionDialog document={document} decision={decision} onClose={() => setDecision(null)} onDecide={decide} />
    </>
  );
}
