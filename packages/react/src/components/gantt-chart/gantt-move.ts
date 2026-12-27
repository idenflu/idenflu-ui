import { parentGuard } from "./gantt-tasks";
import type { TaskLink, TaskPlan } from "./gantt-model";
import type { GanttChartTask } from "./gantt-types";

/** Where a task goes: its parent, or -1, and its place among the other children of that parent. */
export interface MoveTarget { parent: number; index: number }
/** A target between two rows. */
export interface MovePlace extends MoveTarget {
  level: number;
  /** Row that the line stands above. The number of rows stands for the end. */
  line: number;
}
export type MoveCommand = "up" | "down" | "indent" | "outdent";
export type MoveRefusal = "taskLocked" | "parentLocked" | "parentLinked" | "parentCycle";

export type TaskMover = ReturnType<typeof taskMover>;

/** What can become of one task and everything below it. Made once for every drag, so it may look at the whole list. */
export function taskMover({ tasks, plans, links, rows, closed, at }: {
  tasks: readonly GanttChartTask[];
  plans: readonly TaskPlan[];
  links: readonly TaskLink[];
  /** Plans on screen. */
  rows: readonly number[];
  closed: ReadonlySet<string>;
  at: number;
}) {
  const own = plans[at];
  // Every task below another follows it in the plans.
  let after = at + 1;
  while (after < plans.length && plans[after].level > own.level) after += 1;
  const inBranch = (plan: number) => plan >= at && plan < after;
  const roots = plans.flatMap(({ parent }, plan) => (parent < 0 ? [plan] : []));
  const childrenOf = (parent: number) => (parent < 0 ? roots : plans[parent].children);
  const siblingsIn = (parent: number) => childrenOf(parent).filter((plan) => plan !== at);
  const levelOf = (plan: number) => (plan < 0 ? 0 : plans[plan].level);

  const left = rows.filter((plan) => !inBranch(plan)), first = rows.indexOf(at), size = rows.length - left.length;
  const home: MoveTarget = { parent: own.parent, index: childrenOf(own.parent).indexOf(at) };
  const idOf = (plan: number) => (plan < 0 ? null : plans[plan].task.id);
  const isHome = ({ parent, index }: MoveTarget) => parent === home.parent && index === home.index;
  // Only the first task of a repeated ID can have children.
  const canHold = (plan: number) => plans[plan].key.endsWith(":0");

  const refusals = new Map<number, MoveRefusal | undefined>();
  let guard: ReturnType<typeof parentGuard> | undefined;
  /**
   * Links inside the branch move along, so without one that leaves it no new parent closes a circle.
   * A parent that loses its last child does: its start and end become one, which joins their links.
   */
  const matters = (links.length > 0 && own.parent >= 0 && plans[own.parent].children.length === 1) ||
    links.some(({ from, to }) => inBranch(from) !== inBranch(to));
  const refusal = ({ parent }: MoveTarget): MoveRefusal | undefined => {
    if (own.task.readOnly) return "taskLocked";
    if (parent === own.parent) return undefined;
    if ([parent, own.parent].some((plan) => plan >= 0 && plans[plan].task.readOnly)) return "parentLocked";
    if (!matters) return undefined;
    if (!refusals.has(parent)) {
      guard ??= parentGuard(tasks);
      refusals.set(parent, guard(tasks.map((task) => (task === own.task ? withParent(task, parent) : task))));
    }
    return refusals.get(parent);
  };
  const withParent = (task: GanttChartTask, parent: number) => ({ ...task, parentId: parent < 0 ? null : plans[parent].task.id });

  return {
    /** The gap where the task is. Gaps count the rows without the branch. */
    first,
    last: left.length,
    level: own.level,
    isHome,
    refusal,
    /** Gap above a row of the whole chart. Those inside the branch are its own. */
    gapAt: (row: number) => (row <= first ? row : row < first + size ? first : row - size),
    /** Row of the whole chart below a gap. */
    rowAt: (gap: number) => (gap <= first ? gap : gap + size),
    includes: (row: number) => row >= first && row < first + size,

    /**
     * The target in a gap that is nearest to the wanted level. Beside its own place, a task can also
     * leave its parent, and then follows everything below it.
     */
    place(gap: number, wanted: number): MovePlace {
      const above = gap > 0 ? left[gap - 1] : -1, below = gap < left.length ? left[gap] : -1;
      const highest = above < 0 ? 1 : levelOf(above) + Number(canHold(above));
      const lowest = gap === first || below < 0 ? 1 : levelOf(below);
      const level = Math.max(1, Math.min(highest, Math.max(lowest, wanted)));
      let parent = above, before = -1;
      while (levelOf(parent) >= level) {
        before = parent;
        parent = plans[parent].parent;
      }
      const siblings = siblingsIn(parent);
      // Hidden subtasks cannot show a place between them, so the task goes to their end.
      const index = before >= 0 ? siblings.indexOf(before) + 1
        : parent >= 0 && closed.has(plans[parent].task.id) ? siblings.length : 0;
      let line = gap;
      while (line < left.length && levelOf(left[line]) > level) line += 1;
      return { parent, index, level, line: line === first ? first : line < first ? line : line + size };
    },

    /** Targets of the buttons that move without a drag. */
    command(name: MoveCommand): MoveTarget | null {
      const { parent, index } = home, siblings = siblingsIn(parent);
      if (name === "up") return index > 0 ? { parent, index: index - 1 } : null;
      if (name === "down") return index < siblings.length ? { parent, index: index + 1 } : null;
      if (name === "outdent") return parent < 0 ? null : { parent: plans[parent].parent, index: childrenOf(plans[parent].parent).indexOf(parent) + 1 };
      const above = siblings[index - 1];
      return above === undefined || !canHold(above) ? null : { parent: above, index: plans[above].children.length };
    },

    /** Outline number the task gets. */
    number({ parent, index }: MoveTarget) {
      const parts = [index + 1];
      for (let plan = parent; plan >= 0; plan = plans[plan].parent) parts.unshift(siblingsIn(plans[plan].parent).indexOf(plan) + 1);
      return parts.join(".");
    },

    /** The new list. Only the order changes, and the parent of the one task. */
    move({ parent, index }: MoveTarget): MovedTasks {
      const placeOf = new Map(tasks.map((task, place) => [task, place]));
      const taken = new Set(plans.slice(at, after).map(({ task }) => task));
      const branch: number[] = [], rest: number[] = [];
      tasks.forEach((task, place) => (taken.has(task) ? branch : rest).push(place));
      const siblings = siblingsIn(parent);
      let next: number | undefined, previous = -1;
      if (index < siblings.length) next = placeOf.get(plans[siblings[index]].task);
      else if (index > 0) {
        // After everything below the last child, wherever the app keeps it.
        const start = siblings[index - 1], { level } = plans[start];
        for (let plan = start; plan === start || (plan < plans.length && plans[plan].level > level); plan += 1)
          if (!inBranch(plan)) previous = Math.max(previous, placeOf.get(plans[plan].task)!);
      } else if (parent >= 0) previous = placeOf.get(plans[parent].task)!;
      const found = rest.findIndex((place) => (next === undefined ? place > previous : place === next));
      const here = found < 0 ? rest.length : found;
      const order = [...rest.slice(0, here), ...branch, ...rest.slice(here)];
      const task = parent === own.parent ? own.task : withParent(own.task, parent);
      return {
        key: own.key,
        name: own.task.name,
        tasks: order.map((place) => (tasks[place] === own.task ? task : tasks[place])),
        order,
        moved: order.indexOf(placeOf.get(own.task)!),
        parentId: "parentId" in own.task ? { value: own.task.parentId } : null,
        from: { parentId: idOf(home.parent), index: home.index },
        to: { parentId: idOf(parent), index },
      };
    },
  };
}

/** A move with what it takes to undo it: places instead of tasks, which may get other names and dates meanwhile. */
export interface MovedTasks {
  key: string;
  name: string;
  tasks: GanttChartTask[];
  /** Former place of every task. */
  order: readonly number[];
  /** New place of the task that moved, and the parent it had written down. */
  moved: number;
  parentId: { value: GanttChartTask["parentId"] } | null;
  /** Places among the children of a parent, for the app. */
  from: OutlinePlace;
  to: OutlinePlace;
}
export interface OutlinePlace { parentId: string | null; index: number }

/** Whether two lists have the same tasks in the same places, whatever else they say about them. */
export const sameOutline = (a: readonly GanttChartTask[], b: readonly GanttChartTask[]) =>
  a === b || (a.length === b.length && a.every(({ id, parentId }, at) => id === b[at].id && (parentId ?? null) === (b[at].parentId ?? null)));

/** Takes the move back in a list with the same outline, or tells why it cannot. */
export function withoutMove(tasks: readonly GanttChartTask[], { order, moved, parentId }: MovedTasks): { tasks: GanttChartTask[]; refusal?: MoveRefusal } {
  const now = tasks[moved], { parentId: _, ...rest } = now;
  const changes = (now.parentId ?? null) !== (parentId?.value ?? null);
  const before: GanttChartTask = !changes ? now : parentId ? { ...rest, parentId: parentId.value } : rest;
  const next = new Array<GanttChartTask>(tasks.length);
  order.forEach((place, at) => { next[place] = at === moved ? before : tasks[at]; });
  const locked = (id: GanttChartTask["parentId"]) => id != null && !!tasks.find((task) => task.id === id)?.readOnly;
  const refusal = now.readOnly ? "taskLocked" as const
    : !changes ? undefined
    : locked(now.parentId) || locked(before.parentId) ? "parentLocked" as const
    : parentGuard(tasks)(next);
  return { tasks: next, refusal };
}
