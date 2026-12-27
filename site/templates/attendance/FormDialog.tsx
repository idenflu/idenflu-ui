import * as React from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useAfterPress, useLast, useUnloadGuard } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { Issues } from "./rules";

export type FormState<Input> = {
  input: Input;
  /** cleared는 값을 바꾸면 다시 판단할 오류입니다. 정하지 않으면 바꾼 입력의 오류만 지웁니다. */
  change: (next: Partial<Input>, cleared?: readonly string[]) => void;
  issues: Issues;
  pending: boolean;
};
type Source<Input> = {
  initial: Input;
  check: (input: Input) => Issues;
  /** 실패하면 이유를 던집니다. 성공한 뒤 창을 닫는 일까지 맡습니다. */
  save: (input: Input) => Promise<void>;
  fields: (form: FormState<Input>) => React.ReactNode;
  submitLabel: string;
  /** 취소 버튼 앞에 놓는 삭제 버튼입니다. */
  extra?: (pending: boolean) => React.ReactNode;
};

function Form<Input extends object>({ initial, check, save, fields, submitLabel, extra, onCancel, onDirtyChange, onPendingChange }: Source<Input> & {
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const afterPress = useAfterPress();
  const [first] = React.useState(initial);
  const [input, setInput] = React.useState(initial);
  const [issues, setIssues] = React.useState<Issues>({});
  const [reported, setReported] = React.useState(0);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null);
  const formId = React.useId();
  const dirty = JSON.stringify(input) !== JSON.stringify(first);
  // 입력하자마자 닫아도 확인하도록 화면을 그리기 전에 알립니다.
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  React.useEffect(() => onPendingChange(pending), [pending, onPendingChange]);

  const change: FormState<Input>["change"] = (next, cleared = Object.keys(next)) => {
    setInput((current) => ({ ...current, ...next }));
    afterPress.run(() => {
      setIssues((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !cleared.includes(key))));
      setFailure("");
    });
  };
  const report = (found: Issues) => {
    afterPress.cancel();
    setIssues(found);
    setReported((count) => count + 1);
  };
  // 오류를 그린 뒤 화면 순서로 첫 입력에 포커스를 옮깁니다.
  React.useEffect(() => {
    if (reported) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:is(input, textarea, button)')?.focus();
  }, [reported]);

  const submit = async (submitted: React.FormEvent) => {
    submitted.preventDefault();
    if (pending) return;
    // 시각이나 날짜로 읽을 수 없는 입력은 필드가 이유를 표시하고 앞서 확정한 값을 유지하므로 그대로 저장하면 안 됩니다.
    const unread = [...(form.current?.querySelectorAll("input") ?? [])].find((field) => field.value !== "" && field.validity.customError);
    if (unread) return unread.focus();
    const found = check(input);
    if (Object.keys(found).length) return report(found);
    setPending(true);
    afterPress.cancel();
    setIssues({});
    setFailure("");
    try {
      await save(input);
    } catch (error) {
      if (error instanceof Rejection && error.field) report({ [error.field]: error.message });
      else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <>
      <DialogContent>
        <form ref={form} id={formId} noValidate className="app-stack" onSubmit={(submitted) => void submit(submitted)}>
          {fields({ input, change, issues, pending })}
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions className="att-dialog-actions">
        {extra?.(pending)}
        <Button variant="outline" color="secondary" disabled={pending} onClick={onCancel}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>{submitLabel}</Button>
      </DialogActions>
    </>
  );
}

/** target이 있으면 엽니다. 입력을 검사해 저장하고, 저장하지 않은 입력이 있으면 닫기 전에 확인합니다. */
export function FormDialog<Target extends object, Input extends object>({ target, title, source, onClose }: {
  target: Target | null;
  title: (target: Target) => string;
  source: (target: Target) => Source<Input>;
  onClose: () => void;
}) {
  // 열 때마다 새 입력으로 시작하고, 닫히는 동안에는 보던 내용을 유지합니다.
  const shown = useLast(target);
  const opened = React.useRef<{ target: Target | null; count: number }>({ target: null, count: 0 });
  if (target && target !== opened.current.target) opened.current = { target, count: opened.current.count + 1 };
  const [dirty, setDirty] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  useUnloadGuard(dirty && target !== null);
  const askToClose = () => {
    if (pending) return;
    if (dirty) setLeaving(true);
    else onClose();
  };
  return (
    <>
      <Dialog open={target !== null} size={520} onOpenChange={(open) => { if (!open) askToClose(); }}>
        <DialogTitle>{shown ? title(shown) : ""}</DialogTitle>
        {shown && <Form key={opened.current.count} {...source(shown)} onCancel={askToClose} onDirtyChange={setDirty} onPendingChange={setPending} />}
      </Dialog>
      <ConfirmAction open={leaving} onClose={() => setLeaving(false)} title="입력한 내용을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 입력" destructive
        onConfirm={() => {
          setLeaving(false);
          onClose();
        }}>
        저장하지 않은 내용은 되돌릴 수 없습니다.
      </ConfirmAction>
    </>
  );
}
