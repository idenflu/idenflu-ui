import type { DataGridCellSpan, DataGridColumnPlace } from './data-grid-column-coordinates';
import type { DataGridColumn, DataGridColumnGroup } from './data-grid-types';

/** The groups above each column, outermost first. A column listed twice belongs to the first group. */
export type DataGridGroupPaths = ReadonlyMap<string, readonly DataGridColumnGroup[]>;

export function resolveDataGridGroupPaths(groups: readonly DataGridColumnGroup[]): DataGridGroupPaths {
  const paths = new Map<string, readonly DataGridColumnGroup[]>();
  const visit = (group: DataGridColumnGroup, parents: readonly DataGridColumnGroup[]) => {
    const path = [...parents, group];
    for (const child of group.children) {
      if (typeof child !== 'string') visit(child, path);
      else if (!paths.has(child)) paths.set(child, path);
    }
  };
  for (const group of groups) visit(group, []);
  return paths;
}

/** Titles of the groups above a column, to read before its own. */
export const dataGridGroupTitle = (paths: DataGridGroupPaths, columnId: string) => (paths.get(columnId) ?? []).map(group => group.header).join(' ');

/** Columns named with their groups, wherever a name stands without the header rows above it. */
export function nameDataGridColumns<T>(columns: readonly DataGridColumn<T>[], paths: DataGridGroupPaths): readonly DataGridColumn<T>[] {
  if (!paths.size) return columns;
  return columns.map(column => {
    const title = dataGridGroupTitle(paths, column.id);
    return title ? {...column, header:`${title} ${column.header}`} : column;
  });
}

/** A group title, or the header of one column that reaches down to the last header row. */
export interface DataGridHeaderCell extends DataGridCellSpan {
  rowSpan: number;
  group?: DataGridColumnGroup;
}

/**
 * The header rows of the visible columns, without the filter row. Only neighbors of the same group on
 * the same edge share a title, so a moved, hidden or pinned column never ends up under another group.
 */
export function resolveDataGridHeaderRows(places: readonly DataGridColumnPlace[], paths: DataGridGroupPaths): DataGridHeaderCell[][] {
  const above = places.map(place => paths.get(place.id) ?? []);
  const depth = above.reduce((largest, path) => Math.max(largest, path.length), 0);
  const sameGroup = (a: number, b: number, level: number) => places[a].region === places[b].region
    && above[b].length > level && above[a].slice(0, level + 1).every((group, index) => above[b][index] === group);
  return Array.from({length:depth + 1}, (_, level) => {
    const row: DataGridHeaderCell[] = [];
    for (let index = 0; index < places.length;) {
      const path = above[index];
      let span = 1;
      if (path.length > level) {
        while (index + span < places.length && sameGroup(index, index + span, level)) span += 1;
        row.push({index, span, rowSpan:1, group:path[level]});
      } else row.push({index, span, rowSpan:depth - level + 1, covered:path.length < level});
      index += span;
    }
    return row;
  });
}
