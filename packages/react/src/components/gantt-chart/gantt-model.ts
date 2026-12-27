import { dayDate, monthStart, parseDay, quarterStart, weekday } from "./gantt-dates";
import type { GanttChartDependency, GanttChartDependencyType, GanttChartScale, GanttChartTask } from "./gantt-types";

/** Three years. One mistyped year must not draw a million days. */
export const maxDays = 1096;
/** Narrowest day in px. A wider chart stretches its days to fill the space. */
export const dayWidths: Record<GanttChartScale, number> = { day: 36, week: 12, month: 4, quarter: 1.4, fit: 0 };
const minDays: Record<GanttChartScale, number> = { day: 14, week: 56, month: 180, quarter: 360, fit: 7 };

export type DateIssue = "unscheduled" | "invalidDate" | "reversedDates";

/** Dates and progress that a drag or the editor may change. */
export interface TaskValues {
  start: number | null;
  end: number | null;
  progress: number | null;
}
export interface TaskPlan extends TaskValues {
  task: GanttChartTask;
  /** Unique even when the data repeats an ID. */
  key: string;
  issue: DateIssue | null;
  /** 1 without a parent. */
  level: number;
  /** Position in the plans, or -1. */
  parent: number;
  children: number[];
  milestone: boolean;
  baseline: { start: number; end: number } | null;
}

const missing = (value: unknown) => value == null || value === "";
export const isSummary = (plan: TaskPlan) => plan.children.length > 0;
export const isDone = ({ task, progress }: TaskPlan) =>
  task.status ? task.status === "done" : progress === 100;

function readTask(task: GanttChartTask, key: string): TaskPlan {
  let start = parseDay(task.start), end = parseDay(task.end), issue: DateIssue | null = null;
  if ((start === null && !missing(task.start)) || (end === null && !missing(task.end))) issue = "invalidDate";
  else if (start === null && end === null) issue = "unscheduled";
  else if (start !== null && end !== null && end < start) issue = "reversedDates";
  if (issue) start = end = null;
  const milestone = task.milestone === true;
  if (milestone) start = end = end ?? start;
  const progress = typeof task.progress === "number" && Number.isFinite(task.progress)
    ? Math.round(Math.min(100, Math.max(0, task.progress))) : null;
  const from = parseDay(task.baselineStart) ?? (milestone ? parseDay(task.baselineEnd) : null);
  const to = parseDay(task.baselineEnd) ?? (milestone ? from : null);
  const baseline = from === null || to === null || to < from ? null : { start: milestone ? to : from, end: to };
  return { task, key, start, end, issue, progress, level: 1, parent: -1, children: [], milestone, baseline };
}

/** Rows by parent. An unknown parent, or the link that closes a circle, leaves a task on top. */
function parentsOf(tasks: readonly GanttChartTask[]) {
  const rows = new Map<string, number>();
  tasks.forEach(({ id }, index) => { if (!rows.has(id)) rows.set(id, index); });
  const parents = tasks.map(({ id, parentId }) =>
    parentId == null || parentId === id ? -1 : rows.get(parentId) ?? -1);
  const settled = new Uint8Array(tasks.length);
  tasks.forEach((_, index) => {
    const path = new Set<number>();
    let at = index;
    while (at >= 0 && !settled[at]) {
      path.add(at);
      if (path.has(parents[at])) parents[at] = -1;
      at = parents[at];
    }
    for (const row of path) settled[row] = 1;
  });
  return parents;
}

/** Tasks in the order of their rows, with the period and progress of a parent taken from its children. */
export function planTasks(tasks: readonly GanttChartTask[]): TaskPlan[] {
  const seen = new Map<string, number>();
  const read = tasks.map((task) => {
    const count = seen.get(task.id) ?? 0;
    seen.set(task.id, count + 1);
    return readTask(task, `${task.id}:${count}`);
  });
  if (!tasks.some(({ parentId }) => parentId != null)) return read;

  const parents = parentsOf(tasks);
  const children: number[][] = tasks.map(() => []);
  parents.forEach((parent, index) => { if (parent >= 0) children[parent].push(index); });
  const plans: TaskPlan[] = [];
  const open = parents.flatMap((parent, index) => (parent < 0 ? [{ index, parent: -1, level: 1 }] : [])).reverse();
  while (open.length) {
    const { index, parent, level } = open.pop()!;
    const plan = read[index], at = plans.length;
    plan.parent = parent;
    plan.level = level;
    if (parent >= 0) plans[parent].children.push(at);
    plans.push(plan);
    for (const child of [...children[index]].reverse()) open.push({ index: child, parent: at, level: level + 1 });
  }

  // Children come after their parent, so the way back has them ready.
  const sums = plans.map(() => ({ days: 0, done: 0, known: false }));
  for (let at = plans.length - 1; at >= 0; at -= 1) {
    const plan = plans[at], sum = sums[at];
    if (isSummary(plan)) {
      plan.milestone = false;
      const own = plan.children.map((child) => plans[child]);
      const days = own.flatMap(({ start, end }) => [start, end]).filter((day): day is number => day !== null);
      if (days.length) {
        plan.start = days.reduce((a, b) => Math.min(a, b));
        plan.end = days.reduce((a, b) => Math.max(a, b));
        plan.issue = null;
      }
      const baselines = own.flatMap(({ baseline }) => (baseline ? [baseline] : []));
      if (baselines.length) {
        plan.baseline = {
          start: baselines.reduce((day, { start }) => Math.min(day, start), Infinity),
          end: baselines.reduce((day, { end }) => Math.max(day, end), -Infinity),
        };
      }
      if (sum.known) plan.progress = Math.round(sum.done / sum.days);
    } else if (!plan.milestone || plan.progress !== null) {
      sum.days = plan.start !== null && plan.end !== null ? plan.end - plan.start + 1 : 1;
      sum.known = plan.progress !== null;
      sum.done = sum.days * (plan.progress ?? 0);
    }
    if (plan.parent >= 0) {
      const above = sums[plan.parent];
      above.days += sum.days;
      above.done += sum.done;
      above.known ||= sum.known;
    }
  }
  return plans;
}

/** Outline numbers such as 1, 1.1 and 1.2.1. They tell tasks of the same name apart. */
export function taskNumbers(plans: readonly TaskPlan[]): string[] {
  const numbers: string[] = [];
  const used = new Map<number, number>();
  for (const { parent } of plans) {
    const next = (used.get(parent) ?? 0) + 1;
    used.set(parent, next);
    numbers.push(parent < 0 ? `${next}` : `${numbers[parent]}.${next}`);
  }
  return numbers;
}

/** Positions of the rows outside collapsed parents. */
export function openRows(plans: readonly TaskPlan[], collapsed: ReadonlySet<string>): number[] {
  const hidden = new Uint8Array(plans.length);
  return plans.flatMap(({ parent }, at) => {
    if (parent >= 0 && (hidden[parent] || collapsed.has(plans[parent].task.id))) hidden[at] = 1;
    return hidden[at] ? [] : [at];
  });
}

/** First and last day on the axis, both included. */
export interface DayRange { start: number; end: number }

const snapStart = (scale: GanttChartScale, day: number) =>
  scale === "month" ? monthStart(day) : scale === "quarter" ? quarterStart(day) : day - weekday(day);
const snapEnd = (scale: GanttChartScale, day: number) =>
  scale === "month" ? monthStart(day, 1) - 1 : scale === "quarter" ? quarterStart(day, 1) - 1 : day + 6 - weekday(day);

/**
 * The given ends, or whole weeks, months or quarters around the tasks. A period over the limit
 * keeps the part around today when today is in it, and its beginning otherwise.
 */
export function chartRange(
  plans: readonly TaskPlan[], scale: GanttChartScale, today: number | null, from: number | null, to: number | null,
  { room = 0, baseline = true } = {}
): DayRange | null {
  if (from !== null && to !== null && to < from) from = to = null;
  let first = Infinity, last = -Infinity;
  for (const plan of plans) {
    for (const day of [plan.start, plan.end, ...(baseline && plan.baseline ? [plan.baseline.start, plan.baseline.end] : [])]) {
      if (day === null) continue;
      first = Math.min(first, day);
      last = Math.max(last, day);
    }
  }
  if (first === Infinity) {
    const anchor = from ?? to ?? today;
    if (anchor === null) return null;
    first = last = anchor;
  }
  let start = from ?? Math.min(first - room, to ?? first);
  if (from === null) start = snapStart(scale, start);
  let end = to ?? Math.max(last + room, start);
  if (to === null) end = snapEnd(scale, Math.max(end, start + minDays[scale] - 1));
  if (end - start >= maxDays) {
    if (from === null && today !== null && today > start && today <= end) {
      start = Math.min(Math.max(start, today - Math.floor(maxDays / 2)), end - maxDays + 1);
      start = snapStart(scale, start);
    }
    end = Math.min(end, start + maxDays - 1);
  }
  return { start, end };
}

/** Consecutive days that share one label on the axis. */
export interface AxisPart { start: number; days: number }

function split({ start, end }: DayRange, opens: (day: number) => boolean): AxisPart[] {
  const parts: AxisPart[] = [];
  for (let day = start; day <= end; day += 1) {
    if (day === start || opens(day)) parts.push({ start: day, days: 1 });
    else parts[parts.length - 1].days += 1;
  }
  return parts;
}

export type TickUnit = "day" | "week" | "month" | "quarter";
const opens: Record<TickUnit | "year", (day: number) => boolean> = {
  day: () => true,
  week: (day) => weekday(day) === 0,
  month: (day) => dayDate(day).getUTCDate() === 1,
  quarter: (day) => dayDate(day).getUTCDate() === 1 && dayDate(day).getUTCMonth() % 3 === 0,
  year: (day) => dayDate(day).getUTCDate() === 1 && dayDate(day).getUTCMonth() === 0,
};
export const axisParts = (range: DayRange, unit: TickUnit | "year") => split(range, opens[unit]);

/** The finest marks whose labels fit. `day` is the width of one day in px. */
export function tickUnit(scale: GanttChartScale, day: number): TickUnit {
  if (scale !== "fit") return scale;
  return day >= 22 ? "day" : day >= 7.5 ? "week" : day >= 1.1 ? "month" : "quarter";
}

/** Runs of days without work, merged into as few blocks as possible. */
export function freeParts({ start, end }: DayRange, isWorking: (day: number) => boolean): AxisPart[] {
  const parts: AxisPart[] = [];
  for (let day = start; day <= end; day += 1) {
    if (isWorking(day)) continue;
    const last = parts[parts.length - 1];
    if (last && last.start + last.days === day) last.days += 1;
    else parts.push({ start: day, days: 1 });
  }
  return parts;
}

/** The drawn part of a task. A missing date keeps one day on the known side. */
export interface TaskBar {
  start: number;
  days: number;
  cutStart: boolean;
  cutEnd: boolean;
}
export function taskBar({ start, end }: Pick<TaskValues, "start" | "end">, range: DayRange): TaskBar | "before" | "after" | null {
  const from = start ?? end, to = end ?? start;
  if (from === null || to === null) return null;
  if (to < range.start) return "before";
  if (from > range.end) return "after";
  const first = Math.max(from, range.start), last = Math.min(to, range.end);
  return { start: first, days: last - first + 1, cutStart: from < range.start, cutEnd: to > range.end };
}

export interface TaskLink {
  from: number;
  to: number;
  type: GanttChartDependencyType;
}

const isLinkType = (type: unknown): type is GanttChartDependencyType =>
  type === "FS" || type === "SS" || type === "FF" || type === "SF";

/** The predecessors as the task names them. IDs in `dependsOn` and unknown types are finish-to-start. */
export function dependenciesOf({ dependencies, dependsOn }: GanttChartTask): GanttChartDependency[] {
  return dependencies
    ? dependencies.map(({ taskId, type }) => ({ taskId, type: isLinkType(type) ? type : "FS" }))
    : (dependsOn ?? []).map((taskId) => ({ taskId, type: "FS" }));
}

/** Links by row. Unknown IDs, repeated predecessors and a task that names itself are left out. */
export function taskLinks(plans: readonly TaskPlan[]): TaskLink[] {
  const rows = new Map<string, number>(), links: TaskLink[] = [];
  plans.forEach(({ task }, index) => { if (!rows.has(task.id)) rows.set(task.id, index); });
  plans.forEach(({ task }, to) => {
    const seen = new Set<number>();
    for (const { taskId, type } of dependenciesOf(task)) {
      const from = rows.get(taskId);
      if (from === undefined || taskId === task.id || seen.has(from)) continue;
      seen.add(from);
      links.push({ from, to, type });
    }
  });
  return links;
}
