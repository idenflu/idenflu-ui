import * as React from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Select, TextField } from "@idenflu/idf-ui-react";
import { useLast } from "../shared/hooks";
import { categories, fields, type FieldId, type Issue, type Values } from "./data";
import { normalize, type ImportRow } from "./rules";

export type EditTarget = { row: ImportRow; issues: Issue[] };
const hints: Partial<Record<FieldId, string>> = { assetNo: "예: IT-2026-001", acquiredOn: "예: 2026-01-31", price: "원 단위 숫자" };

/** 틀린 값도 그대로 보고 고칠 수 있도록 날짜와 금액은 글자로 입력받습니다. */
export function RowDialog({ target, departments, onSave, onExclude, onClose }: {
  target: EditTarget | null;
  departments: readonly string[];
  /** 고칠 내용이 남으면 저장하지 않고 이유를 반환합니다. */
  onSave: (line: number, values: Values) => Issue[];
  onExclude: (line: number) => void;
  onClose: () => void;
}) {
  const shown = useLast(target);
  const [opened, setOpened] = React.useState(shown);
  const [values, setValues] = React.useState<Values | null>(null);
  const [issues, setIssues] = React.useState<Issue[]>([]);
  // 창을 열 때마다 그 행의 값에서 시작합니다.
  if (shown && shown !== opened) {
    setOpened(shown);
    setValues(shown.row.values);
    setIssues(shown.issues);
  }
  const inputs = React.useRef<Partial<Record<FieldId, HTMLElement | null>>>({});
  const first = React.useRef<HTMLElement>(null);
  const formId = React.useId();
  const line = shown?.row.line ?? 0;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!shown || !values) return;
    if (!shown.issues.length && fields.every(({ id }) => values[id] === shown.row.values[id])) return onClose();
    const found = onSave(line, normalize(values));
    setIssues(found);
    if (found.length) inputs.current[found[0].field]?.focus();
  };
  return (
    <Dialog open={target !== null} size={600} initialFocusRef={first} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogTitle>{line}행 수정</DialogTitle>
      <DialogContent>
        {values && (
          <form id={formId} noValidate className="app-fields" onSubmit={submit}>
            {fields.map(({ id, label, required }) => {
              const attach = (node: HTMLElement | null) => {
                inputs.current[id] = node;
                if (id === (shown?.issues[0]?.field ?? "assetNo")) first.current = node;
              };
              const change = (value: string) => {
                setValues({ ...values, [id]: value });
                setIssues(issues.filter((issue) => issue.field !== id));
              };
              const common = { label, required, value: values[id], error: issues.find((issue) => issue.field === id)?.message };
              const options = id === "category" ? categories : id === "department" ? departments : null;
              return options
                ? <Select key={id} ref={attach} {...common} options={options.map((value) => ({ value, label: value }))} onValueChange={change} />
                : <TextField key={id} ref={attach} {...common} autoComplete="off" inputMode={id === "price" ? "numeric" : undefined} helperText={hints[id]}
                    onChange={(event) => change(event.target.value)} />;
            })}
          </form>
        )}
      </DialogContent>
      <DialogActions>
        <Button className="imp-exclude" variant="ghost" color="danger" onClick={() => onExclude(line)}>행 제외</Button>
        <Button variant="outline" color="secondary" onClick={onClose}>취소</Button>
        <Button type="submit" form={formId}>저장</Button>
      </DialogActions>
    </Dialog>
  );
}
