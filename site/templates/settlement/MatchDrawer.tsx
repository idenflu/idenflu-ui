import * as React from "react";
import {
  Alert, Button, Chip, Drawer, DrawerActions, DrawerContent, DrawerTitle, Heading, IconButton, NumberField, Select, TextField, useToast,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { won } from "../shared/format";
import { useLast, useUnloadGuard } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { SettlementApi } from "./api";
import { partners, reasons, type Adjustment, type Deposit, type LedgerEntry, type ReasonId } from "./data";
import { gap, results, sum, totalsOf, type Book, type Match } from "./rules";

const reasonOptions = Object.entries(reasons).map(([value, label]) => ({ value, label }));
type Issues = Partial<Record<"amount" | "reason" | "note", string>>;

function Records({ title, records, missing }: { title: string; records: readonly (LedgerEntry | Deposit)[]; missing: string }) {
  const id = React.useId();
  return (
    <section aria-labelledby={id}>
      <h4 className="stl-source" id={id}>{title}</h4>
      {records.length ? (
        <ul className="stl-records">
          {records.map((record) => (
            <li key={record.id}>
              <span>{record.date}<span className="app-sub">{record.id} · {record.note}</span></span>
              <strong className="app-number">{won(record.amount)}</strong>
            </li>
          ))}
        </ul>
      ) : <p className="app-note">{missing}</p>}
    </section>
  );
}

/** 남은 차액 안에서 금액과 사유를 적습니다. 저장하기 전에 달라질 잔여 차액과 미해결 건수를 보여 줍니다. */
function AdjustForm({ id, match, open, pending, onDirtyChange, onSubmit }: {
  id: string; match: Match; open: number; pending: boolean; onDirtyChange: (dirty: boolean) => void;
  onSubmit: (amount: number, reason: ReasonId, note: string) => Promise<void>;
}) {
  const most = Math.abs(match.residual), sign = Math.sign(match.residual);
  const [amount, setAmount] = React.useState(String(most));
  const [reason, setReason] = React.useState("");
  const [note, setNote] = React.useState("");
  const [issues, setIssues] = React.useState<Issues>({});
  const [failure, setFailure] = React.useState("");
  const amountField = React.useRef<HTMLInputElement>(null);
  const reasonField = React.useRef<HTMLButtonElement>(null);
  const noteField = React.useRef<HTMLInputElement>(null);
  const dirty = amount !== String(most) || reason !== "" || note !== "";
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const value = Number(amount);
  const valid = amount !== "" && value > 0 && value <= most;
  const left = match.residual - sign * value;
  const report = (next: Issues) => {
    setIssues(next);
    if (next.amount) amountField.current?.focus();
    else if (next.reason) reasonField.current?.focus();
    else if (next.note) noteField.current?.focus();
    return Object.keys(next).length > 0;
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (report({
      ...(!valid && { amount: value > most ? `남은 차액 ${won(most)}보다 많이 조정할 수 없습니다.` : "조정할 금액을 1원 이상 입력해주세요." }),
      ...(!reason && { reason: "조정 사유를 골라주세요." }),
      ...(reason === "etc" && !note.trim() && { note: "어떤 사유인지 적어주세요." }),
    })) return;
    setFailure("");
    try {
      await onSubmit(sign * value, reason as ReasonId, note);
    } catch (error) {
      if (error instanceof Rejection && error.field) report({ [error.field]: error.message });
      else setFailure(messageOf(error));
    }
  };
  return (
    <form id={id} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
      <div className="app-fields">
        <NumberField ref={amountField} label="조정 금액" required grouping decimals={0} unit="원" value={amount} error={issues.amount} readOnly={pending}
          helperText={`남은 차액: ${gap(match.residual)}`} onValueChange={(next) => { setAmount(next ?? ""); setIssues((current) => ({ ...current, amount: undefined })); }} />
        <Select ref={reasonField} label="조정 사유" required options={reasonOptions} value={reason} error={issues.reason} readOnly={pending}
          onValueChange={(next) => { setReason(next); setIssues({ amount: issues.amount }); }} />
        <div className="app-wide">
          <TextField ref={noteField} label="메모" required={reason === "etc"} maxLength={60} autoComplete="off" value={note} error={issues.note} readOnly={pending}
            placeholder="예: 11월 프로모션 수수료" onChange={(event) => { setNote(event.target.value); setIssues((current) => ({ ...current, note: undefined })); }} />
        </div>
      </div>
      <p className="app-note" role="status">
        {valid ? `저장하면 잔여 차액 ${gap(left)}, 이 기간의 미해결 ${left === 0 ? open - 1 : open}건이 됩니다.` : "금액을 입력하면 저장한 뒤의 잔여 차액을 표시합니다."}
      </p>
      {failure && <Alert severity="danger" role="alert">{failure} 입력한 금액과 사유는 그대로 있습니다. 다시 저장해도 한 번만 반영합니다.</Alert>}
    </form>
  );
}

function History({ match, editable, onCancel }: { match: Match; editable: boolean; onCancel: (adjustment: Adjustment) => void }) {
  if (!match.adjustments.length) return <p className="app-note">조정한 기록이 없습니다.</p>;
  return (
    <ul className="stl-records">
      {match.adjustments.map((item) => (
        <li key={item.id}>
          <span>
            {reasons[item.reason]}{item.note && ` · ${item.note}`}
            <span className="app-sub">{item.at} · {item.by}</span>
            {item.canceled && <span className="app-sub">{item.canceled.at} {item.canceled.by} 취소 · 합계에서 제외</span>}
          </span>
          <span className="stl-entry">
            <strong className="app-number">{won(item.amount)}</strong>
            {item.canceled ? <Chip size="sm">취소함</Chip>
              : editable && <Button size="sm" variant="ghost" color="secondary" aria-label={`${reasons[item.reason]} ${won(Math.abs(item.amount))} 조정 취소`} onClick={() => onCancel(item)}>조정 취소</Button>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** 원본 두 건과 조정 기록을 나눠 보여 줍니다. 원본은 고치지 않습니다. */
export function MatchDrawer({ api, book, matches, reference, onClose, onChange }: {
  api: SettlementApi; book: Book; matches: readonly Match[]; reference: string | null; onClose: () => void; onChange: (book: Book) => void;
}) {
  const toast = useToast();
  const shown = useLast(reference);
  const match = matches.find((item) => item.reference === shown);
  const formId = React.useId();
  const [attempt, setAttempt] = React.useState(0);
  const [dirty, setDirty] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  const [canceling, setCanceling] = React.useState<Adjustment | null>(null);
  const canceled = useLast(canceling);
  // 거래를 열거나 저장할 때마다 새 번호를 씁니다. 실패한 뒤 다시 보낼 때는 같은 번호입니다.
  const request = React.useMemo(() => `${reference}-${attempt}-${Date.now()}`, [reference, attempt]);
  const result = React.useRef<HTMLHeadingElement>(null);
  useUnloadGuard(reference !== null && dirty);

  const { open } = totalsOf(matches);
  const editable = !book.closing;
  const adjusting = reference !== null && !!match && editable && match.residual !== 0;
  const { id: period } = book.period;
  const close = () => {
    setDirty(false);
    onClose();
  };
  const askToClose = () => {
    if (pending) return;
    if (dirty) setLeaving(true);
    else close();
  };
  const settle = (next: Book) => {
    onChange(next);
    setDirty(false);
    setAttempt((count) => count + 1);
  };
  // 저장하면 입력이, 취소하면 누른 버튼이 사라집니다. 확인 창이 닫힌 뒤 결과를 적은 제목으로 옮깁니다.
  const settled = React.useRef(attempt);
  React.useEffect(() => {
    if (canceling || settled.current === attempt) return;
    settled.current = attempt;
    result.current?.focus();
  }, [attempt, canceling]);
  return (
    <>
      <Drawer open={reference !== null} size="lg" onOpenChange={(next) => { if (!next) askToClose(); }}>
        <header>
          <DrawerTitle>{match ? `거래 ${match.reference}` : ""}</DrawerTitle>
          <IconButton label="거래 상세 닫기" variant="ghost" color="secondary" disabled={pending} onClick={askToClose}><XIcon /></IconButton>
        </header>
        <DrawerContent>
          {match && (
            <div className="app-stack stl-detail">
              <div>
                <p><strong>{partners[match.partner]}</strong> · {results[match.result].label}</p>
                <p className="app-note">{match.result === "match" && match.deposits.length > 1 ? `나눠 들어온 입금 ${match.deposits.length}건의 합계가 원장과 같습니다.` : results[match.result].basis}</p>
              </div>
              <section className="app-stack" aria-labelledby={`${formId}-source`}>
                <Heading as="h3" size="sm" id={`${formId}-source`}>원본 비교</Heading>
                <div className="stl-sources">
                  <Records title="원장" records={match.ledger ? [match.ledger] : []} missing="원장에 없는 거래입니다." />
                  <Records title="입금 내역" records={match.deposits} missing="들어온 입금이 없습니다." />
                </div>
              </section>
              <section className="app-stack" aria-labelledby={`${formId}-result`}>
                <Heading as="h3" size="sm" id={`${formId}-result`} ref={result} tabIndex={-1}>잔여 차액 {gap(match.residual)}</Heading>
                <dl className="stl-calc">
                  <div><dt>원장 − 입금</dt><dd className="app-number">{won(match.ledger?.amount ?? 0)} − {won(sum(match.deposits))} = {won(match.difference)}</dd></div>
                  <div><dt>조정 합계</dt><dd className="app-number">{won(match.adjusted)}</dd></div>
                  <div><dt>이 기간의 미해결</dt><dd className="app-number">{open}건</dd></div>
                </dl>
              </section>
              <section className="app-stack" aria-labelledby={`${formId}-history`}>
                <Heading as="h3" size="sm" id={`${formId}-history`}>조정 이력</Heading>
                <History match={match} editable={editable && !pending} onCancel={setCanceling} />
              </section>
              {book.closing && <Alert severity="info">{book.period.label}은 마감해 조정을 더하거나 취소할 수 없습니다.</Alert>}
              {adjusting && (
                <section className="app-stack" aria-labelledby={`${formId}-adjust`}>
                  <Heading as="h3" size="sm" id={`${formId}-adjust`}>차액 조정</Heading>
                  <AdjustForm key={`${match.reference}-${attempt}`} id={formId} match={match} open={open} pending={pending} onDirtyChange={setDirty}
                    onSubmit={async (amount, reason, note) => {
                      setPending(true);
                      try {
                        settle(await api.adjust(period, { request, reference: match.reference, amount, reason, note }));
                        toast.show({ severity: "success", message: `${match.reference} 거래의 차액을 조정했습니다.` });
                      } finally {
                        setPending(false);
                      }
                    }} />
                </section>
              )}
            </div>
          )}
        </DrawerContent>
        <DrawerActions>
          <Button variant="outline" color="secondary" disabled={pending} onClick={askToClose}>닫기</Button>
          {adjusting && <Button type="submit" form={formId} loading={pending}>조정 저장</Button>}
        </DrawerActions>
      </Drawer>
      <ConfirmAction open={leaving} onClose={() => setLeaving(false)} title="입력한 조정을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 입력" destructive onConfirm={close}>
        저장하지 않은 금액과 사유가 사라집니다.
      </ConfirmAction>
      <ConfirmAction open={canceling !== null} onClose={() => setCanceling(null)} title="조정을 취소할까요?" confirmLabel="조정 취소" cancelLabel="돌아가기" destructive
        onConfirm={async () => {
          settle(await api.cancelAdjustment(period, canceled!.id));
          toast.show({ severity: "success", message: "조정을 취소했습니다." });
        }}>
        {canceled && <>{reasons[canceled.reason]} {won(Math.abs(canceled.amount))}이 잔여 차액에 다시 더해집니다. 취소한 기록은 이력에 남습니다.</>}
      </ConfirmAction>
    </>
  );
}
