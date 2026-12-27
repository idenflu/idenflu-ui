import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import type { WorkCalendar } from "./gantt-calendar";
import { dayDate, type DateFormats } from "./gantt-dates";
import type { PlanIssue } from "./gantt-issues";
import type { TaskPlan, TaskValues } from "./gantt-model";
import type { GanttChartTaskStatus } from "./gantt-types";

/** Names of other tasks that one issue lists. */
const issueNames = 3;
const yearOf = (day: number) => dayDate(day).getUTCFullYear();

/** Whether every date on screen shares one year, so the rows can leave it out. */
export function sameYear(days: Iterable<number | null>) {
  let year: number | null = null;
  for (const day of days) {
    if (day === null) continue;
    if (year !== null && yearOf(day) !== year) return false;
    year = yearOf(day);
  }
  return year !== null;
}

/** Sentences about one task, shared by its row, its tooltip and the live region. */
export function taskText(text: GanttChartMessages, formats: DateFormats, calendar: WorkCalendar, shortDates: boolean) {
  // A date stays on one line in the narrow name column.
  const date = (day: number) => (shortDates ? formats.short : formats.full)(day).replace(/ /g, "\u00a0");
  // The mark between two dates stays with the first one.
  const period = ({ start, end }: Pick<TaskValues, "start" | "end">) =>
    start !== null && end !== null
      ? start === end ? date(start) : text.period(date(start), date(end)).replace(`${date(start)} `, `${date(start)}\u00a0`)
      : start !== null ? text.startOnly(date(start))
        : end !== null ? text.endOnly(date(end)) : null;
  const statuses: Record<GanttChartTaskStatus, string> = {
    normal: text.statusNormal, delayed: text.statusDelayed, done: text.statusDone, onHold: text.statusOnHold,
  };
  const shift = ({ baseline, end }: TaskPlan) => (baseline && end !== null ? text.baselineShift(end - baseline.end) : null);
  const workdays = ({ start, end }: Pick<TaskValues, "start" | "end">) =>
    start === null || end === null ? null : text.workdays(calendar.count(start, end));
  const holidays = ({ start, end }: Pick<TaskValues, "start" | "end">) => {
    if (start === null || end === null) return null;
    const found = calendar.holidays.filter(({ day }) => day >= start && day <= end);
    return found.length ? text.holidays(found.map(({ day, name }) => [date(day), name].filter(Boolean).join(" ")).join(", ")) : null;
  };
  const issue = ({ type, related, days = 0 }: PlanIssue, plans: readonly TaskPlan[]) => {
    const listed = related.slice(0, issueNames).map((at) => plans[at].task.name).join(", ");
    const names = related.length > issueNames ? text.andMore(listed, related.length - issueNames) : listed;
    return type === "dateConflict" ? text.dateConflict(names, days) : text[type](names);
  };
  return {
    text,
    date,
    period,
    shift,
    workdays,
    holidays,
    issue,
    status: ({ task }: TaskPlan) => (task.status ? statuses[task.status] ?? null : null),
    /** Period and progress in one line, as under the name. */
    summary: (values: TaskValues) =>
      [period(values), values.progress !== null && text.progress(values.progress)].filter(Boolean).join(", "),
  };
}
export type TaskText = ReturnType<typeof taskText>;
