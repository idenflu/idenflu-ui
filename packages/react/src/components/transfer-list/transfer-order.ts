/** Order and history rules of TransferList, kept apart from rendering. */

export const sameOrder = (left: readonly string[], right: readonly string[]) =>
  left === right ||
  (left.length === right.length &&
    left.every((value, index) => value === right[index]));

/**
 * Moves the chosen values one step. Neighbours keep their relative order and a
 * chosen value at the edge stays, so a block stops there without collapsing.
 */
export function shiftOrder(
  order: readonly string[],
  moving: ReadonlySet<string>,
  step: -1 | 1
): readonly string[] {
  const next = [...order];
  let changed = false;
  const start = step < 0 ? 1 : next.length - 2;
  for (let index = start; index >= 0 && index < next.length; index -= step) {
    const neighbour = index + step;
    if (!moving.has(next[index]) || moving.has(next[neighbour])) continue;
    [next[index], next[neighbour]] = [next[neighbour], next[index]];
    changed = true;
  }
  return changed ? next : order;
}

export interface TransferChange {
  before: readonly string[];
  after: readonly string[];
}

/** Values that are only in one of the two lists. */
export const movedValues = ({ before, after }: TransferChange) => {
  const old = new Set(before);
  const next = new Set(after);
  return [
    ...before.filter((value) => !next.has(value)),
    ...after.filter((value) => !old.has(value)),
  ];
};

/**
 * The last change that led to the value in effect, or -1. A controlled owner may
 * reject a change or set another value; then the entries that no longer describe
 * the value are skipped instead of being undone.
 */
export function undoIndex(
  history: readonly TransferChange[],
  value: readonly string[]
) {
  for (let index = history.length - 1; index >= 0; index--)
    if (sameOrder(history[index].after, value)) return index;
  return -1;
}
