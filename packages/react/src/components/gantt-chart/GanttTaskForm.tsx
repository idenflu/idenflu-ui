import * as React from "react";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import { Alert } from "../alert/Alert";
import { Button } from "../button/Button";
import { DatePicker } from "../date-picker/DatePicker";
import { Dialog, DialogActions, DialogContent, DialogTitle } from "../dialog/Dialog";
import { NumberField } from "../number-field/NumberField";
import { SearchSelect, Select } from "../select/Select";
import { Switch } from "../selection/Switch";
import { TextField } from "../text-field/TextField";
import { dayText, parseDay } from "./gantt-dates";
import type { TaskPlan } from "./gantt-model";
import { branchOf, type TaskFields } from "./gantt-tasks";

export interface TaskFormRequest {
  /** Counts the requests, so each one starts with its own values. */
  id: number;
  title: string;
  /** Key of the task being edited, or null for a new one. */
  key: string | null;
  initial: TaskFields;
  /** Its dates and progress come from the tasks below it. */
  summary: boolean;
}

/** Name, place and schedule of a task that is new or already there. */
export function GanttTaskDialog({ request, ...form }: {
  request: TaskFormRequest | null;
  plans: readonly TaskPlan[];
  text: Required<GanttChartMessages>;
  /** Returns the reason that keeps the dialog open. */
  onSave: (request: TaskFormRequest, fields: TaskFields) => string | undefined;
  onClose: () => void;
}) {
  // The content stays while the dialog closes.
  const [last, setLast] = React.useState(request);
  const name = React.useRef<HTMLInputElement>(null);
  if (request && request !== last) setLast(request);
  return (
    <Dialog size="md" open={request !== null} onOpenChange={(open) => { if (!open) form.onClose(); }} initialFocusRef={name}>
      <DialogTitle>{last?.title}</DialogTitle>
      {last && <TaskForm key={last.id} {...form} request={last} nameRef={name} />}
    </Dialog>
  );
}

const write = (day: number | null) => (day === null ? null : dayText(day));

function TaskForm({ request, plans, text, onSave, onClose, nameRef }: {
  request: TaskFormRequest;
  plans: readonly TaskPlan[];
  text: Required<GanttChartMessages>;
  onSave: (request: TaskFormRequest, fields: TaskFields) => string | undefined;
  onClose: () => void;
  nameRef: React.RefObject<HTMLInputElement | null>;
}) {
  const formId = React.useId();
  const { initial, summary, key } = request;
  const [fields, setFields] = React.useState(initial);
  const [progress, setProgress] = React.useState(() => (initial.progress === null ? null : String(initial.progress)));
  const [unnamed, setUnnamed] = React.useState(false);
  const [refusal, setRefusal] = React.useState<string>();
  const change = (next: Partial<TaskFields>) => {
    setRefusal(undefined);
    setFields((current) => ({ ...current, ...next }));
  };
  const { name, parentId, milestone, start, end, status, assignee, description } = fields;
  const reversed = !summary && !milestone && start !== null && end !== null && end < start;
  const parents = React.useMemo(() => {
    const at = key === null ? -1 : plans.findIndex((plan) => plan.key === key);
    // A task cannot go below itself, and a read-only one takes no new subtasks.
    const without = new Set(at < 0 ? [] : branchOf(plans, at)), seen = new Set<string>();
    return plans.flatMap(({ task, parent }, row) => {
      if (without.has(row) || seen.has(task.id) || (task.readOnly && task.id !== initial.parentId)) return [];
      seen.add(task.id);
      return [{ value: task.id, label: task.name, description: parent >= 0 ? plans[parent].task.name : undefined }];
    });
  }, [plans, key, initial.parentId]);
  const nested = parents.length > 0 || parentId !== "";
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // A form around the chart is not submitted with it.
    event.stopPropagation();
    const form = event.currentTarget;
    if (!name.trim()) {
      setUnnamed(true);
      nameRef.current?.focus();
      return;
    }
    // A date or number that is not finished shows its own message.
    if (reversed || !form.checkValidity()) {
      form.querySelector<HTMLElement>("input:invalid, input[aria-invalid=true]")?.focus();
      return;
    }
    setRefusal(onSave(request, {
      ...fields,
      name: name.trim() === initial.name.trim() ? initial.name : name.trim(),
      progress: progress === null ? null : Number(progress),
      assignee: assignee.trim() === initial.assignee.trim() ? initial.assignee : assignee.trim(),
      description: description.trim() === initial.description.trim() ? initial.description : description.trim(),
    }));
  };
  return (
    <>
      <DialogContent>
        <form id={formId} noValidate className="idsGanttChart-form" onSubmit={submit}>
          <TextField
            ref={nameRef}
            className="idsGanttChart-wideField"
            label={text.taskName}
            required
            autoComplete="off"
            value={name}
            error={unnamed && !name.trim() ? text.taskNameRequired : undefined}
            onChange={(event) => change({ name: event.target.value })}
          />
          {nested && (
            <SearchSelect
              label={text.parentTask}
              options={parents}
              emptyOptionLabel={text.noParent}
              value={parentId}
              onValueChange={(next) => change({ parentId: next })}
            />
          )}
          <TextField
            className={nested ? undefined : "idsGanttChart-wideField"}
            label={text.assigneeField}
            autoComplete="off"
            value={assignee}
            onChange={(event) => change({ assignee: event.target.value })}
          />
          {summary ? (
            <p className="idsGanttChart-formNote">{text.computedDates}</p>
          ) : (
            <>
              <Switch
                className="idsGanttChart-wideField"
                label={text.milestone}
                checked={milestone}
                onChange={(event) => {
                  const { checked } = event.target;
                  // The day of a milestone is its end, so the only date that is known becomes both.
                  change(checked ? { milestone: true, end: end ?? start } : { milestone: false, start: start ?? end });
                }}
              />
              {!milestone && (
                <DatePicker label={text.startDate} value={write(start)} onValueChange={(next) => change({ start: parseDay(next) })} />
              )}
              <DatePicker
                label={milestone ? text.milestoneDate : text.endDate}
                value={write(end)}
                onValueChange={(next) => change({ end: parseDay(next) })}
                error={reversed ? text.reversedDates : undefined}
              />
              {!milestone && (
                <NumberField
                  label={text.progressField}
                  suffix="%"
                  min="0"
                  max="100"
                  value={progress}
                  onValueChange={(next) => {
                    setRefusal(undefined);
                    setProgress(next);
                  }}
                />
              )}
            </>
          )}
          <Select
            label={text.statusField}
            options={[
              { value: "normal", label: text.statusNormal },
              { value: "delayed", label: text.statusDelayed },
              { value: "done", label: text.statusDone },
              { value: "onHold", label: text.statusOnHold },
            ]}
            emptyOptionLabel={text.noStatus}
            value={status}
            onValueChange={(next) => change({ status: next })}
          />
          <TextField
            className="idsGanttChart-wideField"
            label={text.descriptionField}
            autoComplete="off"
            value={description}
            onChange={(event) => change({ description: event.target.value })}
          />
          {refusal && <Alert className="idsGanttChart-wideField" severity="danger" role="alert">{refusal}</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" onClick={onClose}>{text.cancel}</Button>
        <Button type="submit" form={formId}>{text.save}</Button>
      </DialogActions>
    </>
  );
}
