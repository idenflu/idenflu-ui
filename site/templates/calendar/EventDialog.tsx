import * as React from "react";
import {
  Alert, Button, Checkbox, DatePicker, Dialog, DialogActions, DialogContent, DialogTitle, Select, TextArea, TextField, TimePicker, useToast,
} from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useAfterPress, useLast, useUnloadGuard } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { CalendarApi } from "./api";
import { categories, rooms, type CalendarEvent, type Category, type EventInput } from "./data";
import { check, minutesOf, timeOf, type Issues } from "./rules";

/** event가 없으면 새 일정입니다. date는 처음 표시할 날짜이고 start는 시간표에서 누른 시각입니다. */
export type EventTarget = { event?: CalendarEvent; date: string; start?: string };

const lastMinute = 23 * 60 + 55;
const later = (time: string, minutes: number) => timeOf(Math.min(lastMinute, minutesOf(time) + minutes));
function inputOf({ event, date, start = "09:00" }: EventTarget): EventInput {
  if (!event) return { title: "", category: "meeting", allDay: false, date, endDate: date, start, end: later(start, 60), room: "", memo: "" };
  const { id: _id, ...input } = event;
  // 옮기지 못한 일정을 열면 옮기려던 날짜에서 이어서 고칩니다.
  return date === event.date ? input : { ...input, date, endDate: date };
}
const categoryOptions = Object.entries(categories).map(([value, { label }]) => ({ value, label }));

function EventForm({ api, target, onSaved, onRemove, onCancel, onDirtyChange, onPendingChange }: {
  api: CalendarApi;
  target: EventTarget;
  onSaved: (events: CalendarEvent[], event: CalendarEvent) => void;
  onRemove: (event: CalendarEvent) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const toast = useToast();
  const afterPress = useAfterPress();
  const { event } = target;
  const [initial] = React.useState(() => inputOf(target));
  const [input, setInput] = React.useState(initial);
  const [issues, setIssues] = React.useState<Issues>({});
  const [reported, setReported] = React.useState(0);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null);
  const formId = React.useId();
  const dirty = JSON.stringify(input) !== JSON.stringify(initial);
  // 입력하자마자 닫아도 확인하도록 화면을 그리기 전에 알립니다.
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  React.useEffect(() => onPendingChange(pending), [pending, onPendingChange]);

  const change = (next: Partial<EventInput>) => {
    setInput((current) => ({ ...current, ...next }));
    // 시작과 종료는 서로 비교하고 회의실은 시간에 따라 겹치므로, 시간을 바꾸면 관련 오류를 함께 지웁니다.
    const cleared = "title" in next || "memo" in next || "category" in next ? Object.keys(next) : ["date", "endDate", "start", "end", "room"];
    afterPress.run(() => setIssues((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !cleared.includes(key)))));
    setFailure("");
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
    // 날짜나 시각으로 읽을 수 없는 입력은 필드가 이유를 표시하고 앞서 확정한 값을 유지하므로 그대로 저장하면 안 됩니다.
    const unread = [...(form.current?.querySelectorAll("input") ?? [])].find((field) => field.value !== "" && field.validity.customError);
    if (unread) return unread.focus();
    const found = check(input);
    if (Object.keys(found).length) return report(found);
    setPending(true);
    setFailure("");
    try {
      const saved = await api.save(event?.id ?? null, input);
      toast.show({ severity: "success", message: `‘${saved.event.title}’ 일정을 ${event ? "저장" : "등록"}했습니다.` });
      onSaved(saved.events, saved.event);
    } catch (error) {
      if (error instanceof Rejection && error.field) report({ [error.field]: error.message });
      else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  const { allDay, date, endDate, start, end } = input;
  return (
    <>
      <DialogContent>
        <form ref={form} id={formId} noValidate className="app-stack" onSubmit={(submitted) => void submit(submitted)}>
          <TextField label="제목" required maxLength={60} autoComplete="off" value={input.title} error={issues.title} readOnly={pending} onChange={(typed) => change({ title: typed.target.value })} />
          <Select label="분류" options={categoryOptions} value={input.category} readOnly={pending} onValueChange={(category) => change({ category: category as Category })} />
          <Checkbox label="종일" checked={allDay} disabled={pending} onChange={(checked) => change(checked.target.checked
            ? { allDay: true, endDate: date } : { allDay: false, start: start ?? "09:00", end: end ?? "10:00" })} />
          <div className="cal-when" data-all-day={allDay || undefined}>
            <DatePicker label={allDay ? "시작일" : "날짜"} required value={date} error={issues.date} readOnly={pending}
              // 종료일이 앞서게 되면 하루 일정으로 맞춥니다.
              onValueChange={(next) => change({ date: next, ...(next && (!allDay || !endDate || endDate < next) && { endDate: next }) })} />
            {allDay ? (
              <DatePicker label="종료일" required value={endDate} error={issues.endDate} readOnly={pending} onValueChange={(next) => change({ endDate: next })} />
            ) : (
              <>
                <TimePicker label="시작" required minuteStep={5} value={start} error={issues.start} readOnly={pending}
                  // 시작을 옮기면 길이를 유지한 채 종료도 함께 옮깁니다.
                  onValueChange={(next) => change({ start: next, ...(next && start && end && end > start && { end: later(next, minutesOf(end) - minutesOf(start)) }) })} />
                <TimePicker label="종료" required minuteStep={5} value={end} error={issues.end} readOnly={pending} onValueChange={(next) => change({ end: next })} />
              </>
            )}
          </div>
          {!allDay && (
            <Select label="회의실" clearable placeholder="사용하지 않음" options={rooms} value={input.room} error={issues.room} readOnly={pending} onValueChange={(room) => change({ room })} />
          )}
          <TextArea label="메모" rows={3} maxLength={300} value={input.memo} readOnly={pending} onChange={(typed) => change({ memo: typed.target.value })} />
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions className="cal-dialog-actions">
        {event && <Button variant="ghost" color="danger" disabled={pending} onClick={() => onRemove(event)}>삭제</Button>}
        <Button variant="outline" color="secondary" disabled={pending} onClick={onCancel}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>{event ? "저장" : "등록"}</Button>
      </DialogActions>
    </>
  );
}

export function EventDialog({ target, onClose, onSaved, ...props }: {
  api: CalendarApi;
  target: EventTarget | null;
  onClose: () => void;
  onSaved: (events: CalendarEvent[], event: CalendarEvent) => void;
  onRemove: (event: CalendarEvent) => void;
}) {
  const shown = useLast(target);
  // 열 때마다 새 입력으로 시작하고, 닫히는 동안에는 보던 내용을 유지합니다.
  const opened = React.useRef<{ target: EventTarget | null; count: number }>({ target: null, count: 0 });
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
        <DialogTitle>{shown?.event ? "일정 편집" : "새 일정"}</DialogTitle>
        {shown && <EventForm key={opened.current.count} {...props} target={shown} onDirtyChange={setDirty} onPendingChange={setPending} onCancel={askToClose}
          onSaved={(events, event) => {
            onClose();
            onSaved(events, event);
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
