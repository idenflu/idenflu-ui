import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Button, DateRangePicker, Heading, IconButton, NumberField, Radio, RadioGroup, Select, TextArea, TextField, useToast,
} from "@idenflu/idf-ui-react";
import { PlusIcon, TrashIcon } from "@idenflu/idf-ui-react/icons";
import { PageHead } from "../shared/AppFrame";
import { useAfterPress, useFocusFallback } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { ApprovalsApi } from "./api";
import { createValues, documentTypes, people, type ApprovalDocument, type DocumentType, type DocumentValues } from "./data";
import { approverField, check, isReturned, lastRejection, maxParallel, maxSteps, nameOf, namesOf, type Issue } from "./rules";

const fieldId = (field: string) => `apv-field-${field}`;
const focusField = (field: string) =>
  document.getElementById(fieldId(field))?.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, button')?.focus();
/** 첫 오류로 포커스를 옮길 수 있도록 입력을 감쌉니다. */
const Field = ({ name, wide, children }: { name: string; wide?: boolean; children: React.ReactNode }) =>
  <div id={fieldId(name)} className={wide ? "app-wide" : undefined}>{children}</div>;

/** 날짜나 금액으로 읽을 수 없는 입력입니다. 필드가 이유를 표시하고 앞서 확정한 값을 유지하므로 그대로 저장하면 안 됩니다. */
const unreadInput = (form: HTMLFormElement | null) =>
  [...(form?.querySelectorAll("input") ?? [])].find((input) => input.value !== "" && input.validity.customError);

const toValues = ({ type, title, amount, period, body, line }: ApprovalDocument): DocumentValues => ({ type, title, amount, period, body, line });

export function DocumentEditor({ api, me, document: source, onSaved, onSubmitted, onCancel, onDirtyChange }: {
  api: ApprovalsApi;
  me: string;
  document?: ApprovalDocument;
  onSaved: (documents: ApprovalDocument[]) => void;
  onSubmitted: (documents: ApprovalDocument[], id: string) => void;
  onCancel: (id: string | null) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const toast = useToast();
  const afterPress = useAfterPress();
  const rejection = lastRejection(source), returned = isReturned(source);
  // 처음 저장하면 번호를 받고, 다음부터는 같은 문서를 고칩니다.
  const [id, setId] = React.useState(source?.id ?? null);
  const [values, setValues] = React.useState<DocumentValues>(() => (source ? toValues(source) : createValues()));
  const [saved, setSaved] = React.useState(values);
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState<"draft" | "submit" | null>(null);
  const [target, setTarget] = React.useState<{ field: string }>({ field: "title" });
  const add = React.useRef<HTMLButtonElement>(null);
  const keepFocus = useFocusFallback(add);
  const form = React.useRef<HTMLFormElement>(null);
  const readOnly = pending !== null;
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  // 오류나 추가한 결재자를 화면에 그린 뒤 옮깁니다.
  React.useEffect(() => focusField(target.field), [target]);

  const errorOf = (field: string) => issues.find((issue) => issue.field === field)?.message;
  const change = (next: Partial<DocumentValues>) => {
    setValues((current) => ({ ...current, ...next }));
    // 고치고 있는 입력의 오류만 지웁니다. 결재자는 순서와 중복이 함께 바뀌므로 모두 지웁니다.
    afterPress.run(() => setIssues((current) => current.filter(({ field }) => !(field in next) && !(next.line && field.startsWith("approver-")))));
    setFailure("");
  };
  const report = (found: Issue[]) => {
    afterPress.cancel();
    setIssues(found);
    setTarget({ field: found[0].field });
  };
  const { line } = values, used = line.flat();
  const setStep = (order: number, step: string[]) => change({ line: line.map((current, position) => (position === order ? step : current)) });
  /** 한 명만 남은 단계에서 빼면 단계도 없앱니다. */
  const removeApprover = (order: number, index: number) => {
    const rest = line[order].filter((_, position) => position !== index);
    if (rest.length) setStep(order, rest);
    else change({ line: line.filter((_, position) => position !== order) });
    keepFocus();
  };

  const save = async (kind: "draft" | "submit") => {
    const invalid = unreadInput(form.current);
    if (invalid) return invalid.focus();
    const found = kind === "submit" ? check(values, me) : [];
    if (found.length) return report(found);
    setPending(kind);
    setFailure("");
    try {
      const result = await (kind === "draft" ? api.saveDraft(me, id, values) : api.submit(me, id, values));
      toast.show({ severity: "success", message: kind === "draft" ? "문서를 임시 저장했습니다." : `${namesOf(line[0])}에게 결재를 요청했습니다.` });
      if (kind === "submit") return onSubmitted(result.documents, result.id);
      onSaved(result.documents);
      setId(result.id);
      setSaved(values);
    } catch (error) {
      if (error instanceof Rejection && error.field) report([{ field: error.field, message: error.message }]);
      else setFailure(messageOf(error));
    } finally {
      setPending(null);
    }
  };

  return (
    <>
      <PageHead title={rejection ? "반려 문서 수정" : returned ? "회수 문서 수정" : id ? "기안 작성" : "새 기안"} description={id ?? "저장하면 문서 번호를 받습니다."}>
        <Button variant="outline" color="secondary" disabled={readOnly} onClick={() => onCancel(id)}>{returned ? "수정 취소" : "목록으로"}</Button>
      </PageHead>
      {rejection && (
        <Alert severity="warning">
          <AlertTitle>{nameOf(rejection.by)}님의 반려 사유</AlertTitle>
          <AlertDescription>{rejection.comment}</AlertDescription>
        </Alert>
      )}
      <form ref={form} noValidate className="app-stack apv-form" onSubmit={(event) => {
        event.preventDefault();
        if (!pending) void save("submit");
      }}>
        <div className="app-fields">
          <Field name="type" wide>
            <RadioGroup label="문서 종류" orientation="horizontal" required value={values.type} disabled={readOnly} onValueChange={(type) => change({ type: type as DocumentType })}>
              {Object.entries(documentTypes).map(([value, label]) => <Radio key={value} value={value} label={label} />)}
            </RadioGroup>
          </Field>
          <Field name="title">
            <TextField label="제목" required maxLength={60} autoComplete="off" value={values.title} error={errorOf("title")} readOnly={readOnly}
              onChange={(event) => change({ title: event.target.value })} />
          </Field>
          {values.type === "leave" ? (
            <Field name="period">
              <DateRangePicker label="휴가 기간" required value={values.period} error={errorOf("period")} readOnly={readOnly} onValueChange={(period) => change({ period })} />
            </Field>
          ) : (
            <Field name="amount">
              <NumberField label="금액" required grouping decimals={0} min="0" max="10000000000" unit="원" value={values.amount} error={errorOf("amount")} readOnly={readOnly}
                helperText="부가가치세를 포함한 금액입니다." onValueChange={(amount) => change({ amount })} />
            </Field>
          )}
          <Field name="body" wide>
            <TextArea label="신청 내용" required rows={6} maxLength={1000} value={values.body} error={errorOf("body")} readOnly={readOnly}
              onChange={(event) => change({ body: event.target.value })} />
          </Field>
        </div>
        <section className="app-stack" aria-labelledby="apv-approvers">
          <div>
            <Heading as="h2" size="sm" id="apv-approvers">결재선</Heading>
            <p className="app-note">위에서부터 차례대로 결재합니다. 한 단계에 여러 명을 지정하면 동시에 검토하며, 모두 승인해야 다음 단계로 넘어갑니다. 한 명이라도 반려하면 문서가 돌아옵니다.</p>
          </div>
          <ol className="apv-approvers">
            {line.map((step, order) => (
              <li key={order}>
                {step.map((approver, index) => {
                  const label = step.length > 1 ? `${order + 1}차 병렬 결재자 ${index + 1}` : `${order + 1}차 결재자`, name = approverField(order, index);
                  return (
                    <div key={index} className="apv-approver-field">
                      <Field name={name}>
                        <Select label={label} required value={approver} error={errorOf(name)} readOnly={readOnly}
                          onValueChange={(value) => setStep(order, step.map((current, position) => (position === index ? value : current)))}
                          options={people.filter((person) => person.value !== me).map(({ value, label: text, description }) =>
                            ({ value, label: text, description, disabled: value !== approver && used.includes(value) }))} />
                      </Field>
                      <IconButton label={`${label} 삭제`} variant="ghost" color="secondary" disabled={readOnly || used.length === 1}
                        onClick={() => removeApprover(order, index)}><TrashIcon /></IconButton>
                    </div>
                  );
                })}
                <span>
                  <Button size="sm" variant="ghost" color="secondary" disabled={readOnly || step.length === maxParallel} aria-label={`${order + 1}차에 함께 검토할 사람 추가`}
                    onClick={() => { setStep(order, [...step, ""]); setTarget({ field: approverField(order, step.length) }); }}><PlusIcon />함께 검토할 사람 추가</Button>
                </span>
              </li>
            ))}
          </ol>
          <span>
            <Button ref={add} variant="outline" color="secondary" disabled={readOnly || line.length === maxSteps}
              onClick={() => { change({ line: [...line, [""]] }); setTarget({ field: approverField(line.length, 0) }); }}><PlusIcon />결재자 추가</Button>
          </span>
        </section>
        {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        <div className="apv-actions">
          {/* 입력을 마칠 때 문구가 바뀌어도 누르려던 버튼이 움직이지 않는 자리에 둡니다. */}
          <span className="apv-saved">{dirty ? "저장하지 않은 변경 있음" : id ? "저장됨" : "아직 저장하지 않음"}</span>
          {!returned && <Button variant="outline" color="secondary" loading={pending === "draft"} disabled={readOnly} onClick={() => void save("draft")}>임시 저장</Button>}
          <Button type="submit" loading={pending === "submit"} disabled={readOnly}>{returned ? "다시 상신" : "상신"}</Button>
        </div>
      </form>
    </>
  );
}
