import * as React from "react";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import { Alert } from "../alert/Alert";
import { Button } from "../button/Button";
import { DatePicker } from "../date-picker/DatePicker";
import { Dialog, DialogActions, DialogContent, DialogTitle } from "../dialog/Dialog";
import { NumberField } from "../number-field/NumberField";
import { dateKey, parseDate } from "../date-picker/date-utils";
import { dayText, parseDay } from "./gantt-dates";
import type { TaskPlan, TaskValues } from "./gantt-model";

/** One opening of the editor. */
export interface EditRequest {
  /** Counts the openings, so each one starts with the values of the task. */
  id: number;
  /** The task as it is now. */
  plan: TaskPlan;
}

/** The same changes as dragging, with dates typed or chosen. It is the way in for keys, touch and screen readers. */
export function GanttEditor({ request, text, check, onSave, onClose }: {
  /** Null while closed. */
  request: EditRequest | null;
  text: GanttChartMessages;
  check: (plan: TaskPlan, values: TaskValues) => string | undefined;
  onSave: (plan: TaskPlan, values: TaskValues) => void;
  onClose: () => void;
}) {
  // The content stays while the dialog closes.
  const [last, setLast] = React.useState(request);
  if (request && (request.id !== last?.id || request.plan !== last.plan)) setLast(request);
  return (
    <Dialog size="sm" open={request !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogTitle>{text.editTitle}</DialogTitle>
      {last && <EditorForm key={last.id} plan={last.plan} text={text} check={check} onSave={onSave} onClose={onClose} />}
    </Dialog>
  );
}

interface Fields { start: string | null; end: string | null; progress: string | null }

const write = (day: number | null) => (day === null ? null : dayText(day));
/** A date the way the field writes it. One that cannot be read stays, so it is corrected and not lost. */
const written = (value: string | null | undefined) => {
  const date = value ? parseDate(value) : null;
  return date ? dateKey(date) : value || null;
};
/** Dates that contradict each other or cannot be read are not in the plan, so they come from the task. */
function fieldsOf({ task, issue, milestone, start, end, progress }: TaskPlan): Fields {
  const wrong = issue === "invalidDate" || issue === "reversedDates";
  return {
    start: wrong ? written(task.start) : write(start),
    end: wrong ? written(milestone ? task.end || task.start : task.end) : write(end),
    progress: progress === null ? null : String(progress),
  };
}
const unread = (value: string | null) => value !== null && parseDay(value) === null;

function EditorForm({ plan, text, check, onSave, onClose }: {
  plan: TaskPlan;
  text: GanttChartMessages;
  check: (plan: TaskPlan, values: TaskValues) => string | undefined;
  onSave: (plan: TaskPlan, values: TaskValues) => void;
  onClose: () => void;
}) {
  const id = React.useId();
  // Only what the user set. The other fields follow the task, which may change while the dialog is open.
  const [edits, setEdits] = React.useState<Partial<Fields>>({});
  const { start, end, progress } = { ...fieldsOf(plan), ...edits };
  const [refusal, setRefusal] = React.useState<string>();
  const from = parseDay(plan.milestone ? end : start), to = parseDay(end);
  const reversed = from !== null && to !== null && to < from;
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // A form around the chart is not submitted with it.
    event.stopPropagation();
    const form = event.currentTarget;
    // A date that cannot be read is not in the values, so the fields decide whether all of them count.
    if (reversed || unread(end) || (!plan.milestone && unread(start)) || !form.checkValidity()) {
      form.querySelector<HTMLElement>("input:invalid, input[aria-invalid=true]")?.focus();
      return;
    }
    const values = { start: from, end: to, progress: progress === null ? null : Number(progress) };
    const reason = check(plan, values);
    if (reason) setRefusal(reason);
    else onSave(plan, values);
  };
  const change = (next: Partial<Fields>) => {
    setRefusal(undefined);
    setEdits((current) => ({ ...current, ...next }));
  };
  return (
    <>
      <DialogContent>
        <form id={id} noValidate className="idsGanttChart-editor" onSubmit={submit}>
          <div className="idsGanttChart-editorTask">{plan.task.name}</div>
          {!plan.milestone && <DatePicker label={text.startDate} value={start} onValueChange={(next) => change({ start: next })} error={unread(start) ? text.invalidDate : undefined} />}
          <DatePicker
            label={plan.milestone ? text.milestoneDate : text.endDate}
            value={end}
            onValueChange={(next) => change({ end: next })}
            error={unread(end) ? text.invalidDate : reversed ? text.reversedDates : undefined}
          />
          {!plan.milestone && (
            <NumberField label={text.progressField} suffix="%" min="0" max="100" value={progress} onValueChange={(next) => change({ progress: next })} />
          )}
          {refusal && <Alert severity="danger" role="alert">{refusal}</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" onClick={onClose}>{text.cancel}</Button>
        <Button type="submit" form={id}>{text.save}</Button>
      </DialogActions>
    </>
  );
}
