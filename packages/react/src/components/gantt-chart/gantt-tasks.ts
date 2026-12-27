import { taskChange } from "./gantt-changes";
import { dayText } from "./gantt-dates";
import { forEachCircularLink } from "./gantt-graph";
import { isSummary, planTasks, taskLinks, type TaskLink, type TaskPlan, type TaskValues } from "./gantt-model";
import type { GanttChartTask, GanttChartTaskChange } from "./gantt-types";

/** What the dialog of a task edits. Empty text and null mean not set. */
export interface TaskFields extends TaskValues {
  name: string;
  /** Empty on the top level. */
  parentId: string;
  milestone: boolean;
  status: string;
  assignee: string;
  description: string;
}

/** Position of a task followed by those of every task below it. */
export function branchOf(plans: readonly TaskPlan[], at: number): number[] {
  const found = [at];
  for (let next = 0; next < found.length; next += 1) found.push(...plans[found[next]].children);
  return found;
}

/** IDs a task waits for in the chart. `dependencies` replaces `dependsOn`. */
const waitsFor = ({ dependsOn, dependencies }: GanttChartTask): readonly string[] =>
  dependencies ? dependencies.map(({ taskId }) => taskId) : dependsOn ?? [];

/** Name of the message that tells why a task stays. It walks the whole list, so ask only when the user is about to delete. */
export function removalLock(plans: readonly TaskPlan[], at: number) {
  if (plans[at].task.readOnly) return "taskLocked" as const;
  const branch = new Set(branchOf(plans, at)), ids = new Set<string>();
  for (const row of branch) {
    if (plans[row].task.readOnly) return "subtaskLocked" as const;
    ids.add(plans[row].task.id);
  }
  // Deleting the task would change what a read-only task waits for.
  return plans.some(({ task }, row) => task.readOnly && !branch.has(row) && waitsFor(task).some((id) => ids.has(id)))
    ? ("successorLocked" as const) : undefined;
}

/** The same for every command of the menu. */
export function taskLocks(plans: readonly TaskPlan[], at: number) {
  const plan = plans[at], own = plan.task.readOnly ? ("taskLocked" as const) : undefined;
  return {
    edit: own,
    // A task of its own dates would lose them to its first subtask.
    child: own,
    copy: plan.parent >= 0 && plans[plan.parent].task.readOnly ? ("parentLocked" as const) : undefined,
    remove: removalLock(plans, at),
  };
}

/** An ID that no task has and no task refers to, so an old link does not find the new task. */
function newIds(tasks: readonly GanttChartTask[]) {
  const used = new Set<string>();
  for (const { id, parentId, dependsOn, dependencies } of tasks) {
    used.add(id);
    if (parentId != null) used.add(parentId);
    dependsOn?.forEach((other) => used.add(other));
    dependencies?.forEach(({ taskId }) => used.add(taskId));
  }
  const stamp = Date.now().toString(36);
  return () => {
    let id: string;
    // crypto.randomUUID is missing on pages without HTTPS.
    do id = `task-${stamp}-${Math.random().toString(36).slice(2, 8)}`;
    while (used.has(id));
    used.add(id);
    return id;
  };
}

/** The fields of a task the way the dialog shows them. */
export const fieldsOf = (plans: readonly TaskPlan[], { task, start, end, progress, parent }: TaskPlan): TaskFields => ({
  name: task.name,
  parentId: parent >= 0 ? plans[parent].task.id : "",
  milestone: task.milestone === true,
  start, end, progress,
  status: task.status ?? "",
  assignee: task.assignee ?? "",
  description: task.description ?? "",
});

/** Changes `fields` from what the dialog opened with. Everything else, also what the app added, stays as it is. */
export function editedTask(plan: TaskPlan, initial: TaskFields, fields: TaskFields): GanttChartTaskChange {
  const changed = (name: keyof TaskFields) => fields[name] !== initial[name];
  // Dates that arrived while the dialog was open stay unless the user set them too.
  const kept = (name: "start" | "end" | "progress") => (changed(name) ? fields[name] : plan[name]);
  let { task } = plan;
  if (!isSummary(plan)) {
    const values = { start: kept("start"), end: kept("end"), progress: kept("progress") };
    if (changed("milestone")) {
      const { milestone } = fields, write = (day: number | null) => (day === null ? null : dayText(day));
      // A start that is hidden from now on must not end up after the day of the milestone.
      task = { ...task, milestone, start: milestone ? null : write(values.start), end: write(values.end) };
      if (values.progress !== plan.progress) task.progress = values.progress;
    } else {
      if (plan.milestone) values.start = values.end;
      task = taskChange(plan, values, "edit").task;
    }
  }
  task = { ...task };
  if (changed("name")) task.name = fields.name;
  if (changed("parentId")) task.parentId = fields.parentId || null;
  if (changed("status")) task.status = (fields.status || null) as GanttChartTask["status"];
  if (changed("assignee")) task.assignee = fields.assignee || null;
  if (changed("description")) {
    if (fields.description) task.description = fields.description;
    else delete task.description;
  }
  return { type: "edit", previous: plan.task, task };
}

const nothing = { name: "", parentId: "", milestone: false, start: null, end: null, progress: null, status: "", assignee: "", description: "" };

/** The list with a new task at its end, which is also the end of its parent. */
export function withNewTask(tasks: readonly GanttChartTask[], fields: TaskFields) {
  const id = newIds(tasks)();
  const [blank] = planTasks([{ id, name: "" }]);
  const { task } = editedTask(blank, nothing, fields);
  return { id, task, tasks: [...tasks, task] };
}

export const replaceTask = (tasks: readonly GanttChartTask[], { previous, task }: GanttChartTaskChange) =>
  tasks.map((other) => (other === previous ? task : other));

/**
 * Name of the message that tells why a task cannot go below another parent: a link would then join
 * a parent with a task below it, or be part of a circle. The data may already have such links, and
 * one circle may open while another closes, so each link is compared and not their number. The
 * list before is read once for any number of changed lists.
 */
export function parentGuard(tasks: readonly GanttChartTask[]) {
  const read = (list: readonly GanttChartTask[]) => {
    const plans = planTasks(list), links = taskLinks(plans);
    const isBelow = (at: number, above: number) => {
      let row = plans[at].parent;
      while (row >= 0 && row !== above) row = plans[row].parent;
      return row >= 0;
    };
    const key = ({ from, to }: TaskLink) => JSON.stringify([plans[from].key, plans[to].key]);
    const circled: string[] = [];
    forEachCircularLink(plans, links, (link) => circled.push(key(link)));
    return {
      family: links.filter(({ from, to }) => isBelow(from, to) || isBelow(to, from)).map(key),
      circled,
    };
  };
  const before = read(tasks), family = new Set(before.family), circled = new Set(before.circled);
  return (next: readonly GanttChartTask[]) => {
    const after = read(next);
    return after.family.some((link) => !family.has(link)) ? ("parentLinked" as const)
      : after.circled.some((link) => !circled.has(link)) ? ("parentCycle" as const) : undefined;
  };
}

/**
 * A copy of a task with everything below it, right after the original. Links inside the copy
 * point to the copied tasks, links to tasks outside stay, and nothing waits for the copy.
 */
export function withCopy(tasks: readonly GanttChartTask[], plans: readonly TaskPlan[], at: number, name: string) {
  const root = plans[at], create = newIds(tasks);
  const branch = new Set(branchOf(plans, at).map((row) => plans[row].task));
  const own = tasks.filter((task) => branch.has(task)), ids = own.map(create), copied = new Map<string, string>();
  own.forEach(({ id }, index) => { if (!copied.has(id)) copied.set(id, ids[index]); });
  const moved = (id: string) => copied.get(id) ?? id;
  const copies = own.map((original, index): GanttChartTask => {
    const { readOnly: _, ...task } = original;
    const copy: GanttChartTask = { ...task, id: ids[index] };
    if (original === root.task) {
      copy.name = name;
      // A parent that is not in the list would find the copy later.
      if (root.parent < 0 && copy.parentId != null) copy.parentId = null;
    } else if (copy.parentId != null) copy.parentId = moved(copy.parentId);
    if (copy.dependsOn) copy.dependsOn = copy.dependsOn.map(moved);
    if (copy.dependencies) copy.dependencies = copy.dependencies.map((link) => ({ ...link, taskId: moved(link.taskId) }));
    return copy;
  });
  let place = tasks.indexOf(root.task) + 1;
  while (place < tasks.length && branch.has(tasks[place])) place += 1;
  return { task: copies[own.indexOf(root.task)], copies, tasks: [...tasks.slice(0, place), ...copies, ...tasks.slice(place)] };
}

/** The list without a task, the tasks below it and every link to them. */
export function withoutBranch(tasks: readonly GanttChartTask[], plans: readonly TaskPlan[], at: number) {
  const branch = new Set(branchOf(plans, at).map((row) => plans[row].task));
  const rest = tasks.filter((task) => !branch.has(task));
  // A repeated ID still belongs to the task that stays.
  const left = new Set(rest.map(({ id }) => id));
  const gone = new Set([...branch].map(({ id }) => id).filter((id) => !left.has(id)));
  let links = 0;
  const updated: GanttChartTask[] = [];
  const next = rest.map((task) => {
    const dependsOn = task.dependsOn?.filter((id) => !gone.has(id));
    const dependencies = task.dependencies?.filter(({ taskId }) => !gone.has(taskId));
    const before = (task.dependsOn?.length ?? 0) - (dependsOn?.length ?? 0);
    const typed = (task.dependencies?.length ?? 0) - (dependencies?.length ?? 0);
    // It waits for none of them, see removalLock. A list that `dependencies` replaced stays as it was.
    if (task.readOnly) return task;
    const orphan = task.parentId != null && gone.has(task.parentId);
    if (!before && !typed && !orphan) return task;
    // dependencies replace dependsOn, so only the ones the chart draws are counted.
    links += task.dependencies ? typed : before;
    const rewritten = {
      ...task,
      ...(before > 0 && { dependsOn }),
      ...(typed > 0 && { dependencies }),
      ...(orphan && { parentId: null }),
    };
    updated.push(rewritten);
    return rewritten;
  });
  return { ids: gone, removed: tasks.filter((task) => branch.has(task)), subtasks: branch.size - 1, links, updated, tasks: next };
}
