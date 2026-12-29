import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, Select, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useFocusFallback, useLast, useLoad, useView, type Loaded, type Situations } from "../shared/hooks";
import { messageOf, Rejection } from "../shared/server";
import { createJobsApi, startOutcomes, Unconfirmed, type Job, type JobsApi, type StartOutcome, type Work } from "./api";
import { Customers } from "./Customers";
import type { JobKind } from "./data";
import { JobDetail } from "./JobDetail";
import { JobList, type Filter, type JobHandlers } from "./JobList";
import { countOf, isActive, titleOf } from "./labels";
import { PendingRequest, type Unsettled } from "./PendingRequest";

const views = [{ value: "jobs", label: "작업 현황" }, { value: "customers", label: "거래처" }] as const;
type View = (typeof views)[number]["value"];

/**
 * 끝나지 않은 작업이 있는 동안만 다시 조회합니다. 조회가 실패하면 마지막 상태를 남기고 멈춥니다.
 * paused이면 보낸 조회를 취소해, 저장보다 먼저 보낸 조회의 응답이 저장 결과를 덮어쓰지 않게 합니다.
 */
function usePolling(work: Loaded<Work>, load: JobsApi["work"], paused: boolean) {
  const [lost, setLost] = React.useState(false);
  const { data } = work;
  const active = !!data?.jobs.some(isActive);
  const latest = React.useRef(work.replace);
  React.useEffect(() => { latest.current = work.replace; });
  React.useEffect(() => {
    if (!active || paused || lost) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      load(controller.signal).then(
        (next) => { if (!controller.signal.aborted) latest.current(next); },
        () => { if (!controller.signal.aborted) setLost(true); },
      );
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [data, active, paused, lost, load]);
  return { lost: lost && active, reconnect: () => setLost(false) };
}

let requests = 0;
/** 서버가 같은 요청을 두 번 접수하지 않도록 시작할 때마다 새 번호를 붙입니다. */
const createRequestId = () => `R-${Date.now().toString(36)}-${(requests += 1)}`;

/** 진행 중이던 작업이 끝나면 어느 메뉴에 있든 한 번 알립니다. */
function useFinishNotice(jobs: Job[] | undefined, onFinish: (job: Job) => void) {
  const before = React.useRef<Job[]>([]);
  const notify = React.useRef(onFinish);
  React.useEffect(() => { notify.current = onFinish; });
  React.useEffect(() => {
    if (!jobs) return;
    const running = before.current.filter(isActive).map((job) => job.id);
    before.current = jobs;
    for (const job of jobs) if (running.includes(job.id) && (job.status === "done" || job.status === "failed")) notify.current(job);
  }, [jobs]);
}

function Operations({ api, view, onViewChange, opened, onOpenedChange, unsettled, onUnsettledChange }: {
  api: JobsApi; view: View; onViewChange: (view: View) => void; opened: string | null; onOpenedChange: (id: string | null) => void;
  /** 접수 여부를 모르는 시작 요청입니다. 메뉴를 옮기거나 조회에 실패해도 남도록 App이 보관합니다. */
  unsettled: Unsettled | null; onUnsettledChange: (request: Unsettled | null) => void;
}) {
  const toast = useToast();
  const work = useLoad(api.work);
  const [saving, setSaving] = React.useState(false);
  const { lost, reconnect } = usePolling(work, api.work, saving || unsettled?.state === "unknown");
  const [filter, setFilter] = React.useState<Filter>("all");
  const [returnTo, setReturnTo] = React.useState<string | null>(null);
  const [cancelling, setCancelling] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<string | null>(null);
  const [failure, setFailure] = React.useState<JobHandlers["failure"]>(null);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [outcome, setOutcome] = React.useState<StartOutcome>("accepted");
  const [settling, setSettling] = React.useState(false);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const notice = React.useRef<HTMLElement>(null);
  const keepFocus = useFocusFallback(heading, cancelling !== null);
  const keepNotice = useFocusFallback(notice);
  const jobs = work.data?.jobs;
  const find = (id: string | null) => jobs?.find((job) => job.id === id);
  const shown = view === "jobs" ? find(opened) : undefined;
  const target = find(useLast(cancelling));

  /** onSaved는 새 목록을 표시하는 렌더링에 함께 반영할 변경입니다. */
  const save = async (request: Promise<Work>, onSaved?: () => void) => {
    setSaving(true);
    try {
      const next = await request;
      onSaved?.();
      work.replace(next);
      reconnect();
      return next;
    } finally {
      setSaving(false);
    }
  };
  const open = (id: string) => {
    toast.dismiss(id);
    setFailure(null);
    onOpenedChange(id);
    onViewChange("jobs");
  };
  /** 알림의 id는 작업 번호입니다. 같은 작업의 이전 알림을 새 상태로 바꿉니다. */
  const announce = (job: Job, severity: "info" | "success" | "warning", message: string) => toast.show({
    id: job.id, severity, message,
    action: shown?.id === job.id ? undefined : <Button size="sm" variant="outline" color="secondary" onClick={() => open(job.id)}>작업 보기</Button>,
  });
  useFinishNotice(jobs, (job) => {
    const failed = countOf(job, "failed");
    announce(job, failed ? "warning" : "success", failed
      ? `${titleOf(job)}을 마쳤습니다. ${failed}곳에 보내지 못했습니다.` : `${titleOf(job)}을 마쳤습니다. ${job.items.length}곳에 모두 보냈습니다.`);
  });

  /** 접수되면 true를 반환합니다. 응답을 받지 못하면 같은 번호로 확인할 수 있게 요청을 남기고 false를 반환합니다. */
  const start = async (kind: JobKind, ids: string[], requestId: string) => {
    setOutcome("accepted");
    try {
      const { jobs: next } = await save(api.start(kind, ids, requestId), () => {
        setSelected([]);
        onUnsettledChange(null);
      });
      announce(next.find((job) => job.requestId === requestId)!, "info", `${ids.length}곳에 보내기 시작했습니다.`);
      return true;
    } catch (error) {
      if (!(error instanceof Unconfirmed)) throw error;
      onUnsettledChange({ requestId, kind, ids, state: "unknown", failure: "" });
      return false;
    }
  };
  // 확인하거나 목록을 다시 조회한 결과에 같은 번호의 작업이 있으면 접수된 것입니다. 새로 시작하지 않고 그 작업에 연결합니다.
  const linked = unsettled && jobs?.find((job) => job.requestId === unsettled.requestId);
  const settle = React.useRef<(job: Job) => void>(() => {});
  React.useEffect(() => {
    settle.current = (job) => {
      onUnsettledChange(null);
      setSelected([]);
      announce(job, "success", `이미 접수된 작업입니다. 다시 보내지 않고 ${job.id}에 연결했습니다.`);
      keepFocus();
    };
  });
  React.useEffect(() => { if (linked) settle.current(linked); }, [linked]);
  const check = async () => {
    if (!unsettled) return;
    setSettling(true);
    try {
      const next = await save(api.lookup());
      if (next.jobs.some((job) => job.requestId === unsettled.requestId)) return;
      onUnsettledChange({ ...unsettled, state: "absent", failure: "" });
      keepNotice();
    } catch {
      onUnsettledChange({ ...unsettled, failure: "처리 여부도 확인하지 못했습니다. 연결을 확인한 뒤 다시 확인하세요." });
    } finally {
      setSettling(false);
    }
  };
  /** 같은 번호로 보내므로 늦게 도착한 앞선 요청이 있어도 한 번만 접수됩니다. */
  const resend = async () => {
    if (!unsettled) return;
    setSettling(true);
    try {
      if (await start(unsettled.kind, unsettled.ids, unsettled.requestId)) keepFocus();
      else keepNotice();
    } catch (error) {
      onUnsettledChange({ ...unsettled, failure: error instanceof Rejection ? messageOf(error) : "이번에도 접수하지 못했습니다. 보낸 안내는 없습니다." });
    } finally {
      setSettling(false);
    }
  };

  const retry = async (job: Job) => {
    setPending(job.id);
    setFailure(null);
    try {
      await save(api.retry(job.id));
      announce(job, "info", `실패한 ${countOf(job, "failed")}곳에 다시 보냅니다.`);
      keepFocus();
    } catch (error) {
      setFailure({ id: job.id, message: messageOf(error) });
    } finally {
      setPending(null);
    }
  };
  const cancel = async (id: string) => {
    const job = (await save(api.cancel(id))).jobs.find((item) => item.id === id);
    if (job) toast.show(job.status === "cancelled"
      ? { id, severity: "success", message: `남은 ${countOf(job, "cancelled")}곳에는 보내지 않습니다.` }
      : { id, message: "취소하기 전에 모두 처리했습니다. 결과를 확인하세요." });
    setFailure(null);
    keepFocus();
  };
  const handlers: JobHandlers = { pending, failure, onRetry: (job) => void retry(job), onCancel: (job) => setCancelling(job.id) };
  const saveEmail = async (id: string, email: string) => {
    await save(api.updateEmail(id, email));
    toast.show({ severity: "success", message: "이메일을 고쳤습니다." });
  };
  const finishReturn = React.useCallback(() => setReturnTo(null), []);

  return (
    <>
      {!shown && (view === "jobs"
        ? <PageHead title="작업 현황" description="거래처에 보내는 안내의 진행 상황과 결과를 확인합니다."><Button onClick={() => onViewChange("customers")}>새 작업</Button></PageHead>
        : (
          <PageHead title="거래처" description="안내를 보낼 거래처를 고릅니다.">
            {/* 실제 앱에서는 지웁니다. 다음에 시작하는 작업 한 번의 응답을 고르는 예제입니다. */}
            <Select className="job-outcome" size="sm" label="다음 시작 응답" labelPosition="left" options={startOutcomes} value={outcome}
              onValueChange={(value) => {
                setOutcome(value as StartOutcome);
                api.simulateStart(value as StartOutcome);
              }} />
          </PageHead>
        ))}
      {unsettled && (
        <PendingRequest request={unsettled} pending={settling} region={notice} onCheck={() => void check()} onResend={() => void resend()}
          onDiscard={() => {
            onUnsettledChange(null);
            keepFocus();
          }} />
      )}
      {work.loading && <Skeleton shape="rounded" height={420} />}
      {work.failed && <LoadError target="작업과 거래처를" onRetry={work.reload} />}
      {lost && (
        <Alert severity="warning" role="alert"
          action={<Button size="sm" variant="outline" color="secondary" onClick={() => { reconnect(); keepFocus(); }}>다시 연결</Button>}>
          <AlertTitle>진행 상황을 갱신하지 못했습니다</AlertTitle>
          <AlertDescription>작업은 서버에서 계속 처리합니다. 화면에는 마지막으로 확인한 상태가 남아 있습니다.</AlertDescription>
        </Alert>
      )}
      {shown && work.data && (
        <JobDetail key={shown.id} job={shown} customers={work.data.customers} heading={heading} handlers={handlers} onSaveEmail={saveEmail}
          onBack={() => {
            setReturnTo(shown.id);
            setFailure(null);
            onOpenedChange(null);
          }} />
      )}
      {!shown && work.data && view === "jobs" && (
        <JobList jobs={work.data.jobs} filter={filter} onFilterChange={setFilter} heading={heading} returnTo={returnTo} onReturned={finishReturn}
          onOpen={open} onStart={() => onViewChange("customers")} handlers={handlers} />
      )}
      {work.data && view === "customers" && (
        <Customers work={work.data} heading={heading} selected={selected} onSelectedChange={setSelected} blocked={unsettled !== null} notice={notice}
          onSaveEmail={saveEmail} onOpenJob={open} onStart={(kind, ids) => start(kind, ids, createRequestId())} />
      )}
      <ConfirmAction open={cancelling !== null} onClose={() => setCancelling(null)} title="작업을 취소할까요?" confirmLabel="작업 취소" cancelLabel="계속 처리" destructive
        onConfirm={() => cancel(cancelling!)}>
        {target && (isActive(target)
          ? `이미 처리한 ${target.items.length - countOf(target, "waiting")}곳은 되돌릴 수 없습니다. 남은 ${countOf(target, "waiting")}곳에는 보내지 않습니다.`
          : "그사이 작업이 끝나 취소할 곳이 없습니다.")}
      </ConfirmAction>
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const [opened, setOpened] = React.useState<string | null>(null);
  const [unsettled, setUnsettled] = React.useState<Unsettled | null>(null);
  const { api, key, situations } = useExample(createJobsApi);
  const startOver = (next: () => void) => () => {
    setUnsettled(null);
    next();
  };
  // 조회에 실패해도 확인할 요청은 남깁니다. 데이터를 바꿀 때만 비웁니다.
  const reset: Situations = { ...situations, showEmpty: startOver(situations.showEmpty), restore: startOver(situations.restore) };
  return (
    <AppFrame service="한빛유통" views={views} view={view} situations={reset}
      onViewChange={(next) => {
        setOpened(null);
        setView(next);
      }}>
      <Operations key={key} api={api} view={view} onViewChange={setView} opened={opened} onOpenedChange={setOpened}
        unsettled={unsettled} onUnsettledChange={setUnsettled} />
    </AppFrame>
  );
}
