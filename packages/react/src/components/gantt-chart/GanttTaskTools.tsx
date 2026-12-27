import * as React from "react";
import { CopyIcon, EditIcon, KeyboardArrowDownIcon, PlusIcon, TrashIcon } from "../../icons";
import { Button } from "../button/Button";
import { ConfirmDialog } from "../confirm-dialog/ConfirmDialog";
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import { GanttTaskDialog, type TaskFormRequest } from "./GanttTaskForm";
import { parseDay } from "./gantt-dates";
import { isSummary, type TaskPlan } from "./gantt-model";
import { editedTask, fieldsOf, parentGuard, replaceTask, removalLock, taskLocks, withCopy, withNewTask, withoutBranch, type TaskFields } from "./gantt-tasks";
import type { GanttChartProps, GanttChartTask, GanttChartTaskListChange } from "./gantt-types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useAskedChange, type AskedChange } from "./use-asked-change";

const sameField = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** What the user agreed to delete. Apps may replace every object with the same values, so the values are compared. */
const deletionOf = ({ removed, updated }: ReturnType<typeof withoutBranch>) => JSON.stringify([
  removed.map(({ id, name, parentId, start, end, progress, dependsOn, dependencies, description, milestone, status, assignee, baselineStart, baselineEnd }) =>
    [id, name, parentId, start, end, progress, dependsOn, dependencies, description, milestone, status, assignee, baselineStart, baselineEnd]),
  updated.map(({ id }) => id),
]);

/** Adding, editing, copying and deleting tasks. The chart draws what this returns and hands its keys over. */
export function useGanttTasks({ enabled, tasks, plans, rowOf, target, today, text, validate, onChange, onOpen, goTo, focusRow, onRemoved, say }: {
  enabled: boolean;
  tasks: readonly GanttChartTask[];
  plans: readonly TaskPlan[];
  /** Row of every plan. */
  rowOf: readonly number[];
  /** Plan that the menu works on, or -1. */
  target: number;
  today: number | null;
  text: Required<GanttChartMessages>;
  validate: GanttChartProps["validateTaskChange"];
  onChange: GanttChartProps["onTaskListChange"];
  /** Runs before a dialog covers the chart. */
  onOpen: () => void;
  goTo: (at: number) => void;
  focusRow: (row: number) => void;
  onRemoved: (ids: ReadonlySet<string>) => void;
  say: (message: string) => void;
}) {
  const [form, setForm] = React.useState<TaskFormRequest | null>(null);
  const [removing, setRemoving] = React.useState<{ key: string; agreed: string; changed?: boolean } | null>(null);
  const [menu, setMenu] = React.useState(false);
  const requests = React.useRef(0);
  const firstAdd = React.useRef<HTMLButtonElement>(null);

  // `proceed` was made before the change, so what it needs is read from the latest render.
  const latest = React.useRef({ plans, goTo, focusRow });
  latest.current = { plans, goTo, focusRow };
  const expect = useAskedChange(plans, say);

  const ask = (next: GanttChartTask[], asked: AskedChange, change: GanttChartTaskListChange) => {
    if (!enabled) return;
    expect(asked);
    onChange?.(next, change);
  };
  const appears = (id: string) => ({
    kept: (list: readonly TaskPlan[]) => list.some(({ task }) => task.id === id),
    proceed: () => latest.current.goTo(latest.current.plans.findIndex(({ task }) => task.id === id)),
  });

  const open = (title: string, key: string | null, initial: TaskFields, summary = false) => {
    onOpen();
    setForm({ id: ++requests.current, title, key, initial, summary });
  };
  const add = (parent = -1) => {
    const above = parent < 0 ? null : plans[parent];
    // A first subtask starts with the dates of its parent, which come from the subtasks from then on.
    const start = above?.start ?? above?.end ?? today;
    open(above ? text.addSubtaskTo(above.task.name) : text.addTask, null, {
      name: "", parentId: above?.task.id ?? "", milestone: false, start, end: above?.end ?? start, progress: 0, status: "", assignee: "", description: "",
    });
  };
  const edit = (at: number) => open(text.editTask, plans[at].key, fieldsOf(plans, plans[at]), isSummary(plans[at]));
  const copy = (at: number) => {
    const { name } = plans[at].task, next = withCopy(tasks, plans, at, text.copyOf(name));
    ask(next.tasks, { message: text.taskDuplicated(name), ...appears(next.task.id) },
      { type: "duplicate", source: plans[at].task, task: next.task, tasks: next.copies });
  };
  const save = (request: TaskFormRequest, fields: TaskFields) => {
    const parent = plans.find(({ task }) => task.id === fields.parentId);
    // It may have become read-only while the dialog was open.
    if (parent?.task.readOnly && (request.key === null || fields.parentId !== request.initial.parentId)) return text.parentLocked;
    if (request.key === null) {
      const next = withNewTask(tasks, fields);
      ask(next.tasks, { message: text.taskAdded(fields.name), ...appears(next.id) }, { type: "add", task: next.task });
      setForm(null);
      return undefined;
    }
    const plan = plans.find(({ key }) => key === request.key);
    if (!plan) {
      setForm(null);
      return undefined;
    }
    if (plan.task.readOnly) return text.taskLocked;
    const change = editedTask(plan, request.initial, fields), { previous, task } = change;
    const names = [...new Set([...Object.keys(previous), ...Object.keys(task)])] as (keyof GanttChartTask)[];
    const changed = names.filter((name) => !sameField(previous[name], task[name]));
    if (changed.some((name) => ["start", "end", "progress", "milestone"].includes(name))) {
      // One date is new and the other may have changed while the dialog was open.
      const start = parseDay(task.start), end = parseDay(task.end);
      if (!isSummary(plan) && !task.milestone && start !== null && end !== null && end < start) return text.reversedDates;
      const reason = validate?.(change);
      if (reason) return reason;
    }
    const next = replaceTask(tasks, change);
    const refusal = changed.includes("parentId") && parentGuard(tasks)(next);
    if (refusal) return text[refusal];
    if (changed.length) {
      ask(next, {
        message: text.taskUpdated(task.name),
        kept: (list) => {
          const now = list.find(({ key }) => key === request.key)?.task;
          return !!now && changed.every((name) => sameField(now[name], task[name]));
        },
      }, { type: "edit", previous, task });
    }
    setForm(null);
    return undefined;
  };

  const removedAt = !enabled || removing === null ? -1 : plans.findIndex(({ key }) => key === removing.key);
  const removal = React.useMemo(
    () => (removedAt < 0 ? null : { name: plans[removedAt].task.name, ...withoutBranch(tasks, plans, removedAt) }), [tasks, plans, removedAt]);
  // The question stays while its dialog closes.
  const question = React.useRef(removal);
  if (removal) question.current = removal;
  const askRemoval = (at: number) => {
    onOpen();
    setRemoving({ key: plans[at].key, agreed: deletionOf(withoutBranch(tasks, plans, at)) });
  };
  const removedLock = removal && removalLock(plans, removedAt);
  const remove = () => {
    // The reason is in the dialog already.
    if (!removing || !removal || removedLock) return;
    // What the user read when the question opened may no longer be what would go.
    const agreed = deletionOf(removal);
    if (agreed !== removing.agreed) {
      setRemoving({ ...removing, agreed, changed: true });
      return;
    }
    setRemoving(null);
    const { ids } = removal, row = rowOf[removedAt], left = removal.tasks.length;
    ask(removal.tasks, {
      message: text.taskDeleted(removal.name),
      kept: (list) => (ids.size ? !list.some(({ task }) => ids.has(task.id)) : list.length <= left),
      proceed: () => {
        onRemoved(ids);
        const { plans: rest } = latest.current;
        if (rest.length) latest.current.focusRow(row);
        else firstAdd.current?.focus();
      },
    }, { type: "remove", task: plans[removedAt].task, tasks: removal.removed, updatedTasks: removal.updated });
  };

  // What was closed because the chart became read-only or the task went must not come back later.
  const editingGone = form !== null && form.key !== null && !plans.some(({ key }) => key === form.key);
  const removalGone = removing !== null && removal === null;
  useClientLayoutEffect(() => {
    if (!enabled) setMenu(false);
    if (!enabled || editingGone) setForm(null);
    if (removalGone) setRemoving(null);
  }, [enabled, editingGone, removalGone]);

  // Finding them walks the tasks, so a closed menu does not look.
  const locks = React.useMemo(() => (menu && target >= 0 ? taskLocks(plans, target) : null), [menu, plans, target]);

  // Stays once it was there, so a dialog can close and return the focus.
  const used = React.useRef(false);
  if (enabled) used.current = true;
  const dialogs = used.current && (
    <>
      <GanttTaskDialog
        request={enabled && !editingGone ? form : null}
        plans={plans}
        text={text}
        onSave={save}
        onClose={() => setForm(null)}
      />
      <ConfirmDialog
        destructive
        open={removal !== null}
        onOpenChange={() => setRemoving(null)}
        title={question.current ? text.deleteTaskTitle(question.current.name) : ""}
        description={question.current ? text.deleteTaskDescription(question.current.subtasks, question.current.links) : undefined}
        error={removedLock ? text[removedLock] : removing?.changed ? text.deleteTaskChanged : undefined}
        confirmLabel={text.deleteTask}
        retryLabel={text.deleteTask}
        onConfirm={remove}
      />
    </>
  );
  if (!enabled) return { dialogs, manager: null };

  const commands = {
    child: () => add(target),
    edit: () => edit(target),
    copy: () => copy(target),
    remove: () => askRemoval(target),
  };
  const item = (name: keyof typeof commands, label: string, icon: React.ReactNode, danger = false) => (
    <DropdownMenuItem value={name} icon={icon} color={danger ? "danger" : undefined} disabled={!!locks?.[name]}>
      <span>
        {label}
        {locks?.[name] && <span className="idsGanttChart-menuNote">{text[locks[name]]}</span>}
      </span>
    </DropdownMenuItem>
  );
  const addButton = (ref?: React.Ref<HTMLButtonElement>) => (
    <Button ref={ref} size="sm" variant="outline" color="secondary" onClick={() => add()}>
      <PlusIcon />
      {text.addTask}
    </Button>
  );
  const targetName = target >= 0 ? plans[target].task.name : "";
  const manager = {
    /** Below the message of an empty chart. */
    first: <div className="idsGanttChart-emptyActions">{addButton(firstAdd)}</div>,
    tools: (
      <div className="idsGanttChart-manage">
        {addButton()}
        <DropdownMenu
          size="sm"
          label={targetName ? text.manageTaskOf(targetName) : text.manageTask}
          open={menu}
          onOpenChange={setMenu}
          onSelect={(name) => commands[name as keyof typeof commands]()}
          trigger={
            <Button size="sm" variant="outline" color="secondary" disabled={target < 0} aria-label={targetName ? text.manageTaskOf(targetName) : undefined}>
              {text.manageTask}
              <KeyboardArrowDownIcon />
            </Button>
          }
        >
          {/* The menu has the same name for assistive technology. */}
          <div aria-hidden="true" className="idsGanttChart-menuTask">{targetName}</div>
          {item("child", text.addSubtask, <PlusIcon />)}
          {item("edit", text.editTask, <EditIcon />)}
          {item("copy", text.duplicateTask, <CopyIcon />)}
          <DropdownMenuDivider />
          {item("remove", text.deleteTask, <TrashIcon />, true)}
        </DropdownMenu>
      </div>
    ),
    shortcuts: (plan: TaskPlan) => (plan.task.readOnly ? undefined : "F2 Delete"),
    /** Whether a key of a row was one of these. F2 comes here only for a row without a schedule to edit. */
    keyDown(key: string, at: number) {
      const deletes = key === "Delete" || key === "Backspace";
      if (!deletes && key !== "F2") return false;
      const lock = deletes ? removalLock(plans, at) : plans[at].task.readOnly ? "taskLocked" : undefined;
      if (lock) say(text[lock]);
      else if (deletes) askRemoval(at);
      else edit(at);
      return true;
    },
  };
  return { dialogs, manager };
}
