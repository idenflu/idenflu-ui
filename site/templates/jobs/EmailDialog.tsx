import * as React from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from "@idenflu/idf-ui-react";
import { useLast } from "../shared/hooks";
import { messageOf, Rejection } from "../shared/server";
import type { Customer } from "./data";

export function EmailDialog({ customer, onClose, onSave }: { customer: Customer | null; onClose: () => void; onSave: (id: string, email: string) => Promise<unknown> }) {
  const shown = useLast(customer);
  const [email, setEmail] = React.useState("");
  const [issue, setIssue] = React.useState("");
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const field = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  const id = customer?.id;
  // 진행 상황을 다시 조회해도 입력을 지우지 않도록 창을 열 때만 채웁니다.
  const opened = React.useRef<string>(undefined);
  React.useEffect(() => {
    if (opened.current === id) return;
    opened.current = id;
    if (customer) { setEmail(customer.email); setIssue(""); setFailure(""); }
  }, [customer, id]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!shown || pending) return;
    setPending(true);
    setIssue("");
    setFailure("");
    try {
      await onSave(shown.id, email.trim());
      onClose();
    } catch (error) {
      if (error instanceof Rejection && error.field === "email") {
        setIssue(error.message);
        field.current?.focus();
      } else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={customer !== null} size={440} initialFocusRef={field} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogTitle>{shown?.name} 이메일 수정</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <TextField ref={field} type="email" label="이메일" required value={email} error={issue} readOnly={pending} helperText="앞으로 보내는 모든 안내에 이 주소를 사용합니다."
            onChange={(event) => { setEmail(event.target.value); setIssue(""); }} />
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 주소는 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>저장</Button>
      </DialogActions>
    </Dialog>
  );
}
