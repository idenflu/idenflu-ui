import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, Heading, Stepper, useToast } from "@idenflu/idf-ui-react";
import { PageHead } from "../shared/AppFrame";
import { useAfterPress } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { ContractsApi } from "./api";
import { createValues, type Contract, type ContractValues } from "./data";
import { check, steps, type Issue } from "./rules";
import { AssigneeStep, BasicStep, ItemStep, ReviewStep, fieldId, type StepProps } from "./steps";

const toValues = ({ id: _id, status: _status, updatedAt: _updatedAt, ...values }: Contract): ContractValues => values;

/** 오류 요약에서 고른 입력으로 옮깁니다. 묶음의 첫 입력이나 버튼에 포커스를 둡니다. */
const focusField = (field: string) =>
  document.getElementById(fieldId(field))?.querySelector<HTMLElement>("input, textarea, button")?.focus();

export function ContractEditor({ api, contract, onSaved, onRegistered, onCancel, onDirtyChange }: {
  api: ContractsApi;
  contract?: Contract;
  onSaved: (contracts: Contract[]) => void;
  onRegistered: () => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const toast = useToast();
  const afterPress = useAfterPress();
  const registered = contract?.status === "registered";
  // 초안을 처음 저장하면 번호를 받고, 다음부터는 같은 초안을 고칩니다.
  const [id, setId] = React.useState(contract?.id ?? null);
  const [values, setValues] = React.useState<ContractValues>(() => (contract ? toValues(contract) : createValues()));
  const [saved, setSaved] = React.useState(values);
  const [files, setFiles] = React.useState<File[]>([]);
  const [step, setStep] = React.useState(0);
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState<"draft" | "register" | null>(null);
  const [target, setTarget] = React.useState<{ field?: string }>({});
  const heading = React.useRef<HTMLHeadingElement>(null);
  const summary = React.useRef<HTMLDivElement>(null);
  const dirty = files.length > 0 || JSON.stringify(values) !== JSON.stringify(saved);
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
  const toSave = (): ContractValues => ({ ...values, attachments: [...values.attachments, ...files.map(({ name, size }) => ({ name, size }))] });

  const save = async (kind: "draft" | "register") => {
    setPending(kind);
    setFailure("");
    const next = toSave();
    try {
      const result = await (kind === "draft" ? api.saveDraft(id, next) : api.register(id, next));
      onSaved(result.contracts);
      setId(result.id);
      setValues(next);
      setSaved(next);
      setFiles([]);
      toast.show({ severity: "success", message: kind === "draft" ? "초안을 저장했습니다." : registered ? "계약을 수정했습니다." : "계약을 등록했습니다." });
      if (kind === "register") onRegistered();
    } catch (error) {
      if (error instanceof Rejection && error.field) report([{ step: 0, field: error.field, message: error.message }]);
      else setFailure(messageOf(error));
    } finally {
      setPending(null);
    }
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const last = step === steps.length - 1;
    if (report(check(values).filter((issue) => last || issue.step === step))) return;
    if (last) void save("register");
    else go(step + 1);
  };

  const Step = [BasicStep, ItemStep, AssigneeStep, ReviewStep][step];
  const props: StepProps = {
    values, files, onChange: change, onFilesChange: setFiles, onOpenStep: go, readOnly: pending !== null,
    errorOf: (field) => issues.find((issue) => issue.field === field)?.message,
  };
  return (
    <>
      <PageHead title={registered ? "계약 수정" : "새 계약"} description={`${id ?? "저장하면 계약 번호를 받습니다"} · ${dirty ? "저장하지 않은 변경 있음" : id ? "저장됨" : "아직 저장하지 않음"}`}>
        <Button variant="outline" color="secondary" disabled={pending !== null} onClick={onCancel}>목록으로</Button>
      </PageHead>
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
            {!registered && <Button variant="outline" color="secondary" loading={pending === "draft"} disabled={pending !== null} onClick={() => void save("draft")}>초안 저장</Button>}
            <Button type="submit" loading={pending === "register"} disabled={pending !== null}>
              {step < steps.length - 1 ? "다음" : registered ? "변경 저장" : "계약 등록"}
            </Button>
          </span>
        </div>
      </form>
    </>
  );
}
