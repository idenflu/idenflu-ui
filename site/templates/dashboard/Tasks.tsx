import * as React from "react";
import {
  Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Alert, EmptyState, Heading, Segmented, Skeleton, TextArea, useToast,
} from "@idenflu/idf-ui-react";
import { LoadError, PageHead } from "../shared/AppFrame";
import { useFocusFallback, useLast, type Loaded } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { DashboardApi } from "./api";
import type { Task } from "./data";
import { branchName, taskKinds } from "./labels";

/** 반려하려면 요청한 사람에게 보일 이유가 필요합니다. */
function RejectDialog({ task, onClose, onReject }: { task: Task | null; onClose: () => void; onReject: (task: Task, reason: string) => Promise<void> }) {
  const shown = useLast(task);
  const [reason, setReason] = React.useState("");
  const [issue, setIssue] = React.useState("");
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const formId = React.useId();
  React.useEffect(() => {
    if (task) { setReason(""); setIssue(""); setFailure(""); }
  }, [task]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!shown || pending) return;
    if (!reason.trim()) {
      setIssue("반려 사유를 입력해주세요.");
      field.current?.focus();
      return;
    }
    setPending(true);
    setFailure("");
    try {
      await onReject(shown, reason.trim());
      onClose();
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={!!task} size={480} initialFocusRef={field} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogTitle>요청 반려</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <p>{shown && `${branchName(shown.branch)}의 ‘${shown.title}’ 요청을 반려합니다.`}</p>
          <TextArea ref={field} label="반려 사유" required rows={4} maxLength={200} value={reason} error={issue} readOnly={pending}
            helperText={`${shown?.requester ?? "요청한 사람"}에게 그대로 전달합니다.`}
            onChange={(event) => { setReason(event.target.value); setIssue(""); }} />
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 사유는 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} color="danger" loading={pending}>반려</Button>
      </DialogActions>
    </Dialog>
  );
}

export function Tasks({ api, tasks }: { api: DashboardApi; tasks: Loaded<Task[]> }) {
  const toast = useToast();
  const [filter, setFilter] = React.useState("waiting");
  const [approving, setApproving] = React.useState<string | null>(null);
  const [rejecting, setRejecting] = React.useState<Task | null>(null);
  const [failure, setFailure] = React.useState<{ id: string; message: string } | null>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, rejecting !== null);
  const all = tasks.data ?? [];
  const waiting = all.filter((task) => task.state === "waiting");
  const shown = filter === "waiting" ? waiting : all.filter((task) => task.state !== "waiting");

  const decide = async (task: Task, state: "approved" | "rejected", reason?: string) => {
    tasks.replace(await api.decide(task.id, state, reason));
    toast.show({ severity: "success", message: `‘${task.title}’ 요청을 ${state === "approved" ? "승인" : "반려"}했습니다.` });
    keepFocus();
  };
  const approve = async (task: Task) => {
    setApproving(task.id);
    setFailure(null);
    try {
      await decide(task, "approved");
    } catch (error) {
      setFailure({ id: task.id, message: messageOf(error) });
    } finally {
      setApproving(null);
    }
  };

  return (
    <>
      <PageHead title="승인 요청" description="매장에서 올린 환불, 할인, 영업시간 변경을 확인하고 처리합니다." />
      {tasks.failed && <LoadError target="승인 요청을" onRetry={tasks.reload} />}
      {tasks.loading && <Skeleton shape="rounded" height={320} />}
      {tasks.data && (
        <section className="app-stack" aria-labelledby="dash-list-title">
          <div className="app-section-head">
            <Heading as="h2" size="sm" ref={heading} id="dash-list-title" tabIndex={-1}>
              {filter === "waiting" ? "기다리는 요청" : "처리한 요청"} {shown.length}건
            </Heading>
            <Segmented label="처리 상태" size="sm" value={filter} onValueChange={setFilter}
              options={[{ value: "waiting", label: "대기" }, { value: "done", label: "처리 완료" }]} />
          </div>
          {shown.length === 0 ? (
            <EmptyState titleAs="p" title={filter === "waiting" ? "기다리는 요청이 없습니다" : "처리한 요청이 없습니다"}
              description={filter === "waiting" ? "새 요청이 들어오면 여기에 나타납니다." : "승인하거나 반려한 요청이 여기에 쌓입니다."} />
          ) : (
            <ul className="dash-tasks app-surface">
              {shown.map((task) => (
                <li key={task.id}>
                  <div className="app-stack dash-task-body">
                    <div className="app-row">
                      <Heading as="h3" size="sm">{task.title}</Heading>
                      <Chip size="sm" variant="outline">{taskKinds[task.kind]}</Chip>
                      {task.state !== "waiting" && <Chip size="sm" color={task.state === "approved" ? "success" : "danger"}>{task.state === "approved" ? "승인" : "반려"}</Chip>}
                    </div>
                    <p>{task.detail}</p>
                    <span className="app-sub">{branchName(task.branch)} · {task.requester} · {task.requestedAt}</span>
                    {task.reason && <p className="dash-reason">반려 사유: {task.reason}</p>}
                    {failure?.id === task.id && <Alert severity="danger" role="alert">{failure.message}</Alert>}
                  </div>
                  {task.state === "waiting" ? (
                    <div className="app-row">
                      <Button variant="outline" color="secondary" disabled={approving !== null} aria-label={`${task.title} 반려`} onClick={() => setRejecting(task)}>반려</Button>
                      <Button loading={approving === task.id} disabled={approving !== null} aria-label={`${task.title} 승인`} onClick={() => void approve(task)}>승인</Button>
                    </div>
                  ) : <span className="app-sub">{task.decidedAt} 처리</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <RejectDialog task={rejecting} onClose={() => setRejecting(null)} onReject={(task, reason) => decide(task, "rejected", reason)} />
    </>
  );
}
