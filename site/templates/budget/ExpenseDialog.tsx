import * as React from "react";
import { Alert, Button, DatePicker, Dialog, DialogActions, DialogContent, DialogTitle, NumberField, TextField } from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { won } from "../shared/format";
import { useLast, useUnloadGuard } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { BudgetApi } from "./api";
import { year } from "./data";
import { pathOf, rateText, rowOf, unitOf, type Budget } from "./rules";

type Issues = Partial<Record<"amount" | "date" | "note", string>>;

function Form({ api, budget, unit, onSaved, onCancel, onDirtyChange, onPendingChange }: {
  api: BudgetApi; budget: Budget; unit: string; onSaved: (budget: Budget) => void; onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void; onPendingChange: (pending: boolean) => void;
}) {
  const [amount, setAmount] = React.useState("");
  const [date, setDate] = React.useState("");
  const [note, setNote] = React.useState("");
  const [issues, setIssues] = React.useState<Issues>({});
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  // 실패한 뒤 다시 보내도 같은 번호입니다.
  const [request] = React.useState(() => `${unit}-${Date.now()}-${Math.random()}`);
  const inputs = { amount: React.useRef<HTMLInputElement>(null), date: React.useRef<HTMLInputElement>(null), note: React.useRef<HTMLInputElement>(null) };
  const formId = React.useId();
  const dirty = amount !== "" || date !== "" || note !== "";
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  React.useLayoutEffect(() => onPendingChange(pending), [pending, onPendingChange]);

  const row = rowOf(budget, unit), parent = rowOf(budget, unitOf(budget.units, unit).parent!);
  const value = Number(amount);
  const report = (next: Issues) => {
    setIssues(next);
    const first = (["amount", "date", "note"] as const).find((field) => next[field]);
    if (first) inputs[first].current?.focus();
    return first !== undefined;
  };
  const clear = (field: keyof Issues) => setIssues((current) => ({ ...current, [field]: undefined }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (report({
      ...(value <= 0 ? { amount: "집행 금액을 1원 이상 입력해주세요." } : value > row.left ? { amount: `남은 예산 ${won(row.left)}보다 ${won(value - row.left)} 많습니다.` } : {}),
      ...(!date && { date: "집행일을 입력해주세요." }),
      ...(!note.trim() && { note: "집행 내용을 입력해주세요." }),
    })) return;
    setPending(true);
    setFailure("");
    try {
      onSaved(await api.spend({ request, unit, amount: value, note, date }));
    } catch (error) {
      if (error instanceof Rejection && error.field) report({ [error.field]: error.message });
      else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  const after = (current: typeof row) => ({ left: current.left - value, rate: rateText({ rate: ((current.spent + value) / current.budget) * 100, spent: current.spent + value }) });
  return (
    <>
      <DialogContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <p className="app-note">{pathOf(budget.units, unit).join(" / ")} · 잔액 {won(row.left)}</p>
          <NumberField ref={inputs.amount} label="집행 금액" required grouping decimals={0} min="0" step="100000" unit="원" value={amount} error={issues.amount} readOnly={pending}
            onValueChange={(next) => { setAmount(next ?? ""); clear("amount"); }} />
          <DatePicker ref={inputs.date} label="집행일" required min={`${year}-01-01`} max={`${year}-12-31`} value={date} error={issues.date} readOnly={pending}
            onValueChange={(next) => { setDate(next ?? ""); clear("date"); }} />
          <TextField ref={inputs.note} label="집행 내용" required maxLength={60} autoComplete="off" placeholder="예: 검색 광고비" value={note} error={issues.note} readOnly={pending}
            onChange={(event) => { setNote(event.target.value); clear("note"); }} />
          <p className="app-note" role="status">
            {value > 0 && value <= row.left
              ? `등록하면 ${row.name} 잔액은 ${won(after(row).left)}(집행률 ${after(row).rate}), ${parent.name} 잔액은 ${won(after(parent).left)}이 됩니다.`
              : "금액을 입력하면 등록한 뒤의 잔액을 표시합니다."}
          </p>
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다. 다시 등록해도 한 번만 반영합니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onCancel}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>집행 등록</Button>
      </DialogActions>
    </>
  );
}

export function ExpenseDialog({ unit, onClose, onSaved, ...props }: {
  api: BudgetApi; budget: Budget; unit: string | null; onClose: () => void; onSaved: (budget: Budget, name: string) => void;
}) {
  const shown = useLast(unit);
  const [dirty, setDirty] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  useUnloadGuard(unit !== null && dirty);
  const name = shown ? unitOf(props.budget.units, shown).name : "";
  const close = () => {
    setDirty(false);
    onClose();
  };
  const askToClose = () => {
    if (pending) return;
    if (dirty) setLeaving(true);
    else close();
  };
  return (
    <>
      <Dialog open={unit !== null} size={480} onOpenChange={(open) => { if (!open) askToClose(); }}>
        <DialogTitle>{name} 집행 등록</DialogTitle>
        {unit !== null && <Form {...props} unit={unit} onCancel={askToClose} onDirtyChange={setDirty} onPendingChange={setPending}
          onSaved={(budget) => { setDirty(false); onSaved(budget, name); }} />}
      </Dialog>
      <ConfirmAction open={leaving} onClose={() => setLeaving(false)} title="입력한 집행을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 입력" destructive onConfirm={close}>
        아직 집행을 등록하지 않았습니다.
      </ConfirmAction>
    </>
  );
}
