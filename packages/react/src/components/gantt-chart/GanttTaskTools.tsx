import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { CopyIcon, EditIcon, KeyboardArrowDownIcon, PlusIcon, TrashIcon } from "../../icons";
import { Button } from "../button/Button";
import { ConfirmDialog } from "../confirm-dialog/ConfirmDialog";
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import { GanttTaskDialog, type TaskFormRequest } from "./GanttTaskForm";
import { isSummary, type TaskPlan } from "./gantt-model";
import { editedTask, fieldsOf, parentRefusal, replaceTask, removalLock, taskLocks, withCopy, withNewTask, withoutBranch, type TaskFields } from "./gantt-tasks";
import type { GanttChartProps, GanttChartTask } from "./gantt-types";

/** A change the app was asked for. It is read out once the tasks have it. */
interface Asked {
  message: string;
  kept: (plans: readonly TaskPlan[]) => boolean;
  /** Moves the focus to where the user goes on. */
  proceed?: () => void;
  /** The app stored it later, and the user may have moved on. */
  late: boolean;
}

const sameField = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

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
  const [removing, setRemoving] = React.useState<string | null>(null);
  const [asked, setAsked] = React.useState<Asked | null>(null);
  const [menu, setMenu] = React.useState(false);
  const requests = React.useRef(0);
  const firstAdd = React.useRef<HTMLButtonElement>(null);

  // `proceed` was made before the change, so what it needs is read from the latest render.
  const latest = React.useRef({ plans, goTo, focusRow });
  latest.current = { plans, goTo, focusRow };
  useClientLayoutEffect(() => {
    if (!asked) return;
    if (!asked.kept(plans)) {
      asked.late = true;
      return;
    }
    setAsked(null);
    say(asked.message);
    // The closed dialog has already returned the focus to its opener, which may be gone.
    const { activeElement, body } = document;
    if (!asked.late || !activeElement || activeElement === body) asked.proceed?.();
  }, [asked, plans]);

  const ask = (next: GanttChartTask[], change: Omit<Asked, "late">) => {
    setAsked({ ...change, late: false });
    onChange?.(next);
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
    ask(next.tasks, { message: text.taskDuplicated(name), ...appears(next.id) });
  };
  const save = (request: TaskFormRequest, fields: TaskFields) => {
    if (request.key === null) {
      const next = withNewTask(tasks, fields);
      ask(next.tasks, { message: text.taskAdded(fields.name), ...appears(next.id) });
      setForm(null);
      return undefined;
    }
    const plan = plans.find(({ key }) => key === request.key);
    if (!plan) {
      setForm(null);
      return undefined;
    }
    const change = editedTask(plan, request.initial, fields), { previous, task } = change;
    const names = [...new Set([...Object.keys(previous), ...Object.keys(task)])] as (keyof GanttChartTask)[];
    const changed = names.filter((name) => !sameField(previous[name], task[name]));
    if (changed.some((name) => ["start", "end", "progress", "milestone"].includes(name))) {
      const reason = validate?.(change);
      if (reason) return reason;
    }
    const next = replaceTask(tasks, change);
    const refusal = changed.includes("parentId") && parentRefusal(tasks, next);
    if (refusal) return text[refusal];
    if (changed.length) {
      ask(next, {
        message: text.taskUpdated(task.name),
        kept: (list) => {
          const now = list.find(({ key }) => key === request.key)?.task;
          return !!now && changed.every((name) => sameField(now[name], task[name]));
        },
      });
    }
    setForm(null);
    return undefined;
  };

  const removedAt = removing === null ? -1 : plans.findIndex(({ key }) => key === removing);
  const removal = React.useMemo(
    () => (removedAt < 0 ? null : { name: plans[removedAt].task.name, ...withoutBranch(tasks, plans, removedAt) }), [tasks, plans, removedAt]);
  // The question stays while its dialog closes.
  const question = React.useRef(removal);
  if (removal) question.current = removal;
  const remove = () => {
    setRemoving(null);
    if (!removal) return;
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
    });
  };

  // Finding them walks the tasks, so a closed menu does not look.
  const locks = React.useMemo(() => (menu && target >= 0 ? taskLocks(plans, target) : null), [menu, plans, target]);

  if (!enabled) return null;

  const commands = {
    child: () => add(target),
    edit: () => edit(target),
    copy: () => copy(target),
    remove: () => {
      onOpen();
      setRemoving(plans[target].key);
    },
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
  return {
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
    dialogs: (
      <>
        <GanttTaskDialog
          request={form && (form.key === null || plans.some(({ key }) => key === form.key)) ? form : null}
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
          confirmLabel={text.deleteTask}
          onConfirm={remove}
        />
      </>
    ),
    shortcuts: (plan: TaskPlan) => (plan.task.readOnly ? undefined : "F2 Delete"),
    /** Whether a key of a row was one of these. F2 comes here only for a row without a schedule to edit. */
    keyDown(key: string, at: number) {
      const deletes = key === "Delete" || key === "Backspace";
      if (!deletes && key !== "F2") return false;
      const lock = deletes ? removalLock(plans, at) : plans[at].task.readOnly ? "taskLocked" : undefined;
      if (lock) say(text[lock]);
      else if (deletes) {
        onOpen();
        setRemoving(plans[at].key);
      } else edit(at);
      return true;
    },
  };
}
