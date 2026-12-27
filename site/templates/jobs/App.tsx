import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useFocusFallback, useLast, useLoad, useView, type Loaded } from "../shared/hooks";
import { messageOf } from "../shared/server";
import { createJobsApi, type Job, type JobsApi, type Work } from "./api";
import { Customers } from "./Customers";
import { JobDetail } from "./JobDetail";
import { JobList, type Filter, type JobHandlers } from "./JobList";
import { countOf, isActive, titleOf } from "./labels";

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

function Operations({ api, view, onViewChange, opened, onOpenedChange }: {
  api: JobsApi; view: View; onViewChange: (view: View) => void; opened: string | null; onOpenedChange: (id: string | null) => void;
}) {
  const toast = useToast();
  const work = useLoad(api.work);
  const [saving, setSaving] = React.useState(false);
  const { lost, reconnect } = usePolling(work, api.work, saving);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [returnTo, setReturnTo] = React.useState<string | null>(null);
  const [cancelling, setCancelling] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<string | null>(null);
  const [failure, setFailure] = React.useState<JobHandlers["failure"]>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, cancelling !== null);
  const jobs = work.data?.jobs;
  const find = (id: string | null) => jobs?.find((job) => job.id === id);
  const shown = view === "jobs" ? find(opened) : undefined;
  const target = find(useLast(cancelling));

  const save = async (request: Promise<Work>) => {
    setSaving(true);
    try {
      const next = await request;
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
        : <PageHead title="거래처" description="안내를 보낼 거래처를 고릅니다." />)}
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
        <Customers work={work.data} heading={heading} onSaveEmail={saveEmail} onOpenJob={open}
          onStart={async (kind, ids) => announce((await save(api.start(kind, ids))).jobs[0], "info", `${ids.length}곳에 보내기 시작했습니다.`)} />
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
  const { api, key, situations } = useExample(createJobsApi);
  return (
    <AppFrame service="한빛유통" views={views} view={view} situations={situations}
      onViewChange={(next) => {
        setOpened(null);
        setView(next);
      }}>
      <Operations key={key} api={api} view={view} onViewChange={setView} opened={opened} onOpenedChange={setOpened} />
    </AppFrame>
  );
}
