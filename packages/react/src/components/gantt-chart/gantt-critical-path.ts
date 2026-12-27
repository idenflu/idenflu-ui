import type { WorkCalendar } from "./gantt-calendar";
import { workCalendar } from "./gantt-calendar";
import { dependencyCircles, scheduleGraph } from "./gantt-graph";
import { isSummary, planTasks, taskLinks, type TaskLink, type TaskPlan } from "./gantt-model";
import type { GanttChartCalendar, GanttChartCriticalPath, GanttChartTask } from "./gantt-types";

/**
 * Rows on the critical path and rows left out of it. The dates given are the earliest ones.
 * Going back from the last end, each task gets the latest end that keeps its successors on
 * time, in working days. A task without days to spare is critical.
 */
export function criticalRows(
  plans: readonly TaskPlan[], links: readonly TaskLink[], calendar: WorkCalendar, circle: ArrayLike<number> = dependencyCircles(plans, links)
) {
  const skipped = new Set<number>(), critical = new Set<number>(), count = plans.length;
  plans.forEach(({ start, end }, at) => {
    if (start === null || end === null || circle[at] >= 0) skipped.add(at);
  });
  const settle = (drivers: boolean) => {
    const graph = scheduleGraph(plans, links, { keep: (at) => !skipped.has(at), drivers }), { size, first, following, target } = graph;
    const incoming = new Int32Array(size), order: number[] = [];
    for (let node = 0; node < size; node += 1)
      for (let edge = first[node]; edge >= 0; edge = following[edge]) incoming[target[edge]] += 1;
    incoming.forEach((waits, node) => { if (!waits) order.push(node); });
    for (let at = 0; at < order.length; at += 1)
      for (let edge = first[order[at]]; edge >= 0; edge = following[edge]) if (!--incoming[target[edge]]) order.push(target[edge]);
    return { ...graph, order };
  };
  let graph = settle(true);
  // A child that starts its parent may wait for work that waits for that start.
  if (graph.order.length < graph.size) graph = settle(false);
  const { order, size, first, following, target, sides } = graph;
  const isTask = (node: number) => node < count * 2 && node % 2 === 0 && !isSummary(plans[node >> 1]) && !skipped.has(node >> 1);

  // A milestone stands at the beginning of its day, or at the end when it waits for work of that day.
  const before = new Map<number, number[]>();
  for (const { from, to, type } of links)
    if (type[0] === "F" && plans[to].milestone && plans[from].end === plans[to].end && !skipped.has(from)) before.set(to, [...(before.get(to) ?? []), from]);
  const closesDay = new Set<number>();
  if (before.size) for (const node of order)
    if (isTask(node) && before.get(node >> 1)?.some((from) => !plans[from].milestone || closesDay.has(from))) closesDay.add(node >> 1);
  const begins = (at: number) => calendar.index(plans[at].start! + (closesDay.has(at) ? 1 : 0));
  const ends = (at: number) => (plans[at].milestone ? begins(at) : calendar.index(plans[at].end! + 1));

  let finish = -Infinity;
  plans.forEach((plan, at) => { if (!skipped.has(at) && !isSummary(plan)) finish = Math.max(finish, ends(at)); });
  const latestStart = new Float64Array(size).fill(finish), latestEnd = new Float64Array(size).fill(finish);
  for (const node of order.reverse()) {
    let start = finish, end = finish;
    for (let edge = first[node]; edge >= 0; edge = following[edge]) {
      const limit = (sides[edge] & 2 ? latestEnd : latestStart)[target[edge]];
      if (sides[edge] & 1) end = Math.min(end, limit);
      else start = Math.min(start, limit);
    }
    if (isTask(node)) {
      // The start and the end move together.
      const at = node >> 1, spare = Math.min(end - ends(at), start - begins(at));
      if (spare <= 0) critical.add(at);
      start = begins(at) + spare;
      end = ends(at) + spare;
    }
    latestStart[node] = start;
    latestEnd[node] = end;
  }
  return { critical, skipped };
}

/**
 * 핵심 경로를 계산합니다. 전달한 날짜를 가장 빠른 일정으로 보고, 마지막 종료일을 지키면서 늦출 수 있는
 * 영업일이 없는 작업을 찾습니다. 날짜는 바꾸지 않습니다. 상위 작업은 결과에 넣지 않고 하위 작업으로
 * 계산합니다.
 */
export function findGanttChartCriticalPath(
  tasks: readonly GanttChartTask[], { calendar }: { calendar?: GanttChartCalendar } = {}
): GanttChartCriticalPath {
  const plans = planTasks(tasks);
  const { critical, skipped } = criticalRows(plans, taskLinks(plans), workCalendar(calendar));
  const ids = (rows: Set<number>) => {
    const found = new Set([...rows].filter((at) => !isSummary(plans[at])).map((at) => plans[at].task));
    return tasks.filter((task) => found.has(task)).map(({ id }) => id);
  };
  return { taskIds: ids(critical), skippedTaskIds: ids(skipped) };
}
