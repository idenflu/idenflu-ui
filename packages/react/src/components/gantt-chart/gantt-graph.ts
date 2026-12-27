import type { TaskLink, TaskPlan } from "./gantt-model";

/**
 * Work waits for its predecessors, and a parent ends with its last child. Each task has a node
 * for its start (2i) and one for its end (2i + 1), so links from and to parents cover the
 * children without one edge for every pair.
 */
export function scheduleGraph(plans: readonly TaskPlan[], links: readonly TaskLink[], keep: (at: number) => boolean = () => true) {
  const next: number[][] = Array.from({ length: plans.length * 2 }, () => []);
  plans.forEach((plan, at) => {
    if (!keep(at)) return;
    if (!plan.children.length) next[at * 2].push(at * 2 + 1);
    if (plan.parent >= 0 && keep(plan.parent)) {
      next[plan.parent * 2].push(at * 2);
      next[at * 2 + 1].push(plan.parent * 2 + 1);
    }
  });
  for (const { from, to } of links) if (keep(from) && keep(to)) next[from * 2 + 1].push(to * 2);
  return next;
}

/** Groups of nodes that all wait for each other (Tarjan, without recursion for long chains). */
function circles(next: readonly number[][]) {
  const order = new Int32Array(next.length).fill(-1), low = new Int32Array(next.length);
  const waiting = new Uint8Array(next.length), stack: number[] = [], groups: number[][] = [];
  let count = 0;
  for (let root = 0; root < next.length; root += 1) {
    if (order[root] >= 0) continue;
    const path = [{ node: root, edge: 0 }];
    while (path.length) {
      const top = path[path.length - 1], { node } = top;
      if (!top.edge) {
        order[node] = low[node] = count++;
        stack.push(node);
        waiting[node] = 1;
      }
      if (top.edge < next[node].length) {
        const to = next[node][top.edge++];
        if (order[to] < 0) path.push({ node: to, edge: 0 });
        else if (waiting[to]) low[node] = Math.min(low[node], order[to]);
        continue;
      }
      path.pop();
      const above = path[path.length - 1];
      if (above) low[above.node] = Math.min(low[above.node], low[node]);
      if (low[node] !== order[node]) continue;
      const group: number[] = [];
      let last: number;
      do {
        last = stack.pop()!;
        waiting[last] = 0;
        group.push(last);
      } while (last !== node);
      if (group.length > 1) groups.push(group);
    }
  }
  return groups;
}

/**
 * Circle number of every task in one, by row, otherwise -1. Only the tasks whose own links
 * form the circle count, not the parents and siblings around them. A task that waits for its
 * own parent, or a parent for its child, is such a circle too.
 */
export function dependencyCircles(plans: readonly TaskPlan[], links: readonly TaskLink[]) {
  const found = new Int32Array(plans.length).fill(-1);
  if (!links.length) return found;
  const nodes = new Int32Array(plans.length * 2).fill(-1);
  circles(scheduleGraph(plans, links)).forEach((group, number) => { for (const node of group) nodes[node] = number; });
  for (const { from, to } of links) {
    const number = nodes[from * 2 + 1];
    if (number < 0 || number !== nodes[to * 2]) continue;
    found[from] = found[to] = number;
  }
  return found;
}
