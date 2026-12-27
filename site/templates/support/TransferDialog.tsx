import * as React from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Select, TextArea } from "@idenflu/idf-ui-react";
import { Rejection, messageOf } from "../shared/server";
import type { Transfer } from "./api";
import { agents, reasons, type Ticket } from "./data";

const blank: Transfer = { to: "", reason: "", text: "" };

/** 받는 사람이 처음부터 다시 묻지 않도록 이관하는 이유를 함께 남깁니다. */
export function TransferDialog({ open, me, tickets, onClose, onTransfer }: {
  open: boolean;
  me: string;
  tickets: Ticket[];
  onClose: () => void;
  onTransfer: (transfer: Transfer) => Promise<void>;
}) {
  const [values, setValues] = React.useState(blank);
  const [issues, setIssues] = React.useState<Partial<Transfer>>({});
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null);
  const formId = React.useId();
  React.useEffect(() => {
    if (open) { setValues(blank); setIssues({}); setFailure(""); }
  }, [open]);

  const change = (next: Partial<Transfer>) => {
    setValues((current) => ({ ...current, ...next }));
    setIssues((current) => {
      const rest = { ...current };
      for (const key of Object.keys(next)) delete rest[key as keyof Transfer];
      // 다른 사유를 고르면 설명은 다시 선택 입력이 됩니다.
      if ("reason" in next) delete rest.text;
      return rest;
    });
  };
  const report = (found: Partial<Transfer>) => {
    setIssues(found);
    const first = (["to", "reason", "text"] as const).find((key) => found[key]);
    form.current?.querySelector<HTMLElement>(`[data-field="${first}"] :is(button, textarea)`)?.focus();
  };
  const detailed = values.reason === "기타";
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const text = values.text.trim();
    const found: Partial<Transfer> = {
      ...(!values.to && { to: "받을 담당자를 골라주세요." }),
      ...(!values.reason && { reason: "이관 사유를 골라주세요." }),
      ...(detailed && !text && { text: "이관하는 이유를 적어주세요." }),
    };
    if (Object.keys(found).length) return report(found);
    setPending(true);
    setFailure("");
    try {
      await onTransfer({ ...values, text });
    } catch (error) {
      if (error instanceof Rejection && error.field) report({ [error.field]: error.message });
      else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  const people = agents.filter((agent) => agent.value !== me).map(({ value, label, description, away }) => ({
    value, label, disabled: away,
    description: away ? description : `${description} · 진행 중인 상담 ${tickets.filter((ticket) => ticket.assignee === value && ticket.status !== "done").length}건`,
  }));
  return (
    <Dialog open={open} size={480} onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
      <DialogTitle>상담 이관</DialogTitle>
      <DialogContent>
        <form ref={form} id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <p>지금까지의 상담 내역과 함께 넘깁니다. 이관한 뒤에는 새 담당자가 고객에게 답합니다.</p>
          <div data-field="to">
            <Select label="받을 담당자" required placeholder="담당자 선택" options={people} value={values.to} error={issues.to} readOnly={pending} onValueChange={(to) => change({ to })} />
          </div>
          <div data-field="reason">
            <Select label="이관 사유" required placeholder="사유 선택" options={reasons.map((reason) => ({ value: reason, label: reason }))} value={values.reason} error={issues.reason} readOnly={pending}
              onValueChange={(reason) => change({ reason })} />
          </div>
          <div data-field="text">
            <TextArea label="전달할 내용" required={detailed} rows={3} maxLength={300} value={values.text} error={issues.text} readOnly={pending}
              helperText="담당자에게만 보입니다. 확인한 내용과 남은 일을 적어주세요." onChange={(event) => change({ text: event.target.value })} />
          </div>
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>이관</Button>
      </DialogActions>
    </Dialog>
  );
}
