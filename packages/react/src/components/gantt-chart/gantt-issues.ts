import type { WorkCalendar } from "./gantt-calendar";
import { workCalendar } from "./gantt-calendar";
import { parseDay } from "./gantt-dates";
import { dependencyCircles } from "./gantt-graph";
import { isDone, isSummary, planTasks, taskLinks, type TaskLink, type TaskPlan } from "./gantt-model";
import type { GanttChartDependencyType, GanttChartIssue, GanttChartIssueOptions, GanttChartIssueType, GanttChartTask } from "./gantt-types";

export interface PlanIssue {
  type: GanttChartIssueType;
  row: number;
  related: number[];
  days?: number;
  /** How each of the related tasks is linked, and how many days this one is too early for it. */
  links?: { from: number; type: GanttChartDependencyType; days: number }[];
}

export const issueTypes: readonly GanttChartIssueType[] = [
  "dependencyCycle", "dateConflict", "predecessorIncomplete", "assigneeOverlap",
];

/**
 * How many days too early the next task starts, or ends with FF and SF. 0 without a conflict.
 * The end date is a working day, so the next task starts the day after and may end the day
 * before a start. A milestone takes no time and may share the day.
 */
export function daysTooEarly(before: TaskPlan, after: TaskPlan, type: GanttChartDependencyType = "FS") {
  const from = type[0] === "F" ? before.end : before.start, to = type[1] === "F" ? after.end : after.start;
  if (from === null || to === null) return 0;
  const room = type === "FS" ? Number(!before.milestone && !after.milestone) : type === "SF" ? -Number(!after.milestone) : 0;
  return Math.max(0, from + room - to);
}

/** Known to be unfinished. A task that says nothing about it is not reported. */
const isUnfinished = (plan: TaskPlan) => !isDone(plan) && (plan.progress !== null || !!plan.task.status);
/** Known to have no progress yet. */
const isUnstarted = (plan: TaskPlan) => !isDone(plan) && plan.progress === 0;

export function findIssues(
  plans: readonly TaskPlan[], links: readonly TaskLink[], calendar: WorkCalendar, today: number | null,
  types: readonly GanttChartIssueType[] = issueTypes, circle: ArrayLike<number> = dependencyCircles(plans, links)
): PlanIssue[] {
  const issues: PlanIssue[] = [];
  const wanted = new Set(types);
  if (wanted.has("dependencyCycle")) {
    const waits = new Map<number, number[]>();
    plans.forEach((_, row) => { if (circle[row] >= 0) waits.set(row, []); });
    for (const { from, to } of links) if (circle[from] >= 0 && circle[from] === circle[to]) waits.get(to)!.push(from);
    // Naming the whole circle on each of its tasks would grow with the square of its size.
    for (const [row, related] of waits) issues.push({ type: "dependencyCycle", row, related });
  }

  const early = new Map<number, PlanIssue>(), unfinished = new Map<number, PlanIssue>();
  const add = (map: Map<number, PlanIssue>, type: GanttChartIssueType, { from, to, type: kind }: TaskLink, days = 0) => {
    const issue = map.get(to) ?? { type, row: to, related: [], links: [] };
    issue.related.push(from);
    issue.links!.push({ from, type: kind, days });
    if (days) issue.days = Math.max(issue.days ?? 0, days);
    map.set(to, issue);
  };
  for (const link of links) {
    const before = plans[link.from], after = plans[link.to];
    if (circle[link.from] >= 0 && circle[link.from] === circle[link.to]) continue;
    const days = daysTooEarly(before, after, link.type), done = isDone(after);
    // The dates of finished work can no longer be planned.
    if (days && !done) add(early, "dateConflict", link, days);
    // FF and SF hold back only the end. A start on the same day is not late yet.
    const begun = done || (link.type[1] === "S" && (after.progress ?? 0) > 0);
    const at = link.type[1] === "S" ? after.start : after.end;
    const latest = link.type === "FS" ? today : today === null ? null : today - (link.type === "SF" ? 2 : 1);
    const due = latest !== null && at !== null && at <= latest && after.task.status !== "onHold";
    const open = link.type[0] === "F" ? isUnfinished(before) : isUnstarted(before);
    if (open && (begun || (due && !days))) add(unfinished, "predecessorIncomplete", link);
  }
  if (wanted.has("dateConflict")) issues.push(...early.values());
  if (wanted.has("predecessorIncomplete")) issues.push(...unfinished.values());

  if (wanted.has("assigneeOverlap")) {
    const people = new Map<string, number[]>();
    plans.forEach((plan, row) => {
      const name = plan.task.assignee?.trim();
      // Parents only sum up their children, and finished or paused work takes nobody's time.
      if (!name || isSummary(plan) || plan.milestone || plan.start === null || plan.end === null ||
        isDone(plan) || plan.task.status === "onHold") return;
      if (!people.has(name)) people.set(name, []);
      people.get(name)!.push(row);
    });
    for (const rows of people.values()) {
      rows.sort((a, b) => plans[a].start! - plans[b].start! || a - b);
      let active: number[] = [];
      for (const row of rows) {
        const { start, end } = plans[row];
        active = active.filter((other) => plans[other].end! >= start!);
        const related = active.filter((other) => calendar.count(start!, Math.min(end!, plans[other].end!)) > 0);
        if (related.length) issues.push({ type: "assigneeOverlap", row, related });
        active.push(row);
      }
    }
  }
  return issues.sort((a, b) => a.row - b.row || issueTypes.indexOf(a.type) - issueTypes.indexOf(b.type));
}

/**
 * 일정에서 확인할 문제를 찾습니다. GanttChart의 showIssues와 같은 기준을 사용하므로 저장하기 전에 확인하거나
 * 목록을 따로 표시할 때 사용합니다. 기간이 겹치기만 하는 작업은 문제로 보지 않습니다.
 */
export function findGanttChartIssues(
  tasks: readonly GanttChartTask[], { today, types, calendar }: GanttChartIssueOptions = {}
): GanttChartIssue[] {
  const plans = planTasks(tasks);
  return findIssues(plans, taskLinks(plans), workCalendar(calendar), parseDay(today), types)
    .map(({ type, row, related, days }) => ({
      type,
      taskId: plans[row].task.id,
      relatedTaskIds: related.map((other) => plans[other].task.id),
      ...(days && { days }),
    }));
}
