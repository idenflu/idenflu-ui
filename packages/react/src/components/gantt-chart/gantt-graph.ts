import type { TaskLink, TaskPlan } from "./gantt-model";

/**
 * What waits for what. A task without children has one node (2i), because its end moves with its
 * start. A parent has one for its start (2i) and one for its end (2i + 1), so links from and to
 * parents cover the children without one edge for every pair. With `drivers`, a parent also has
 * a node (2n + i) for the moment its first child starts.
 */
export interface ScheduleGraph {
  size: number;
  /** First edge of a node, and the next one of the same node, or -1. */
  first: Int32Array;
  following: Int32Array;
  target: Int32Array;
  /** Whether the edge leaves the end (1) and whether it reaches the end (2) of its task. */
  sides: Uint8Array;
}

const isEnd = (side: string) => side === "F";
const node = (plans: readonly TaskPlan[], at: number, end: boolean) =>
  at * 2 + Number(end && plans[at].children.length > 0);
export const leaving = (plans: readonly TaskPlan[], { from, type }: TaskLink) => node(plans, from, isEnd(type[0]));
export const entering = (plans: readonly TaskPlan[], { to, type }: TaskLink) => node(plans, to, isEnd(type[1]));

export function scheduleGraph(
  plans: readonly TaskPlan[], links: readonly TaskLink[],
  { keep = () => true, reverse = false, drivers = false }: { keep?: (at: number) => boolean; reverse?: boolean; drivers?: boolean } = {}
): ScheduleGraph {
  const count = plans.length, size = count * (drivers ? 3 : 2), room = count * 3 + links.length;
  const first = new Int32Array(size).fill(-1), following = new Int32Array(room);
  const target = new Int32Array(room), sides = new Uint8Array(room);
  let edges = 0;
  const add = (from: number, to: number, side: number) => {
    const source = reverse ? to : from;
    target[edges] = reverse ? from : to;
    sides[edges] = side;
    following[edges] = first[source];
    first[source] = edges++;
  };
  plans.forEach(({ parent, start, children }, at) => {
    if (parent < 0 || !keep(at) || !keep(parent)) return;
    add(parent * 2, at * 2, 0);
    add(node(plans, at, true), parent * 2 + 1, 3);
    // Work that waits for the start of a parent waits for the children that start first.
    if (drivers && start === plans[parent].start) add(children.length ? count * 2 + at : at * 2, count * 2 + parent, 0);
  });
  for (const link of links) {
    const { from, to, type } = link;
    if (!keep(from) || !keep(to)) continue;
    const early = drivers && !isEnd(type[0]) && plans[from].children.length > 0;
    add(early ? count * 2 + from : leaving(plans, link), entering(plans, link), Number(isEnd(type[0])) + 2 * Number(isEnd(type[1])));
  }
  return { size, first, following, target, sides };
}

/** Marks the node and all that can be reached from it. */
export function reached({ size, first, following, target }: ScheduleGraph, from: number) {
  const marks = new Uint8Array(size), open = [from];
  marks[from] = 1;
  while (open.length) {
    for (let edge = first[open.pop()!]; edge >= 0; edge = following[edge]) {
      if (marks[target[edge]]) continue;
      marks[target[edge]] = 1;
      open.push(target[edge]);
    }
  }
  return marks;
}

/** Number of the group of nodes that all wait for each other, or -1 (Tarjan, without recursion for long chains). */
function circles({ size, first, following, target }: ScheduleGraph) {
  const found = new Int32Array(size).fill(-1), order = new Int32Array(size).fill(-1), low = new Int32Array(size);
  const waiting = new Uint8Array(size), edges = Int32Array.from(first), stack: number[] = [], path: number[] = [];
  let count = 0, groups = 0;
  const enter = (at: number) => {
    order[at] = low[at] = count++;
    waiting[at] = 1;
    stack.push(at);
    path.push(at);
  };
  for (let root = 0; root < size; root += 1) {
    if (order[root] >= 0 || first[root] < 0) continue;
    enter(root);
    while (path.length) {
      const at = path[path.length - 1], edge = edges[at];
      if (edge >= 0) {
        edges[at] = following[edge];
        const to = target[edge];
        if (order[to] < 0) enter(to);
        else if (waiting[to]) low[at] = Math.min(low[at], order[to]);
        continue;
      }
      path.pop();
      if (path.length) low[path[path.length - 1]] = Math.min(low[path[path.length - 1]], low[at]);
      if (low[at] !== order[at]) continue;
      const alone = stack[stack.length - 1] === at;
      let last: number;
      do {
        last = stack.pop()!;
        waiting[last] = 0;
        if (!alone) found[last] = groups;
      } while (last !== at);
      if (!alone) groups += 1;
    }
  }
  return found;
}

/** A parent's start and finish can belong to different circles. Check the endpoints of each link. */
export function forEachCircularLink(
  plans: readonly TaskPlan[], links: readonly TaskLink[], visit: (link: TaskLink, number: number) => void,
) {
  if (!links.length) return;
  const nodes = circles(scheduleGraph(plans, links));
  for (const link of links) {
    const number = nodes[leaving(plans, link)];
    if (number >= 0 && number === nodes[entering(plans, link)]) visit(link, number);
  }
}

/** One circle number per row for highlighting affected tasks, or -1 for unaffected rows. */
export function dependencyCircles(plans: readonly TaskPlan[], links: readonly TaskLink[]) {
  const found = new Int32Array(plans.length).fill(-1);
  forEachCircularLink(plans, links, ({ from, to }, number) => {
    found[from] = found[to] = number;
  });
  return found;
}
