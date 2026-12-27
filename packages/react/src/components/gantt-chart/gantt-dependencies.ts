import { entering, leaving, reached, scheduleGraph } from "./gantt-graph";
import { dependenciesOf, type TaskLink, type TaskPlan } from "./gantt-model";
import type { GanttChartDependency, GanttChartDependencyChange, GanttChartTask } from "./gantt-types";

/** Name of the message that tells why two tasks cannot be linked. */
export type LinkRefusal = "linkSelf" | "linkLocked" | "linkFamily" | "linkRepeated" | "linkCircle";

export const sameLink = (a: TaskLink, b: TaskLink) => a.from === b.from && a.to === b.to && a.type === b.type;

const isAbove = (plans: readonly TaskPlan[], above: number, at: number) => {
  for (let parent = plans[at].parent; parent >= 0; parent = plans[parent].parent) if (parent === above) return true;
  return false;
};

/**
 * Checks one new link after the other against the links that stay. All of them share the task
 * on the `fixed` side, so what waits for what is followed once and not for every candidate.
 */
export function linkGuard(plans: readonly TaskPlan[], links: readonly TaskLink[], fixed: "from" | "to") {
  let pairs: Set<number> | undefined, graph: ReturnType<typeof scheduleGraph> | undefined;
  const marks = new Map<number, Uint8Array>();
  const closes = (link: TaskLink) => {
    // Forward from the later task, or backward from the earlier one.
    const ends = [leaving(plans, link), entering(plans, link)];
    const [origin, other] = fixed === "from" ? ends : ends.reverse();
    if (!marks.has(origin)) {
      graph ??= scheduleGraph(plans, links, { reverse: fixed === "from" });
      marks.set(origin, reached(graph, origin));
    }
    return marks.get(origin)![other] === 1;
  };
  return (link: TaskLink): LinkRefusal | null => {
    const { from, to } = link;
    if (from === to) return "linkSelf";
    if (plans[to].task.readOnly) return "linkLocked";
    if (isAbove(plans, from, to) || isAbove(plans, to, from)) return "linkFamily";
    pairs ??= new Set(links.map((other) => other.from * plans.length + other.to));
    if (pairs.has(from * plans.length + to)) return "linkRepeated";
    return closes(link) ? "linkCircle" : null;
  };
}

/**
 * The list with other predecessors for the given rows, or null when a read-only task would
 * change. Predecessors that the chart does not know stay, because the app may have filtered them out.
 */
export function withLinks(
  tasks: readonly GanttChartTask[], plans: readonly TaskPlan[], next: ReadonlyMap<number, readonly TaskLink[]>
): GanttChartTask[] | null {
  const known = new Set(plans.map(({ task }) => task.id)), changed = new Map<GanttChartTask, GanttChartTask>();
  for (const [at, links] of next) {
    const { task } = plans[at];
    if (task.readOnly) return null;
    const { dependsOn: _, ...rest } = task;
    changed.set(task, {
      ...rest,
      dependencies: [
        ...links.map(({ from, type }) => ({ taskId: plans[from].task.id, type })),
        ...dependenciesOf(task).filter(({ taskId }) => !known.has(taskId)),
      ],
    });
  }
  return tasks.map((task) => changed.get(task) ?? task);
}

/** What differs between the links before and after a change, one entry for each predecessor. */
export function linkChanges(
  plans: readonly TaskPlan[], links: readonly TaskLink[], next: ReadonlyMap<number, readonly TaskLink[]>, changed: (task: GanttChartTask) => GanttChartTask
): GanttChartDependencyChange[] {
  const found: GanttChartDependencyChange[] = [];
  const read = ({ from, type }: TaskLink): GanttChartDependency => ({ taskId: plans[from].task.id, type });
  for (const [at, own] of next) {
    const task = changed(plans[at].task), before = links.filter(({ to }) => to === at);
    for (const link of before) {
      const now = own.find(({ from }) => from === link.from);
      if (!now) found.push({ type: "remove", task, previous: read(link), dependency: null });
      else if (now.type !== link.type) found.push({ type: "edit", task, previous: read(link), dependency: read(now) });
    }
    for (const link of own)
      if (!before.some(({ from }) => from === link.from)) found.push({ type: "add", task, previous: null, dependency: read(link) });
  }
  return found;
}

/** Rows that change when `removed` makes room for `added`. A link keeps its place in the list of its task. */
export function movedLink(links: readonly TaskLink[], removed: TaskLink | null, added: TaskLink | null) {
  const next = new Map<number, readonly TaskLink[]>();
  const rows = new Set([removed, added].flatMap((link) => (link ? [link.to] : [])));
  for (const at of rows) {
    const own = links.filter(({ to }) => to === at), here = added?.to === at ? [added] : [];
    const place = removed ? own.findIndex((link) => sameLink(link, removed)) : -1;
    next.set(at, place < 0 ? [...own, ...here] : [...own.slice(0, place), ...here, ...own.slice(place + 1)]);
  }
  return next;
}
