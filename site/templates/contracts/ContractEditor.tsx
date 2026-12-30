import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, Heading, Stepper, useToast } from "@idenflu/idf-ui-react";
import { PageHead } from "../shared/AppFrame";
import { useAfterPress, useFocusFallback } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import { VersionConflict, type ContractsApi, type SaveResult } from "./api";
import { ConflictDrawer } from "./ConflictDrawer";
import { createValues, type Contract, type ContractValues } from "./data";
import { check, sameValues, steps, valuesOf, type Issue } from "./rules";
import { AssigneeStep, BasicStep, ItemStep, ReviewStep, fieldId, type StepProps } from "./steps";

/** 입력을 멈추고 이만큼 지나면 초안을 저장합니다. */
const autosaveDelay = 1000;
type Outcome = "saved" | "failed" | "conflict";
const withFiles = (values: ContractValues, files: readonly File[]): ContractValues =>
  ({ ...values, attachments: [...values.attachments, ...files.map(({ name, size }) => ({ name, size }))] });

/** 오류 요약에서 고른 입력으로 옮깁니다. 묶음의 첫 입력이나 버튼에 포커스를 둡니다. */
const focusField = (field: string) =>
  document.getElementById(fieldId(field))?.querySelector<HTMLElement>("input, textarea, button")?.focus();

export function ContractEditor({ api, contract, paused, onSaved, onRegistered, onCancel, onDirtyChange, flushRef }: {
  api: ContractsApi;
  contract?: Contract;
  /** 떠날지 확인하는 동안 자동 저장을 멈춥니다. */
  paused: boolean;
  onSaved: (contracts: Contract[]) => void;
  onRegistered: () => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  /** 화면을 떠나기 전에 남은 초안을 저장합니다. 저장했으면 true를 반환합니다. */
  flushRef: React.RefObject<(() => Promise<boolean>) | null>;
}) {
  const toast = useToast();
  const afterPress = useAfterPress();
  const registered = contract?.status === "registered";
  const [values, setValues] = React.useState<ContractValues>(() => (contract ? valuesOf(contract) : createValues()));
  const [files, setFiles] = React.useState<File[]>([]);
  // 서버에 있는 값입니다. 초안을 처음 저장하면 번호를 받고, 다음부터는 같은 초안을 고칩니다.
  const [server, setServer] = React.useState(() => ({ id: contract?.id ?? null, version: contract?.version ?? null, savedAt: contract?.updatedAt, values }));
  const [key] = React.useState(() => `${Date.now()}-${Math.random()}`);
  const [step, setStep] = React.useState(0);
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const [failure, setFailure] = React.useState("");
  const [draftFailure, setDraftFailure] = React.useState("");
  // 저장하지 못한 입력입니다. 입력을 더 바꾸거나 저장 버튼을 누르기 전에는 저절로 다시 저장하지 않습니다.
  const [failed, setFailed] = React.useState<{ values: ContractValues; files: File[] } | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [pending, setPending] = React.useState<"draft" | "register" | null>(null);
  const [conflict, setConflict] = React.useState<Contract | null>(null);
  const [comparing, setComparing] = React.useState(false);
  const [target, setTarget] = React.useState<{ field?: string }>({});
  const heading = React.useRef<HTMLHeadingElement>(null);
  const summary = React.useRef<HTMLDivElement>(null);
  const keepFocus = useFocusFallback(heading, comparing);
  const held = failed !== null && failed.values === values && failed.files === files;
  const dirty = files.length > 0 || !sameValues(values, server.values);
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  // 단계를 그린 뒤에 옮깁니다. 이동할 입력이 다른 단계에 있을 수 있습니다.
  React.useEffect(() => {
    if (target.field === "summary") summary.current?.focus();
    else if (target.field) focusField(target.field);
    else heading.current?.focus();
  }, [target]);

  const change = (next: Partial<ContractValues>) => {
    setValues((current) => ({ ...current, ...next }));
    // 고치고 있는 입력의 오류만 지웁니다. 품목은 바뀐 품목의 오류를 지웁니다.
    afterPress.run(() => setIssues((current) => current.filter((issue) => {
      if (issue.field in next) return false;
      const item = next.items?.find((candidate) => issue.field.startsWith(`${candidate.key}-`));
      return !next.items || issue.step !== 1 || (item !== undefined && values.items.includes(item));
    })));
    setFailure("");
  };
  const go = (next: number, field?: string) => {
    setStep(next);
    setTarget({ field });
  };
  /** 문제가 있으면 첫 문제가 있는 단계에서 요약을 보여 줍니다. */
  const report = (found: Issue[]) => {
    afterPress.cancel();
    setIssues(found);
    if (found.length) go(found[0].step, "summary");
    return found.length > 0;
  };

  // 응답을 기다리는 동안에도 입력할 수 있으므로, 저장은 항상 마지막 입력과 마지막으로 받은 버전을 읽습니다.
  const latest = React.useRef({ values, files, server });
  React.useLayoutEffect(() => { latest.current = { values, files, server }; });
  const request = React.useRef<Promise<Outcome> | null>(null);

  /** 저장한 값만 서버의 값으로 기록합니다. 그동안 바꾼 입력은 덮어쓰지 않습니다. */
  const accept = ({ contracts, saved }: SaveResult, sent: ContractValues, sentFiles: readonly File[]) => {
    const current = latest.current;
    const next = {
      server: { id: saved.id, version: saved.version, savedAt: saved.updatedAt, values: sent },
      files: current.files.filter((file) => !sentFiles.includes(file)),
      values: sentFiles.length ? withFiles(current.values, sentFiles.filter((file) => current.files.includes(file))) : current.values,
    };
    latest.current = next;
    setServer(next.server);
    setFiles(next.files);
    setValues(next.values);
    setDraftFailure("");
    setFailed(null);
    onSaved(contracts);
  };
  const hold = () => setFailed({ values: latest.current.values, files: latest.current.files });
  const saveDraft = async (): Promise<Outcome> => {
    const { values: current, files: currentFiles, server: { id, version } } = latest.current;
    const sent = withFiles(current, currentFiles);
    setSaving(true);
    try {
      accept(await api.saveDraft({ key, id, version }, sent), sent, currentFiles);
      return "saved";
    } catch (error) {
      if (error instanceof VersionConflict) {
        setConflict(error.latest);
        setDraftFailure("");
        return "conflict";
      }
      setDraftFailure(messageOf(error));
      hold();
      return "failed";
    } finally {
      setSaving(false);
    }
  };
  /** 앞선 저장이 끝난 뒤 남은 변경을 저장합니다. 요청을 겹쳐 보내지 않아 내 저장끼리는 충돌하지 않습니다. */
  const flush = async (force = false): Promise<Outcome> => {
    while (request.current) {
      const outcome = await request.current;
      if (outcome !== "saved") return outcome;
    }
    const current = latest.current;
    if (!force && !current.files.length && sameValues(current.values, current.server.values)) return "saved";
    request.current = saveDraft().finally(() => { request.current = null; });
    return request.current;
  };
  const latestFlush = React.useRef(flush);
  React.useLayoutEffect(() => { latestFlush.current = flush; });
  React.useEffect(() => {
    if (registered || !dirty || pending || conflict || held || paused) return;
    const timer = setTimeout(() => void latestFlush.current(), autosaveDelay);
    return () => clearTimeout(timer);
  }, [values, files, registered, dirty, pending, conflict, held, paused]);

  /** 버튼으로 저장합니다. 끝날 때까지 입력을 잠급니다. */
  const saveNow = async () => {
    if (conflict) {
      setComparing(true);
      return false;
    }
    setPending("draft");
    const saved = await flush(!latest.current.server.id) === "saved";
    setPending(null);
    if (saved) toast.show({ severity: "success", message: "초안을 저장했습니다." });
    return saved;
  };
  const latestSave = React.useRef(saveNow);
  React.useLayoutEffect(() => { latestSave.current = saveNow; });
  React.useEffect(() => {
    // 이미 실패했거나 충돌한 초안은 떠나기 전에 버릴지 묻습니다.
    flushRef.current = registered || conflict || held ? null : () => latestSave.current();
    return () => { flushRef.current = null; };
  }, [flushRef, registered, conflict, held]);

  const finish = () => {
    toast.show({ severity: "success", message: registered ? "계약을 수정했습니다." : "계약을 등록했습니다." });
    onRegistered();
  };
  const register = async () => {
    if (conflict) return setComparing(true);
    setPending("register");
    setFailure("");
    try {
      // 진행 중인 자동 저장이 끝난 버전으로 등록해야 초안이 따로 남지 않습니다.
      const outcome = request.current ? await request.current : "saved";
      if (outcome === "conflict") return;
      const { values: current, files: currentFiles, server: { id, version } } = latest.current;
      const sent = withFiles(current, currentFiles);
      if (outcome === "failed") throw new Error("연결 실패");
      accept(await api.register({ key, id, version }, sent), sent, currentFiles);
      finish();
    } catch (error) {
      if (error instanceof VersionConflict) setConflict(error.latest);
      else if (error instanceof Rejection && error.field) report([{ step: 0, field: error.field, message: error.message }]);
      else {
        setFailure(messageOf(error));
        hold();
      }
    } finally {
      setPending(null);
    }
  };
  /** 비교 화면에서 고른 값으로 최신 버전 위에 저장합니다. */
  const resolve = async (next: ContractValues, version: number) => {
    const target = { key, id: latest.current.server.id, version };
    const result = await (registered ? api.register(target, next) : api.saveDraft(target, next));
    latest.current = { ...latest.current, values: next, files: [] };
    accept(result, next, []);
    setConflict(null);
    setIssues([]);
    if (registered) return finish();
    toast.show({ severity: "success", message: "고른 값으로 초안을 저장했습니다." });
    keepFocus();
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const last = step === steps.length - 1;
    if (report(check(values).filter((issue) => last || issue.step === step))) return;
    if (last) void register();
    else go(step + 1);
  };

  const Step = [BasicStep, ItemStep, AssigneeStep, ReviewStep][step];
  const props: StepProps = {
    values, files, onChange: change, onFilesChange: setFiles, onOpenStep: go, readOnly: pending !== null,
    errorOf: (field) => issues.find((issue) => issue.field === field)?.message,
  };
  const status = conflict ? "다른 사용자가 먼저 저장함"
    : saving || pending ? "저장 중"
    : held && dirty ? "저장하지 못함"
    : dirty ? `저장하지 않은 변경 있음${registered ? "" : ", 입력을 멈추면 자동 저장"}`
    : server.id ? `저장됨 (${server.savedAt})` : "입력을 시작하면 자동으로 저장합니다";
  return (
    <>
      <PageHead title={registered ? "계약 수정" : "새 계약"} description={`${server.id ?? "저장하면 계약 번호를 받습니다"} · ${status}`}>
        {server.id && (
          <Button variant="ghost" color="secondary" disabled={pending !== null} onClick={() => {
            api.editAsOther(server.id!);
            toast.show({ message: "박하은님이 이름, 종료일과 메모를 바꿔 저장했습니다. 이 계약을 고쳐 저장하면 충돌을 확인합니다." });
          }}>예제: 다른 사용자가 수정</Button>
        )}
        <Button variant="outline" color="secondary" disabled={pending !== null} onClick={onCancel}>목록으로</Button>
      </PageHead>
      {conflict && (
        <Alert severity="warning" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={() => setComparing(true)}>변경 내용 비교</Button>}>
          <AlertTitle>{conflict.updatedBy}님이 이 계약을 먼저 저장했습니다</AlertTitle>
          <AlertDescription>내 입력은 그대로 있습니다.{!registered && " 자동 저장을 멈췄습니다."} 최신 값과 비교해 저장할 값을 고르세요.</AlertDescription>
        </Alert>
      )}
      {draftFailure && (
        <Alert severity="danger" role="alert" action={<Button size="sm" variant="outline" color="secondary" disabled={saving || pending !== null} onClick={() => void saveNow().then(keepFocus)}>다시 저장</Button>}>
          <AlertTitle>초안을 저장하지 못했습니다</AlertTitle>
          <AlertDescription>{draftFailure} 입력한 내용은 그대로 있습니다.</AlertDescription>
        </Alert>
      )}
      <Stepper steps={steps} currentStep={step} aria-label="작성 단계" />
      <form noValidate className="app-stack con-form" onSubmit={submit}>
        <Heading as="h2" size="md" ref={heading} tabIndex={-1}>{steps[step]}</Heading>
        {issues.length > 0 && (
          <Alert ref={summary} tabIndex={-1} severity="danger" role="group" aria-label="확인할 입력">
            <AlertTitle>확인할 입력이 {issues.length}개 있습니다</AlertTitle>
            <AlertDescription>
              <ul className="app-plain-list">
                {issues.map((issue) => (
                  <li key={issue.field}><button type="button" className="app-text-button con-issue" onClick={() => go(issue.step, issue.field)}>{issue.message}</button></li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
        <Step {...props} />
        {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        <div className="con-actions">
          {step > 0 && <Button variant="outline" color="secondary" disabled={pending !== null} onClick={() => go(step - 1)}>이전</Button>}
          <span className="app-row">
            {!registered && <Button variant="outline" color="secondary" loading={pending === "draft"} disabled={pending !== null} onClick={() => void saveNow()}>초안 저장</Button>}
            <Button type="submit" loading={pending === "register"} disabled={pending !== null}>
              {step < steps.length - 1 ? "다음" : registered ? "변경 저장" : "계약 등록"}
            </Button>
          </span>
        </div>
      </form>
      <ConflictDrawer open={comparing} base={server.values} mine={withFiles(values, files)} latest={conflict} onClose={() => setComparing(false)}
        onLatestChange={setConflict} onSave={resolve} />
    </>
  );
}
