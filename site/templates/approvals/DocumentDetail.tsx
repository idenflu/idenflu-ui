import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Button, Chip, DescriptionList, DescriptionListItem, Dialog, DialogActions, DialogContent, DialogTitle, Heading,
  TextArea, useToast,
} from "@idenflu/idf-ui-react";
import { CheckIcon, FileTextIcon, KeyboardArrowLeftIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { Rejection, messageOf } from "../shared/server";
import { useFocusFallback, useLast } from "../shared/hooks";
import { Conflict, type ApprovalsApi, type Decision } from "./api";
import { documentTypes, type ApprovalDocument } from "./data";
import {
  actions, canFinalize, canRecall, currentStep, decisionOf, delegationOf, dutyOf, finalLimitText, lastRejection, methodOf, nameOf, namesOf, roundOf, statusOf,
  summaryOf, titleOf, waitingApprovers, withRounds,
} from "./rules";

/** 승인하면 문서가 어디로 가는지 알려 줍니다. */
function outcomeOf(document: ApprovalDocument, me: string, decision: Decision) {
  const target = `‘${titleOf(document)}’ 문서를`;
  if (decision === "rejected") return `${target} ${nameOf(document.author)}님에게 돌려보냅니다.`;
  const step = currentStep(document), later = document.line.slice(step + 1);
  if (decision === "finalized") return `${target} 전결로 마칩니다. 남은 ${namesOf(later.flat())}의 결재는 생략합니다.`;
  const together = waitingApprovers(document).filter((approver) => approver !== dutyOf(document, me));
  if (together.length) return `${target} 승인합니다. ${namesOf(together)}도 승인해야 이 단계가 끝납니다.`;
  return later.length ? `${target} 승인하고 ${namesOf(later[0])}에게 넘깁니다.` : `${target} 승인하고 결재를 마칩니다.`;
}

/** 승인 의견은 비울 수 있지만 반려하려면 기안자가 고칠 수 있게 사유를 적어야 합니다. */
function DecisionDialog({ document, me, decision, onClose, onDecide }: {
  document: ApprovalDocument;
  me: string;
  decision: Decision | null;
  onClose: () => void;
  onDecide: (decision: Decision, comment: string) => Promise<void>;
}) {
  const shown = useLast(decision) ?? "approved";
  // 처리한 뒤 창이 닫히는 동안 문구가 다음 단계의 내용으로 바뀌지 않게 합니다.
  const outcome = useLast(decision && outcomeOf(document, me, decision));
  const behalfOf = useLast(decision && (dutyOf(document, me) ?? me));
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
  return (
    <Dialog open={decision !== null} size={480} initialFocusRef={field} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogTitle>문서 {actions[shown]}</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <p>{outcome}</p>
          {behalfOf && behalfOf !== me && <p>{nameOf(behalfOf)}님을 대신해 처리합니다. 결재 이력에 두 사람의 이름이 모두 남습니다.</p>}
          <TextArea ref={field} label={rejecting ? "반려 사유" : "결재 의견"} required={rejecting} rows={4} maxLength={200} value={comment} error={issue} readOnly={pending}
            helperText={rejecting ? "무엇을 고쳐야 하는지 적어주세요. 결재 이력에 남습니다." : "비워 두어도 됩니다. 결재 이력에 남습니다."}
            onChange={(event) => { setComment(event.target.value); setIssue(""); }} />
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} color={rejecting ? "danger" : "primary"} loading={pending}>{actions[shown]}</Button>
      </DialogActions>
    </Dialog>
  );
}

/** 결재자마다 이번 회차에서의 상태를 표시합니다. */
function stateOf(document: ApprovalDocument, step: number, approver: string) {
  const entry = decisionOf(document, approver);
  if (entry) return { label: methodOf(entry), color: entry.action === "rejected" ? "danger" : "success" } as const;
  // 전결한 뒤의 단계와, 병렬 단계에서 다른 사람이 반려해 처리하지 않은 자리입니다.
  if (document.status === "approved") return { label: "전결로 생략", color: "neutral" } as const;
  if (document.status === "rejected") return { label: "처리 안 함", color: "neutral" } as const;
  return currentStep(document) === step ? { label: "결재 차례", color: "info" } as const : { label: "대기", color: "neutral" } as const;
}

function ApprovalLine({ document, enhanced }: { document: ApprovalDocument; enhanced: boolean }) {
  return (
    <ol className={enhanced ? "stages" : "apv-line"}>
      {enhanced && (
        <li className="stage stage-done">
          <i aria-hidden="true"><CheckIcon /></i>
          <div><strong>{nameOf(document.author)}</strong><small>기안 완료</small></div>
        </li>
      )}
      {document.line.map((step, order) => {
        const parallel = step.length > 1, done = step.filter((approver) => decisionOf(document, approver)?.action === "approved").length;
        const current = currentStep(document) === order;
        const completed = done === step.length;
        const people = step.map((approver) => {
          const state = stateOf(document, order, approver), entry = decisionOf(document, approver);
          const delegation = state.label === "결재 차례" ? delegationOf(document, approver) : undefined;
          const note = entry?.behalfOf ? `${nameOf(entry.by)}님이 대결`
            : delegation && `${delegation.reason} 중 · ${delegation.end}까지 ${nameOf(delegation.to)}님 대결 가능`;
          return enhanced ? (
            <div key={approver}>
              <strong>{nameOf(approver)}</strong>
              <small>{state.label}{note && ` · ${note}`}</small>
            </div>
          ) : (
            <div key={approver} className="apv-approver">
              <span>{nameOf(approver)}{note && <span className="app-sub">{note}</span>}</span>
              <Chip size="sm" color={state.color}>{state.label}</Chip>
            </div>
          );
        });
        if (enhanced) return (
          <li key={order} className={`stage${current ? " now" : completed ? " stage-done" : ""}`} aria-current={current ? "step" : undefined}>
            <i aria-hidden="true">{completed ? <CheckIcon /> : order + 1}</i>
            <div>
              <span className="app-hidden">{order + 1}차</span>
              {parallel && <small>병렬 {step.length}명 중 {done}명 승인</small>}
              {people}
            </div>
          </li>
        );
        return (
          <li key={order} aria-current={current ? "step" : undefined}>
            <span className="app-sub">{order + 1}차{parallel && ` · 병렬 ${step.length}명 중 ${done}명 승인`}</span>
            {people}
          </li>
        );
      })}
    </ol>
  );
}

export function DocumentDetail({ api, me, document, enhanced, preview, onBegin, onBack, onEdit, onDecided, onChange, onConflict }: {
  api: ApprovalsApi;
  enhanced: boolean;
  preview: boolean;
  onBegin: () => void;
  me: string;
  document: ApprovalDocument;
  onBack: () => void;
  onEdit: () => void;
  /** 결재해서 내 차례가 끝났습니다. */
  onDecided: (documents: ApprovalDocument[]) => void;
  /** 문서는 계속 열어 두고 내용만 바꿉니다. */
  onChange: (documents: ApprovalDocument[]) => void;
  onConflict: (conflict: Conflict) => void;
}) {
  const toast = useToast();
  const [decision, setDecision] = React.useState<Decision | null>(null);
  const [recalling, setRecalling] = React.useState(false);
  const [raced, setRaced] = React.useState(false);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, recalling || decision !== null);
  React.useEffect(() => {
    if (!preview && !decision) heading.current?.focus();
  }, [preview]);
  const begin = (action: Decision) => {
    // 첫 문서를 미리 보는 중에도 결재를 시작하면 폭이 달라져도 이 문서를 계속 엽니다.
    onBegin();
    setDecision(action);
  };
  const status = statusOf(document), rejection = lastRejection(document), mine = document.author === me;
  const duty = dutyOf(document, me), recallable = canRecall(document, me), round = roundOf(document);
  const editButton = mine && <Button size="sm" variant="outline" color="secondary" onClick={onEdit}>수정해서 다시 상신</Button>;

  /** 먼저 처리된 결과가 있으면 창을 닫고 최신 상태를 보여 줍니다. 다른 실패는 창에서 다시 시도합니다. */
  const settle = async (request: () => Promise<void>) => {
    try {
      await request();
    } catch (error) {
      if (!(error instanceof Conflict)) throw error;
      setDecision(null);
      setRecalling(false);
      onConflict(error);
      keepFocus();
    }
  };
  const decide = (action: Decision, comment: string) => settle(async () => {
    const next = await api.decide(me, document.id, round, action, comment);
    toast.show({ severity: "success", message: `‘${titleOf(document)}’ 문서를 ${actions[action]}했습니다.` });
    onDecided(next);
  });
  const recall = () => settle(async () => {
    onChange(await api.recall(me, document.id, round));
    toast.show({ severity: "success", message: `‘${titleOf(document)}’ 문서를 회수했습니다.` });
    keepFocus();
  });
  const history = (
    <ol className="apv-history">
      {withRounds(document.history).map(({ entry, round: at }, index) => (
        <li key={index}>
          <strong>{nameOf(entry.by)} {methodOf(entry)}</strong>
          <span className="app-sub">{at}회차 · {entry.at}</span>
          {entry.behalfOf && <span className="app-sub">원래 결재권자 {nameOf(entry.behalfOf)}</span>}
          {entry.action === "finalized" && <span className="app-sub">남은 결재 단계 생략</span>}
          {entry.comment && <p>{entry.comment}</p>}
        </li>
      ))}
    </ol>
  );
  return (
    <>
      {enhanced ? (
        <>
          <div className="doc-top">
            <span><FileTextIcon />{documentTypes[document.type]} <span className="light-id">{document.id}</span></span>
            <Button variant="ghost" color="secondary" size="sm" onClick={onBack}><KeyboardArrowLeftIcon />목록으로</Button>
          </div>
          <div className="doc-heading">
            <h2 tabIndex={-1} ref={heading}>{titleOf(document)}</h2>
            <Chip color={status.color} size="sm">{status.label}</Chip>
          </div>
          <div className="byline">
            <span className="initial" aria-hidden="true">{nameOf(document.author).slice(0, 1)}</span>
            <b>{nameOf(document.author)}</b> 기안 <i />{document.history[0]?.at.replace(/-/g, ".")}
          </div>
        </>
      ) : (
        <div className="app-page-head">
          <div>
            <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{titleOf(document)}</Heading>
            <p className="app-note">{document.id} · {documentTypes[document.type]}</p>
          </div>
          <Button variant="outline" color="secondary" onClick={onBack}>목록으로</Button>
        </div>
      )}
      {rejection && (
        <Alert severity="danger" action={editButton}>
          <AlertTitle>{nameOf(rejection.by)}님이 반려했습니다</AlertTitle>
          <AlertDescription>{rejection.comment}</AlertDescription>
        </Alert>
      )}
      {document.status === "recalled" && (
        <Alert severity="warning" action={editButton}>
          <AlertTitle>{mine ? "회수한 문서입니다" : `${nameOf(document.author)}님이 회수했습니다`}</AlertTitle>
          <AlertDescription>다시 상신하기 전에는 결재할 수 없습니다.</AlertDescription>
        </Alert>
      )}
      <div className="apv-detail">
        <section className="app-stack" aria-labelledby="apv-content">
          {enhanced ? (
            <>
              <div className="doc-value">
                <span>{document.type === "leave" ? "휴가 기간" : "신청 금액"}</span><strong>{summaryOf(document)}</strong>
              </div>
              <h3 className="doc-h" id="apv-content">신청 내용</h3>
            </>
          ) : (
            <>
              <Heading as="h2" size="sm" id="apv-content">신청 내용</Heading>
              <DescriptionList labelPosition="left">
                <DescriptionListItem label="상태"><Chip size="sm" color={status.color}>{status.label}</Chip></DescriptionListItem>
                <DescriptionListItem label="기안자">{nameOf(document.author)}</DescriptionListItem>
                <DescriptionListItem label={document.type === "leave" ? "휴가 기간" : "금액"}><span className="app-number">{summaryOf(document)}</span></DescriptionListItem>
              </DescriptionList>
            </>
          )}
          <p className="apv-body">{document.body}</p>
        </section>
        <div className="app-stack apv-side">
          <section className="app-stack" aria-labelledby="apv-line">
            <Heading as={enhanced ? "h3" : "h2"} size="sm" id="apv-line">결재선</Heading>
            <ApprovalLine document={document} enhanced={enhanced && document.status === "pending"} />
          </section>
          <section className="app-stack" aria-labelledby="apv-history">
            {enhanced ? (
              <details className="history-open">
                <summary id="apv-history">결재 이력 <span>{document.history.length}</span></summary>
                {history}
              </details>
            ) : <><Heading as="h2" size="sm" id="apv-history">결재 이력</Heading>{history}</>}
          </section>
        </div>
      </div>
      {(duty || recallable) && (
        <div className="apv-actions">
          <p className="apv-policy">
            {recallable && "첫 결재자가 처리하기 전까지 회수할 수 있습니다."}
            {duty && duty !== me && `${nameOf(duty)}님의 ${delegationOf(document, duty)?.reason} 기간에 대신 처리합니다. 대결로는 전결할 수 없습니다.`}
            {canFinalize(document, me) && `${finalLimitText(me)} 이하 문서이므로 남은 결재를 생략하고 전결할 수 있습니다.`}
          </p>
          {recallable && <Button variant="outline" color="secondary" onClick={() => setRecalling(true)}>회수</Button>}
          {duty && <Button variant="outline" color="danger" onClick={() => begin("rejected")}>반려</Button>}
          {canFinalize(document, me) && <Button variant="outline" onClick={() => begin("finalized")}>전결</Button>}
          {duty && <Button onClick={() => begin("approved")}>승인</Button>}
        </div>
      )}
      {canRecall(document, document.author) && (duty || recallable) && (
        // 실제 앱에서는 지웁니다. 두 사람이 동시에 처리하는 상황을 한 화면에서 확인하는 예제입니다.
        <details className="demo-condition" open={!enhanced || raced}>
          <summary>동시 처리 예제</summary>
          <section className="apv-race" aria-label="동시에 처리하는 예제">
            <p>{raced
              ? `다른 화면에서 ${recallable ? "결재자가 먼저 승인했습니다" : "기안자가 먼저 회수했습니다"}. 이 화면은 아직 이전 상태입니다. ${recallable ? "회수" : "승인이나 반려"}를 눌러 결과를 확인하세요.`
              : `${recallable ? "결재자가 승인하는 사이에 회수하면" : "기안자가 회수하는 사이에 결재하면"} 먼저 처리된 결과만 남습니다.`}</p>
            <Button size="sm" variant="outline" color="secondary" aria-disabled={raced || undefined}
              onClick={() => { if (!raced) { api.actElsewhere(me, document.id); setRaced(true); } }}>
              {recallable ? "결재자가 먼저 승인하게 하기" : "기안자가 먼저 회수하게 하기"}
            </Button>
          </section>
        </details>
      )}
      <DecisionDialog document={document} me={me} decision={decision} onClose={() => setDecision(null)} onDecide={decide} />
      <ConfirmAction open={recalling} onClose={() => setRecalling(false)} title="문서를 회수할까요?" confirmLabel="회수" onConfirm={recall}>
        {namesOf(waitingApprovers(document))}의 결재함에서 빠집니다. 고친 뒤 다시 상신하면 첫 단계부터 결재합니다.
      </ConfirmAction>
    </>
  );
}
