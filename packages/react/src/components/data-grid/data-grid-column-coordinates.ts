/*
 * One set of column coordinates for the whole table. Group headers, column headers, filters, rows,
 * group rows and summary rows are all partitions of the same visible columns, so a hidden, moved,
 * pinned or unrendered column shifts every row alike. Nothing here reads React or the DOM.
 */

/** Pinned to the start edge, scrolling, or pinned to the end edge. Merged cells never cross it. */
export type DataGridColumnRegion = 0 | 1 | 2;
export const dataGridColumnRegion = (column: {pinned?: 'start' | 'end'}): DataGridColumnRegion => column.pinned ? column.pinned === 'end' ? 2 : 0 : 1;

export interface DataGridColumnPlace {
  id: string;
  region: DataGridColumnRegion;
  /** Distance from the start edge of the table, with the selection column. */
  start: number;
  width: number;
}

/** `columns` are the visible ones in display order, and `widths` belong to them. */
export function placeDataGridColumns(columns: readonly {id: string; pinned?: 'start' | 'end'}[], widths: readonly number[], leadingWidth: number): DataGridColumnPlace[] {
  let start = leadingWidth;
  return columns.map((column, index) => {
    const place = {id:column.id, region:dataGridColumnRegion(column), start, width:widths[index]};
    start += widths[index];
    return place;
  });
}

/** The index after the last column on the same edge. */
export function dataGridRegionEnd(places: readonly DataGridColumnPlace[], index: number) {
  let end = index + 1;
  while (end < places.length && places[end].region === places[index].region) end += 1;
  return end;
}

/** One cell of a row before unrendered columns are left out. The cells of a row cover every column once. */
export interface DataGridCellSpan {
  index: number;
  span: number;
  /** A cell of an earlier row reaches this far down, so there is no cell of its own. */
  covered?: boolean;
  /** Stays in the document even when none of its columns is rendered. */
  keep?: boolean;
}

export const singleDataGridCells = (count: number): DataGridCellSpan[] => Array.from({length:count}, (_, index) => ({index, span:1}));

export type DataGridPlacedCell<C extends DataGridCellSpan> = {gap: false; cell: C} | {gap: true; index: number; span: number};

/**
 * The cells to write into a row. A merged cell stays whole while any of its columns is rendered,
 * and one empty cell takes the place of neighboring columns that are not.
 */
export function placeDataGridCells<C extends DataGridCellSpan>(row: readonly C[], rendered: ReadonlySet<number> | null): DataGridPlacedCell<C>[] {
  const cells: DataGridPlacedCell<C>[] = [];
  let open: {gap: true; index: number; span: number} | undefined;
  for (const cell of row) {
    let shown = !rendered || !!cell.keep;
    for (let index = cell.index; !shown && index < cell.index + cell.span; index += 1) shown = rendered!.has(index);
    if (shown) {
      // Covered columns still separate the empty cells around them.
      open = undefined;
      if (!cell.covered) cells.push({gap:false, cell});
    } else if (open) open.span += cell.span;
    else cells.push(open = {gap:true, index:cell.index, span:cell.span});
  }
  return cells;
}

/**
 * A row whose first cell is a label: it reaches up to the first column with a value on the same
 * edge. A first column with its own value shares the cell with the label.
 */
export function labelDataGridCells(places: readonly DataGridColumnPlace[], hasValue: (columnId: string) => boolean): DataGridCellSpan[] {
  if (!places.length) return [];
  const end = dataGridRegionEnd(places, 0);
  let span = 1;
  if (!hasValue(places[0].id)) while (span < end && !hasValue(places[span].id)) span += 1;
  return [{index:0, span, keep:true}, ...singleDataGridCells(places.length).slice(span)];
}

export interface DataGridColumnRange {
  first: number;
  last: number;
}

/**
 * The scrolling columns to render around the viewport, or null without any. `offset` is the distance
 * scrolled from the start edge in either direction of writing. The previous range stays until the
 * viewport comes near its end, so crossing a column does not render the table again.
 */
export function resolveDataGridColumnRange(places: readonly DataGridColumnPlace[], offset: number, width: number, overscan: number, previous?: DataGridColumnRange | null): DataGridColumnRange | null {
  const start = places.findIndex(place => place.region === 1);
  if (start < 0) return null;
  const end = dataGridRegionEnd(places, start) - 1;
  let first = start;
  while (first < end && places[first].start + places[first].width <= offset) first += 1;
  let last = first;
  while (last < end && places[last + 1].start < offset + width) last += 1;
  const margin = Math.floor(overscan / 2);
  if (previous && previous.first >= start && previous.last <= end
    && first >= previous.first + (previous.first > start ? margin : 0) && last <= previous.last - (previous.last < end ? margin : 0)) return previous;
  return {first:Math.max(start, first - overscan), last:Math.min(end, last + overscan)};
}
