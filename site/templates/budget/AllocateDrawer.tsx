import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, Drawer, DrawerActions, DrawerContent, DrawerTitle, IconButton, NumberField, TextField } from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { won } from "../shared/format";
import { useUnloadGuard } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { BudgetApi } from "./api";
import { checkAllocation, childrenOf, pathOf, rowOf, unitOf, type Budget } from "./rules";

function Form({ api, budget, parent, onSaved, onCancel, onDirtyChange, onPendingChange }: {
  api: BudgetApi; budget: Budget; parent: string; onSaved: (budget: Budget, count: number) => void; onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void; onPendingChange: (pending: boolean) => void;
}) {
  const children = childrenOf(budget.units, parent);
  const [values, setValues] = React.useState<Record<string, string>>(() => Object.fromEntries(children.map((unit) => [unit.id, String(unit.budget)])));
  const [note, setNote] = React.useState("");
  // 저장을 누르기 전에는 합계만 알리고, 누른 뒤부터 조직마다 고칠 내용을 표시합니다.
  const [submitted, setSubmitted] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [failure, setFailure] = React.useState("");
  const inputs = React.useRef<Record<string, HTMLInputElement | null>>({});
  const formId = React.useId();

  const amounts = Object.fromEntries(children.map((unit) => [unit.id, values[unit.id] === "" ? null : Number(values[unit.id])]));
  const { limit, total, over, left, issues } = checkAllocation(budget, parent, amounts);
  const changed = children.filter((unit) => amounts[unit.id] !== unit.budget);
  const dirty = changed.length > 0 || note !== "";
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  React.useLayoutEffect(() => onPendingChange(pending), [pending, onPendingChange]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    const first = children.find((unit) => issues[unit.id]);
    if (first) return inputs.current[first.id]?.focus();
    if (!changed.length) return setFailure("바꾼 금액이 없습니다.");
    setPending(true);
    setFailure("");
    try {
      onSaved(await api.allocate(parent, amounts as Record<string, number>, note), changed.length);
    } catch (error) {
      setFailure(`${messageOf(error)} 입력한 금액은 그대로 있습니다.`);
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <DrawerContent>
        <form id={formId} noValidate className="app-stack bud-allocate" onSubmit={(event) => void submit(event)}>
          <p className="app-note">{pathOf(budget.units, parent).join(" / ")} 아래 조직에 나눠 줄 금액을 입력합니다.</p>
          <dl className="bud-lines">
            <div><dt>한도</dt><dd className="app-number">{won(limit)}</dd></div>
            <div><dt>하위 조직 합계</dt><dd className="app-number">{won(total)}</dd></div>
            <div><dt>{over ? "초과" : "미배분"}</dt><dd className={over ? "app-number bud-over" : "app-number"}>{won(Math.abs(left))}</dd></div>
          </dl>
          {over > 0 && (
            <Alert severity="danger" role="alert">
              <AlertTitle>한도를 {won(over)} 넘었습니다</AlertTitle>
              <AlertDescription>
                늘린 조직: {changed.filter((unit) => (amounts[unit.id] ?? 0) > unit.budget).map((unit) => `${unit.name} +${won(amounts[unit.id]! - unit.budget)}`).join(", ")}. 합계를 {won(limit)} 이하로 맞춰야 저장할 수 있습니다.
              </AlertDescription>
            </Alert>
          )}
          {children.map((unit) => {
            const row = rowOf(budget, unit.id), amount = amounts[unit.id];
            const used = row.free === null ? `집행 ${won(row.spent)}` : `하위 배정 ${won(row.budget - row.free)}`;
            return (
              <NumberField key={unit.id} ref={(node) => { inputs.current[unit.id] = node; }} label={unit.name} required grouping decimals={0} min="0" step="100000" unit="원"
                value={values[unit.id]} readOnly={pending} error={submitted && issues[unit.id]}
                helperText={`지금 ${won(unit.budget)} · ${used}${amount !== null && amount !== unit.budget ? ` · ${amount > unit.budget ? "+" : "-"}${won(Math.abs(amount - unit.budget))}` : ""}`}
                onValueChange={(next) => { setValues((current) => ({ ...current, [unit.id]: next ?? "" })); setFailure(""); }} />
            );
          })}
          <TextField label="변경 사유" maxLength={60} autoComplete="off" placeholder="예: 4분기 캠페인 추가" value={note} readOnly={pending} onChange={(event) => setNote(event.target.value)} />
          {failure && <Alert severity="danger" role="alert">{failure}</Alert>}
        </form>
      </DrawerContent>
      <DrawerActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onCancel}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>배분 저장</Button>
      </DrawerActions>
    </>
  );
}

export function AllocateDrawer({ parent, onClose, onSaved, ...props }: {
  api: BudgetApi; budget: Budget; parent: string | null; onClose: () => void; onSaved: (budget: Budget, count: number) => void;
}) {
  const [dirty, setDirty] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  useUnloadGuard(parent !== null && dirty);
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
      <Drawer open={parent !== null} size="md" onOpenChange={(open) => { if (!open) askToClose(); }}>
        <header>
          <DrawerTitle>{parent ? `${unitOf(props.budget.units, parent).name} 예산 배분` : ""}</DrawerTitle>
          <IconButton label="예산 배분 닫기" variant="ghost" color="secondary" disabled={pending} onClick={askToClose}><XIcon /></IconButton>
        </header>
        {parent !== null && <Form {...props} parent={parent} onCancel={askToClose} onDirtyChange={setDirty} onPendingChange={setPending}
          onSaved={(budget, count) => { setDirty(false); onSaved(budget, count); }} />}
      </Drawer>
      <ConfirmAction open={leaving} onClose={() => setLeaving(false)} title="입력한 금액을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 입력" destructive onConfirm={close}>
        아직 예산을 바꾸지 않았습니다.
      </ConfirmAction>
    </>
  );
}
