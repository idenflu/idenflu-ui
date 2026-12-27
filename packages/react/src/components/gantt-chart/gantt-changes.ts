import { dayText } from "./gantt-dates";
import type { TaskPlan, TaskValues } from "./gantt-model";
import type { GanttChartTask, GanttChartTaskChange, GanttChartTaskChangeType } from "./gantt-types";

/** Handles of a bar. The whole bar moves the period. */
export type BarPart = "move" | "start" | "end" | "progress";

export const valuesOf = ({ start, end, progress }: TaskValues): TaskValues => ({ start, end, progress });
export const sameValues = (a: TaskValues, b: TaskValues) =>
  a.start === b.start && a.end === b.end && a.progress === b.progress;

const progressStep = 5;

/** The values after the pointer travelled `days` along the axis. A missing date stays open until its side is pulled. */
export function pulledValues(plan: TaskValues, part: BarPart, days: number): TaskValues {
  const { start, end, progress } = plan;
  if (part === "progress") {
    if (start === null || end === null || progress === null) return valuesOf(plan);
    const next = progress + (days / (end - start + 1)) * 100;
    return { start, end, progress: Math.min(100, Math.max(0, Math.round(next / progressStep) * progressStep)) };
  }
  const by = Math.round(days);
  if (!by) return valuesOf(plan);
  if (part === "move") return { start: start === null ? null : start + by, end: end === null ? null : end + by, progress };
  if (part === "start") {
    const from = (start ?? end!) + by;
    return { start: end === null ? from : Math.min(from, end), end, progress };
  }
  const to = (end ?? start!) + by;
  return { start, end: start === null ? to : Math.max(to, start), progress };
}

/** The change the app receives. Fields that keep their value also keep how the app wrote them. */
export function taskChange(plan: TaskPlan, next: TaskValues, type: GanttChartTaskChangeType): GanttChartTaskChange {
  const previous = plan.task, task: GanttChartTask = { ...previous };
  const write = (day: number | null) => (day === null ? null : dayText(day));
  if (plan.milestone) {
    if (next.end !== plan.end) {
      if (previous.start || !previous.end) task.start = write(next.end);
      if (previous.end || !previous.start) task.end = write(next.end);
    }
  } else {
    if (next.start !== plan.start) task.start = write(next.start);
    if (next.end !== plan.end) task.end = write(next.end);
  }
  if (next.progress !== plan.progress) task.progress = next.progress;
  return { type, previous, task };
}
