import * as React from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useAfterPress, useUnloadGuard } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { Issues } from "./rules";

export type FormState<T> = { input: T; issues: Issues; pending: boolean; change: (next: Partial<T> | ((input: T) => Partial<T>)) => void };

/** 입력과 저장, 실패한 뒤의 재시도와 닫기 확인을 맡습니다. 창을 열 때마다 key를 바꿔 새 입력으로 시작하세요. */
function Form<T extends object>({ initial, check, submitLabel, onSubmit, onCancel, onDirtyChange, onPendingChange, children }: {
  initial: T;
  check: (input: T) => Issues;
  submitLabel: string;
  onSubmit: (input: T) => Promise<void>;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onPendingChange: (pending: boolean) => void;
  children: (state: FormState<T>) => React.ReactNode;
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
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  React.useEffect(() => onPendingChange(pending), [pending, onPendingChange]);
  React.useEffect(() => {
    if (reported) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:is(input, textarea, button)')?.focus();
  }, [reported]);
  const report = (found: Issues) => {
    afterPress.cancel();
    setIssues(found);
    setReported((count) => count + 1);
  };
  const change: FormState<T>["change"] = (next) => {
    setInput((current) => ({ ...current, ...(typeof next === "function" ? next(current) : next) }));
    // 이전 값에서 이어 고치는 입력은 사진뿐이며 오류가 없습니다.
    if (typeof next !== "function") {
      afterPress.run(() => setIssues((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in next)))));
    }
    setFailure("");
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    // 날짜로 읽을 수 없는 입력은 필드가 이유를 표시하고 앞서 확정한 값을 유지하므로 그대로 저장하면 안 됩니다.
    const unread = [...(form.current?.querySelectorAll("input") ?? [])].find((field) => field.value !== "" && field.validity.customError);
    if (unread) return unread.focus();
    const found = check(input);
    if (Object.keys(found).length) return report(found);
    setPending(true);
    setFailure("");
    try {
      await onSubmit(input);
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
        <form ref={form} id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          {children({ input, issues, pending, change })}
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onCancel}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>{submitLabel}</Button>
      </DialogActions>
    </>
  );
}

type Props<T extends object> = Omit<React.ComponentProps<typeof Form<T>>, "onCancel" | "onDirtyChange" | "onPendingChange">;
export function FormDialog<T extends object>({ open, title, onClose, ...props }: Props<T> & { open: boolean; title: string; onClose: () => void }) {
  // 열 때마다 새 입력으로 시작하고, 닫히는 동안에는 보던 내용을 유지합니다.
  const [run, setRun] = React.useState({ open, count: 0 });
  if (run.open !== open) setRun({ open, count: run.count + (open ? 1 : 0) });
  const [dirty, setDirty] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  useUnloadGuard(dirty && open);
  const askToClose = () => {
    if (pending) return;
    if (dirty) setLeaving(true);
    else onClose();
  };
  return (
    <>
      <Dialog open={open} size={520} onOpenChange={(next) => { if (!next) askToClose(); }}>
        <DialogTitle>{title}</DialogTitle>
        {run.count > 0 && <Form key={run.count} {...props} onCancel={askToClose} onDirtyChange={setDirty} onPendingChange={setPending} />}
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
