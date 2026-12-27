import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import type { WorkCalendar } from "./gantt-calendar";
import { dayDate, dayText, type DateFormats } from "./gantt-dates";
import type { BarPart } from "./gantt-changes";
import type { PlanIssue } from "./gantt-issues";
import type { TaskPlan, TaskValues } from "./gantt-model";
import type { GanttChartDependencyType, GanttChartTaskStatus } from "./gantt-types";

/** Names of other tasks that one issue lists. */
const issueNames = 3;
const yearOf = (day: number) => dayDate(day).getUTCFullYear();

/** Whether every date on screen shares one year, so the rows can leave it out. */
export function sameYear(plans: readonly TaskPlan[], given: readonly (number | null)[], showBaseline: boolean) {
  let first = Infinity, last = -Infinity;
  const add = (day: number | null) => {
    if (day === null) return;
    if (day < first) first = day;
    if (day > last) last = day;
  };
  given.forEach(add);
  for (const { start, end, baseline } of plans) {
    add(start);
    add(end);
    if (!showBaseline || !baseline) continue;
    add(baseline.start);
    add(baseline.end);
  }
  return first <= last && yearOf(first) === yearOf(last);
}

/** Sentences about one task, shared by its row, its tooltip and the live region. */
export function taskText(text: Required<GanttChartMessages>, formats: DateFormats, calendar: WorkCalendar, shortDates: boolean) {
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
  /** FS is what a plain list of names means, so only the other links say their kind. */
  const linked = (name: string, type: GanttChartDependencyType) => (type === "FS" ? name : text.linkedName(name, type));
  const list = (names: readonly string[]) =>
    names.length > issueNames ? text.andMore(names.slice(0, issueNames).join(", "), names.length - issueNames) : names.join(", ");
  /** One sentence for each kind of link, because they ask for different dates. */
  const issue = ({ type, related, links = [] }: PlanIssue, plans: readonly TaskPlan[]): string[] => {
    const say = (wanted: (type: GanttChartDependencyType) => boolean, sentence: (names: string, days: number) => string) => {
      const found = links.filter((link) => wanted(link.type));
      return found.length
        ? [sentence(list(found.map((link) => linked(plans[link.from].task.name, link.type))), found.reduce((days, link) => Math.max(days, link.days), 0))] : [];
    };
    if (type === "dateConflict") return [...say((kind) => kind === "FS", text.dateConflict), ...say((kind) => kind !== "FS", text.linkConflict)];
    if (type === "predecessorIncomplete")
      return [...say((kind) => kind[0] === "F", text.predecessorIncomplete), ...say((kind) => kind[0] === "S", text.predecessorNotStarted)];
    return related.length ? [text[type](list(related.map((at) => plans[at].task.name)))] : [];
  };
  /** The dates that a drag changes, as they were and as they are now. Within one month brief dates are only days. */
  const change = (from: TaskValues, to: TaskValues, part: BarPart, brief = false) => {
    if (part === "progress") return null;
    const whole = part === "move" && from.start !== null && from.end !== null;
    const side = part === "move" ? (from.start !== null ? "start" : "end") : part;
    const daysOf = (values: TaskValues) =>
      (whole ? [values.start, values.end] : [values[side]]).filter((day): day is number => day !== null);
    const before = daysOf(from), after = daysOf(to), all = [...before, ...after];
    const shared = (unit: number) => new Set(all.map((day) => dayText(day).slice(0, unit))).size === 1;
    // The rows may leave out the year, but a drag can cross it.
    const daysOnly = brief && shared(7);
    const write = daysOnly ? formats.dayOnly : shared(4) ? date : formats.full;
    const say = (days: readonly number[]) => {
      const [first, last = first] = days.map((day) => write(day).replace(/ /g, "\u00a0"));
      return first === last ? first : text.period(first, last);
    };
    const days = before.length ? after[0] - before[0] : null;
    return {
      label: whole || (daysOnly && before.length > 0) ? null : side === "start" ? text.startDate : text.endDate,
      before: days === 0 ? null : before.length ? say(before) : text.noDate,
      after: say(after),
      shift: days ? text.dayShift(days) : null,
    };
  };
  return {
    text,
    date,
    period,
    change,
    shift,
    workdays,
    holidays,
    linked,
    issue,
    status: ({ task }: TaskPlan) => (task.status ? statuses[task.status] ?? null : null),
    /** Period and progress in one line, as under the name. */
    summary: (values: TaskValues) =>
      [period(values), values.progress !== null && text.progress(values.progress)].filter(Boolean).join(", "),
  };
}
export type TaskText = ReturnType<typeof taskText>;
export type DateChange = NonNullable<ReturnType<TaskText["change"]>>;
