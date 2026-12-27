import type { GanttChartScale, GanttChartTask } from "./GanttChart";

/** Days are counted from 1970-01-01, so time zones and daylight saving never move a bar. */
const DAY = 86_400_000;
/** Three years. One mistyped year must not draw a million days. */
export const maxDays = 1096;
/** Narrowest day in px. A wider chart stretches its days to fill the space. */
export const dayWidths: Record<GanttChartScale, number> = { day: 36, week: 12 };
const minDays: Record<GanttChartScale, number> = { day: 14, week: 56 };

/** Day number of a real `YYYY-MM-DD` date, or null. */
export function parseDay(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(`${value}T00:00:00Z`);
  // Some engines roll February 30 over to March.
  return Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value ? null : time / DAY;
}
export const dayDate = (day: number) => new Date(day * DAY);
export function localDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
}
/** 0 is Monday. 1970-01-01 was a Thursday. */
export const weekday = (day: number) => (((day + 3) % 7) + 7) % 7;

export type TaskIssue = "unscheduled" | "invalidDate" | "reversedDates";
export interface TaskPlan {
  task: GanttChartTask;
  /** Unique even when the data repeats an ID. */
  key: string;
  start: number | null;
  end: number | null;
  issue: TaskIssue | null;
  progress: number | null;
}

const missing = (value: unknown) => value == null || value === "";

export function planTasks(tasks: readonly GanttChartTask[]): TaskPlan[] {
  const seen = new Map<string, number>();
  return tasks.map((task) => {
    const count = seen.get(task.id) ?? 0;
    seen.set(task.id, count + 1);
    let start = parseDay(task.start), end = parseDay(task.end), issue: TaskIssue | null = null;
    if ((start === null && !missing(task.start)) || (end === null && !missing(task.end))) issue = "invalidDate";
    else if (start === null && end === null) issue = "unscheduled";
    else if (start !== null && end !== null && end < start) issue = "reversedDates";
    if (issue) start = end = null;
    const progress = typeof task.progress === "number" && Number.isFinite(task.progress)
      ? Math.round(Math.min(100, Math.max(0, task.progress))) : null;
    return { task, key: `${task.id}:${count}`, start, end, issue, progress };
  });
}

/** First and last day on the axis, both included. */
export interface DayRange { start: number; end: number }

/**
 * The given ends, or whole weeks around the tasks. A period over the limit keeps the part
 * around today when today is in it, and its beginning otherwise.
 */
export function chartRange(plans: readonly TaskPlan[], scale: GanttChartScale, today: number | null, from: number | null, to: number | null): DayRange | null {
  if (from !== null && to !== null && to < from) from = to = null;
  let first = Infinity, last = -Infinity;
  for (const { start, end } of plans) {
    for (const day of [start, end]) {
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
  let start = from ?? Math.min(first, to ?? first);
  start -= from === null ? weekday(start) : 0;
  let end = to ?? Math.max(last, start);
  if (to === null) {
    end = Math.max(end, start + minDays[scale] - 1);
    end += 6 - weekday(end);
  }
  if (end - start >= maxDays) {
    if (from === null && today !== null && today > start && today <= end) {
      start = Math.min(Math.max(start, today - Math.floor(maxDays / 2)), end - maxDays + 1);
      start -= weekday(start);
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
export const monthParts = (range: DayRange) => split(range, (day) => dayDate(day).getUTCDate() === 1);
export const weekParts = (range: DayRange) => split(range, (day) => weekday(day) === 0);
export const dayParts = (range: DayRange) => split(range, () => true);

/** The drawn part of a task. A missing date keeps one day on the known side. */
export interface TaskBar {
  start: number;
  days: number;
  cutStart: boolean;
  cutEnd: boolean;
}
export function taskBar({ start, end }: TaskPlan, range: DayRange): TaskBar | "before" | "after" | null {
  const from = start ?? end, to = end ?? start;
  if (from === null || to === null) return null;
  if (to < range.start) return "before";
  if (from > range.end) return "after";
  const first = Math.max(from, range.start), last = Math.min(to, range.end);
  return { start: first, days: last - first + 1, cutStart: from < range.start, cutEnd: to > range.end };
}

export interface TaskLink { from: number; to: number }

/** Finish-to-start pairs by row. Unknown IDs, repeats and a task that names itself are left out. */
export function taskLinks(plans: readonly TaskPlan[]): TaskLink[] {
  const rows = new Map<string, number>();
  plans.forEach(({ task }, index) => { if (!rows.has(task.id)) rows.set(task.id, index); });
  return plans.flatMap(({ task }, to) =>
    [...new Set(task.dependsOn ?? [])].flatMap((id) => {
      const from = rows.get(id);
      return from === undefined || id === task.id ? [] : [{ from, to }];
    })
  );
}

/** Half of the bar height in gantt-chart.css. */
const half = 10;
const turn = 10;

/**
 * From the end of one bar to the start of another. It drops onto the later bar when that
 * starts afterwards, and goes back between the rows when the two overlap.
 */
export function linkPath(from: { x: number; y: number; bottom: number; top: number }, to: { x: number; y: number; width: number }) {
  const down = to.y > from.y;
  if (to.x >= from.x - 1) {
    const x = to.x + Math.min(turn, to.width / 2), y = to.y + (down ? -half : half), tip = down ? -5 : 5;
    return { line: `M${from.x} ${from.y}H${x}V${y + tip}`, arrow: `M${x - 4} ${y + tip}H${x + 4}L${x} ${y}Z` };
  }
  const gap = down ? from.bottom : from.top;
  return {
    line: `M${from.x} ${from.y}H${from.x + turn}V${gap}H${to.x - turn}V${to.y}H${to.x - 5}`,
    arrow: `M${to.x - 5} ${to.y - 4}V${to.y + 4}L${to.x} ${to.y}Z`,
  };
}
