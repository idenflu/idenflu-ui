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
import { check, lastRejection, maxApprovers, nameOf, type Issue } from "./rules";

const fieldId = (field: string) => `apv-field-${field}`;
const focusField = (field: string) =>
  document.getElementById(fieldId(field))?.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, button')?.focus();
/** 첫 오류로 포커스를 옮길 수 있도록 입력을 감쌉니다. */
const Field = ({ name, wide, children }: { name: string; wide?: boolean; children: React.ReactNode }) =>
  <div id={fieldId(name)} className={wide ? "app-wide" : undefined}>{children}</div>;

/** 날짜나 금액으로 읽을 수 없는 입력입니다. 필드가 이유를 표시하고 앞서 확정한 값을 유지하므로 그대로 저장하면 안 됩니다. */
const unreadInput = (form: HTMLFormElement | null) =>
  [...(form?.querySelectorAll("input") ?? [])].find((input) => input.value !== "" && input.validity.customError);

const toValues = ({ type, title, amount, period, body, approvers }: ApprovalDocument): DocumentValues => ({ type, title, amount, period, body, approvers });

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
  const rejection = lastRejection(source);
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
    afterPress.run(() => setIssues((current) => current.filter(({ field }) => !(field in next) && !(next.approvers && field.startsWith("approver-")))));
    setFailure("");
  };
  const report = (found: Issue[]) => {
    afterPress.cancel();
    setIssues(found);
    setTarget({ field: found[0].field });
  };
  const { approvers } = values;
  const setApprover = (index: number, approver: string) => change({ approvers: approvers.map((current, position) => (position === index ? approver : current)) });

  const save = async (kind: "draft" | "submit") => {
    const invalid = unreadInput(form.current);
    if (invalid) return invalid.focus();
    const found = kind === "submit" ? check(values, me) : [];
    if (found.length) return report(found);
    setPending(kind);
    setFailure("");
    try {
      const result = await (kind === "draft" ? api.saveDraft(me, id, values) : api.submit(me, id, values));
      toast.show({ severity: "success", message: kind === "draft" ? "문서를 임시 저장했습니다." : `${nameOf(approvers[0])}님에게 결재를 요청했습니다.` });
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
      <PageHead title={rejection ? "반려 문서 수정" : id ? "기안 작성" : "새 기안"} description={id ?? "저장하면 문서 번호를 받습니다."}>
        <Button variant="outline" color="secondary" disabled={readOnly} onClick={() => onCancel(id)}>{rejection ? "수정 취소" : "목록으로"}</Button>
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
            <p className="app-note">위에서부터 차례대로 결재합니다.</p>
          </div>
          <ol className="apv-approvers">
            {approvers.map((approver, index) => (
              <li key={index}>
                <Field name={`approver-${index}`}>
                  <Select label={`${index + 1}차 결재자`} required value={approver} error={errorOf(`approver-${index}`)} readOnly={readOnly} onValueChange={(value) => setApprover(index, value)}
                    options={people.filter((person) => person.value !== me).map((person) => ({ ...person, disabled: person.value !== approver && approvers.includes(person.value) }))} />
                </Field>
                <IconButton label={`${index + 1}차 결재자 삭제`} variant="ghost" color="secondary" disabled={readOnly || approvers.length === 1}
                  onClick={() => { change({ approvers: approvers.filter((_, position) => position !== index) }); keepFocus(); }}><TrashIcon /></IconButton>
              </li>
            ))}
          </ol>
          <span>
            <Button ref={add} variant="outline" color="secondary" disabled={readOnly || approvers.length === maxApprovers}
              onClick={() => { change({ approvers: [...approvers, ""] }); setTarget({ field: `approver-${approvers.length}` }); }}><PlusIcon />결재자 추가</Button>
          </span>
        </section>
        {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        <div className="apv-actions">
          {/* 입력을 마칠 때 문구가 바뀌어도 누르려던 버튼이 움직이지 않는 자리에 둡니다. */}
          <span className="apv-saved">{dirty ? "저장하지 않은 변경 있음" : id ? "저장됨" : "아직 저장하지 않음"}</span>
          {!rejection && <Button variant="outline" color="secondary" loading={pending === "draft"} disabled={readOnly} onClick={() => void save("draft")}>임시 저장</Button>}
          <Button type="submit" loading={pending === "submit"} disabled={readOnly}>{rejection ? "다시 상신" : "상신"}</Button>
        </div>
      </form>
    </>
  );
}
