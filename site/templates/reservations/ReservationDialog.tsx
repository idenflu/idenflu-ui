import * as React from "react";
import {
  Alert, Button, DatePicker, Dialog, DialogActions, DialogContent, DialogTitle, NumberField, Select, TextField, useToast,
} from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useAfterPress, useLast, useUnloadGuard } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { ReservationsApi } from "./api";
import { facilities, facilityOf, type Reservation, type ReservationInput } from "./data";
import { alternatives, check, closesAt, dayLabel, minutesOf, nowOf, opensAt, timeLabel, timeOf, timeProblem, unit, type Issues } from "./rules";

/** reservation이 없으면 새 예약입니다. */
export type ReservationTarget = { reservation?: Reservation; input: ReservationInput };

const options = Array.from({ length: (closesAt - opensAt) / unit + 1 }, (_, index) => timeOf(opensAt + index * unit)).map((value) => ({ value, label: value }));
const facilityOptions = facilities.map(({ id, name, floor, capacity }) => ({ value: id, label: `${name} · ${floor} · ${capacity}명` }));

type FormProps = {
  api: ReservationsApi;
  target: ReservationTarget;
  reservations: readonly Reservation[];
  onSaved: (reservations: Reservation[], reservation: Reservation) => void;
  /** 그사이 바뀐 예약을 다시 조회합니다. */
  onStale: () => Promise<void>;
  onCancelReservation: (reservation: Reservation) => void;
};

function ReservationForm({ api, target, reservations, onSaved, onStale, onCancelReservation, onClose, onDirtyChange, onPendingChange }: FormProps & {
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const toast = useToast();
  const afterPress = useAfterPress();
  const { reservation, input: initial } = target;
  const [input, setInput] = React.useState(initial);
  // 예약할 수 있는지는 이 값으로 표시합니다. 날짜를 적고 바로 버튼을 눌러도 안내 때문에 버튼이 움직이지 않습니다.
  const [checked, setChecked] = React.useState(initial);
  const [issues, setIssues] = React.useState<Issues>({});
  const [reported, setReported] = React.useState(0);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null);
  const submitButton = React.useRef<HTMLButtonElement>(null);
  const formId = React.useId(), timeId = React.useId();
  const dirty = JSON.stringify(input) !== JSON.stringify(initial);
  // 입력하자마자 닫아도 확인하도록 화면을 그리기 전에 알립니다.
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  React.useEffect(() => onPendingChange(pending), [pending, onPendingChange]);

  const now = nowOf();
  const problem = issues.start ?? timeProblem(reservations, checked, reservation?.id, now);
  const { times, places } = problem ? alternatives(reservations, checked, reservation?.id, now) : { times: [], places: [] };

  const change = (next: Partial<ReservationInput>) => {
    setInput((current) => ({ ...current, ...next }));
    // 정원은 시설마다 다르고 겹침은 시설·날짜·시각에 따라 달라집니다.
    const cleared = [...Object.keys(next), ...("facility" in next ? ["people"] : []), ...("purpose" in next || "people" in next ? [] : ["start"])];
    afterPress.run(() => {
      setChecked((current) => ({ ...current, ...next }));
      setIssues((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !cleared.includes(key))));
    });
    setFailure("");
  };
  const report = (found: Issues) => {
    afterPress.cancel();
    setChecked(input);
    setIssues(found);
    setReported((count) => count + 1);
  };
  // 오류를 그린 뒤 화면 순서로 첫 입력에 포커스를 옮깁니다.
  React.useEffect(() => {
    if (reported) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:is(input, button)')?.focus();
  }, [reported]);
  // 권한 시간이나 시설을 고르면 누른 버튼이 사라지므로 저장 버튼에서 이어 가게 합니다.
  const apply = (next: Partial<ReservationInput>) => {
    change(next);
    submitButton.current?.focus();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    // 읽을 수 없는 입력은 필드가 이유를 표시하고 앞서 확정한 값을 유지하므로 그대로 저장하면 안 됩니다.
    const unread = [...(form.current?.querySelectorAll("input") ?? [])].find((field) => field.value !== "" && field.validity.customError);
    if (unread) return unread.focus();
    const blocked = timeProblem(reservations, input, reservation?.id, nowOf());
    const found = { ...check(input), ...(blocked && { start: blocked }) };
    if (Object.keys(found).length) return report(found);
    setPending(true);
    setFailure("");
    try {
      const saved = await api.save(reservation?.id ?? null, input);
      toast.show({
        severity: "success",
        message: `${dayLabel(saved.reservation.date)} ${timeLabel(saved.reservation)} ${facilityOf(saved.reservation.facility).name} 예약을 ${reservation ? "변경" : "완료"}했습니다.`,
      });
      onSaved(saved.reservations, saved.reservation);
    } catch (error) {
      if (error instanceof Rejection && error.field) {
        // 먼저 들어온 예약을 반영해야 대신 고를 시간을 바르게 권합니다.
        if (error.field === "start") await onStale();
        report({ [error.field]: error.message });
      } else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  const { facility, date, start, end } = input;
  const timeProps = { readOnly: pending, "aria-invalid": problem !== "" || undefined, "aria-describedby": timeId };
  return (
    <>
      <DialogContent>
        <form ref={form} id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <TextField label="용도" required maxLength={60} autoComplete="off" value={input.purpose} error={issues.purpose} readOnly={pending}
            onChange={(event) => change({ purpose: event.target.value })} />
          <div className="rsv-place">
            <Select label="시설" options={facilityOptions} value={facility} readOnly={pending} onValueChange={(next) => change({ facility: next })} />
            <NumberField label="인원" required decimals={0} min="1" max="999" unit="명" value={input.people} error={issues.people} readOnly={pending}
              onValueChange={(people) => change({ people })} />
          </div>
          <div className="rsv-when">
            <DatePicker label="날짜" required min={now.date} value={date} error={issues.date} readOnly={pending} onValueChange={(next) => change({ date: next })} />
            <Select {...timeProps} label="시작" options={options.slice(0, -1)} value={start}
              // 시작을 옮기면 길이를 유지한 채 종료도 함께 옮깁니다.
              onValueChange={(next) => change({ start: next, end: timeOf(Math.min(closesAt, minutesOf(next) + minutesOf(end) - minutesOf(start))) })} />
            <Select {...timeProps} label="종료" options={options.filter((option) => option.value > start)} value={end} onValueChange={(next) => change({ end: next })} />
          </div>
          <div className="rsv-check">
            <p id={timeId} role="status" data-problem={problem !== "" || undefined}>
              {problem || (checked.date ? "예약할 수 있는 시간입니다." : "날짜를 고르면 예약할 수 있는지 확인합니다.")}
            </p>
            {times.length > 0 && (
              <div role="group" aria-label={`${facilityOf(checked.facility).name}의 다른 시간`}>
                <span className="app-sub">{facilityOf(checked.facility).name}의 다른 시간</span>
                <div className="app-row">
                  {times.map((time) => <Button key={time.start} size="sm" variant="outline" color="secondary" disabled={pending} onClick={() => apply(time)}>{timeLabel(time)}</Button>)}
                </div>
              </div>
            )}
            {places.length > 0 && (
              <div role="group" aria-label="같은 시간에 비어 있는 시설">
                <span className="app-sub">같은 시간에 비어 있는 시설</span>
                <div className="app-row">
                  {places.map(({ id, name, capacity }) => (
                    <Button key={id} size="sm" variant="outline" color="secondary" disabled={pending} onClick={() => apply({ facility: id })}>{name} · {capacity}명</Button>
                  ))}
                </div>
              </div>
            )}
            {problem && !times.length && !places.length && <span className="app-sub">이 날짜에는 같은 길이로 비어 있는 시간이 없습니다. 날짜나 이용 시간을 바꿔 보세요.</span>}
          </div>
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions className="rsv-actions">
        {reservation && <Button variant="ghost" color="danger" disabled={pending} onClick={() => onCancelReservation(reservation)}>예약 취소</Button>}
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>닫기</Button>
        <Button ref={submitButton} type="submit" form={formId} loading={pending}>{reservation ? "저장" : "예약"}</Button>
      </DialogActions>
    </>
  );
}

export function ReservationDialog({ target, onClose, onSaved, ...props }: Omit<FormProps, "target"> & {
  target: ReservationTarget | null;
  onClose: () => void;
}) {
  const shown = useLast(target);
  // 열 때마다 새 입력으로 시작하고, 닫히는 동안에는 보던 내용을 유지합니다.
  const opened = React.useRef<{ target: ReservationTarget | null; count: number }>({ target: null, count: 0 });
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
      <Dialog open={target !== null} size={560} onOpenChange={(open) => { if (!open) askToClose(); }}>
        <DialogTitle>{shown?.reservation ? "예약 변경" : "새 예약"}</DialogTitle>
        {shown && <ReservationForm key={opened.current.count} {...props} target={shown} onDirtyChange={setDirty} onPendingChange={setPending} onClose={askToClose}
          onSaved={(reservations, reservation) => {
            onClose();
            onSaved(reservations, reservation);
          }} />}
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
