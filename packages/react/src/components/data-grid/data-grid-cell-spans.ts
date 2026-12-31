import { dataGridRegionEnd, type DataGridCellSpan, type DataGridColumnPlace } from './data-grid-column-coordinates';
import type { DataGridItem } from './data-grid-row-groups';
import type { DataGridColumn } from './data-grid-types';

/** One cell of a data row with the rows and columns it takes. */
export interface DataGridBodyCell extends DataGridCellSpan {
  rowSpan: number;
  /** The item whose row gives the cell its content, and the last item the merged value belongs to. */
  source: number;
  end: number;
}

/** Rows that are rendered next to each other. */
export interface DataGridRowBlock {
  start: number;
  end: number;
}

/** Cells without a visible value stay apart, since neighbors that miss a value have nothing in common. */
const isBlank = (value: string | number | null | undefined) => value == null || String(value).trim() === '' || Number.isNaN(value);
export const isDataGridCellEditable = <T,>(column: DataGridColumn<T>, row: T) => typeof column.editable === 'function' ? column.editable(row) : !!column.editable;
export const spansDataGridCells = <T,>(columns: readonly DataGridColumn<T>[]) => columns.some(column => column.rowSpan || column.colSpan !== undefined);

/**
 * Merged cells of the displayed rows. Columns are merged first, from the start edge, so a later request
 * inside a merged cell is never read. Rows join only where the same column starts a cell of the same
 * width, so every merged area is a rectangle and two of them cannot overlap.
 */
export function planDataGridSpans<T>(items: readonly DataGridItem<T>[], columns: readonly DataGridColumn<T>[], places: readonly DataGridColumnPlace[], editing: boolean) {
  const ids = columns.map(column => column.id), ends = places.map((_, index) => dataGridRegionEnd(places, index));
  const editable = (index: number, row: T) => editing && isDataGridCellEditable(columns[index], row);
  const requested = (index: number, row: T) => {
    const {colSpan} = columns[index];
    if (colSpan === undefined) return 1;
    const span = typeof colSpan === 'function' ? colSpan(row, ids.slice(index, ends[index])) : colSpan;
    // A wrong request shows every value instead of hiding one.
    if (!Number.isInteger(span) || span < 1 || index + span > ends[index]) return 1;
    for (let next = index + 1; next < index + span; next += 1) if (editable(next, row)) return 1;
    return span;
  };
  const cells = items.map(item => {
    if (item.group) return [];
    const row: DataGridCellSpan[] = [];
    for (let index = 0; index < columns.length;) {
      const span = requested(index, item.row);
      row.push({index, span});
      index += span;
    }
    return row;
  });
  /** First and last item of the merged value of each column, by item. */
  const runs = columns.map((column, index) => {
    if (!column.rowSpan) return undefined;
    const spans = cells.map(row => row.find(cell => cell.index === index)?.span);
    const starts: number[] = [], lasts: number[] = [];
    items.forEach((item, position) => {
      const previous = items[position - 1];
      const joined = !item.group && previous && !previous.group && spans[position] !== undefined && spans[position] === spans[position - 1]
        && !editable(index, previous.row) && !editable(index, item.row)
        && (typeof column.rowSpan === 'function' ? column.rowSpan(previous.row, item.row)
          : !isBlank(column.accessor(item.row)) && Object.is(column.accessor(previous.row), column.accessor(item.row)));
      starts.push(joined ? starts[position - 1] : position);
    });
    for (let position = items.length - 1; position >= 0; position -= 1) lasts[position] = starts[position + 1] === starts[position] ? lasts[position + 1] : position;
    return {starts, lasts};
  });
  /** With virtual rows a merged cell starts again at the first rendered row, so its value never scrolls away with the rows above. */
  return (position: number, block: DataGridRowBlock): DataGridBodyCell[] => cells[position].map(cell => {
    const run = runs[cell.index], source = run ? run.starts[position] : position, end = run ? run.lasts[position] : position;
    return {...cell, source, end, covered:Math.max(source, block.start) < position, rowSpan:Math.min(end, block.end) - position + 1};
  });
}

export type DataGridSpanPlan = ReturnType<typeof planDataGridSpans>;
