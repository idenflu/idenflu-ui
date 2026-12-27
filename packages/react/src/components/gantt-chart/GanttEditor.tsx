import * as React from "react";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import { Alert } from "../alert/Alert";
import { Button } from "../button/Button";
import { DatePicker } from "../date-picker/DatePicker";
import { Dialog, DialogActions, DialogContent, DialogTitle } from "../dialog/Dialog";
import { NumberField } from "../number-field/NumberField";
import { dayText, parseDay } from "./gantt-dates";
import type { TaskPlan, TaskValues } from "./gantt-model";

/** The same changes as dragging, with dates typed or chosen. It is the way in for keys, touch and screen readers. */
export function GanttEditor({ plan, text, check, onSave, onClose }: {
  /** The task being edited, or null while closed. */
  plan: TaskPlan | null;
  text: GanttChartMessages;
  check: (plan: TaskPlan, values: TaskValues) => string | undefined;
  onSave: (plan: TaskPlan, values: TaskValues) => void;
  onClose: () => void;
}) {
  // The content stays while the dialog closes.
  const [last, setLast] = React.useState(plan);
  if (plan && plan !== last) setLast(plan);
  return (
    <Dialog size="sm" open={plan !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogTitle>{text.editTitle}</DialogTitle>
      {last && <EditorForm key={last.key} plan={last} text={text} check={check} onSave={onSave} onClose={onClose} />}
    </Dialog>
  );
}

const write = (day: number | null) => (day === null ? null : dayText(day));

function EditorForm({ plan, text, check, onSave, onClose }: {
  plan: TaskPlan;
  text: GanttChartMessages;
  check: (plan: TaskPlan, values: TaskValues) => string | undefined;
  onSave: (plan: TaskPlan, values: TaskValues) => void;
  onClose: () => void;
}) {
  const id = React.useId();
  const [start, setStart] = React.useState(() => write(plan.start));
  const [end, setEnd] = React.useState(() => write(plan.end));
  const [progress, setProgress] = React.useState(() => (plan.progress === null ? null : String(plan.progress)));
  const [refusal, setRefusal] = React.useState<string>();
  const from = parseDay(plan.milestone ? end : start), to = parseDay(end);
  const reversed = from !== null && to !== null && to < from;
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    // A form around the chart is not submitted with it.
    event.stopPropagation();
    if (reversed) return;
    const values = { start: from, end: to, progress: progress === null ? null : Number(progress) };
    const reason = check(plan, values);
    if (reason) setRefusal(reason);
    else onSave(plan, values);
  };
  const changed = <T,>(set: (value: T) => void) => (value: T) => {
    setRefusal(undefined);
    set(value);
  };
  return (
    <>
      <DialogContent>
        <form id={id} noValidate className="idsGanttChart-editor" onSubmit={submit}>
          <div className="idsGanttChart-editorTask">{plan.task.name}</div>
          {!plan.milestone && <DatePicker label={text.startDate} value={start} onValueChange={changed(setStart)} />}
          <DatePicker
            label={plan.milestone ? text.milestoneDate : text.endDate}
            value={end}
            onValueChange={changed(setEnd)}
            error={reversed ? text.reversedDates : undefined}
          />
          {!plan.milestone && (
            <NumberField label={text.progressField} suffix="%" min="0" max="100" value={progress} onValueChange={changed(setProgress)} />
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
