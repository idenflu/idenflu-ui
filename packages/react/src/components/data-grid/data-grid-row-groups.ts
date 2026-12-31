import { cellText } from './data-grid-cell-value';
import type { DataGridColumn, DataGridRowGroup, DataGridRowGrouping } from './data-grid-types';

export interface DataGridRowGroupNode<T> extends DataGridRowGroup<T> {
  rows: T[];
  /** 0 for the outermost groups. */
  level: number;
  /** Title of each level down to this one. null for a group without a value. */
  labels: readonly (string | null)[];
}

/** One line of the table or the list of cards: a data row, or the title of a group. */
export type DataGridItem<T> = {key: string; row: T; group?: undefined} | {
  key: string;
  row?: undefined;
  group: DataGridRowGroupNode<T>;
  /** Rows of the group on this page. */
  shown: number;
  expanded: boolean;
};

const keyText = (value: string | number | null | undefined) => value == null || Number.isNaN(value) ? '' : String(value);
/** Row IDs are chosen by the app, so the key of a title starts with a character that IDs do not use. */
export const dataGridGroupKey = (groupId: string) => `\u0000${groupId}`;
export const dataGridItemKey = <T,>(item: DataGridItem<T>) => item.key;

/**
 * Collects the rows of each group. Groups follow their first row and rows keep the order they were
 * sorted in, so grouping never changes the order inside a group.
 */
export function groupDataGridRows<T>(rows: readonly T[], columns: readonly DataGridColumn<T>[], grouping: DataGridRowGrouping<T>) {
  const levels = [...new Set(grouping.columnIds)].flatMap(id => columns.find(column => column.id === id) ?? []);
  if (!levels.length) return undefined;
  type Branch = {node?: DataGridRowGroupNode<T>; rows: T[]; children: Map<string, Branch>};
  const root: Branch = {rows:[], children:new Map()};
  for (const row of rows) {
    let branch = root;
    levels.forEach((column, level) => {
      const key = keyText(grouping.getGroupKey ? grouping.getGroupKey(row, column.id) : column.accessor(row));
      let next = branch.children.get(key);
      if (!next) {
        const keys = [...branch.node?.keys ?? [], key], text = grouping.getGroupLabel ? grouping.getGroupLabel(row, column.id) : cellText(column, row);
        const label = text == null || String(text).trim() === '' || Number.isNaN(text) ? null : String(text);
        next = {rows:[], children:new Map()};
        next.node = {id:JSON.stringify(keys), columnId:column.id, keys, level, labels:[...branch.node?.labels ?? [], label], rows:next.rows};
        branch.children.set(key, next);
      }
      next.rows.push(row);
      branch = next;
    });
  }
  const ordered: T[] = [], paths: DataGridRowGroupNode<T>[][] = [];
  const visit = (branch: Branch, path: DataGridRowGroupNode<T>[]) => {
    const next = branch.node ? [...path, branch.node] : path;
    if (branch.children.size) for (const child of branch.children.values()) visit(child, next);
    else for (const row of branch.rows) { ordered.push(row); paths.push(next); }
  };
  visit(root, []);
  return {rows:ordered, paths};
}

/**
 * The lines of one page. A group that began on an earlier page gets its title again, and rows of
 * a collapsed group stay out of the list while its title and subtotals remain.
 */
export function listDataGridItems<T>(rows: readonly T[], getRowId: (row: T) => string, paths?: readonly (readonly DataGridRowGroupNode<T>[])[], collapsed?: ReadonlySet<string>): DataGridItem<T>[] {
  if (!paths) return rows.map(row => ({key:getRowId(row), row}));
  const shown = new Map<DataGridRowGroupNode<T>, number>();
  for (const path of paths) for (const node of path) shown.set(node, (shown.get(node) ?? 0) + 1);
  const items: DataGridItem<T>[] = [];
  let open: readonly DataGridRowGroupNode<T>[] = [];
  rows.forEach((row, index) => {
    const path = paths[index];
    let hidden = false;
    for (const [level, group] of path.entries()) {
      const expanded = !collapsed?.has(group.id);
      if (open[level] !== group && !hidden) items.push({key:dataGridGroupKey(group.id), group, shown:shown.get(group)!, expanded});
      hidden ||= !expanded;
    }
    open = path;
    if (!hidden) items.push({key:getRowId(row), row});
  });
  return items;
}
