import { searchKey } from '../../shared/search-key';
import { dateKey, parseDate } from '../date-picker/date-utils';
import type { DataGridMessages } from '../locale/messages';
import type { DataGridColumn, DataGridFilters, DataGridSort, DataGridSortModel } from './data-grid-types';

/*
 * Input rows to displayed rows: search and column filters, then sorting, then the page. Nothing
 * here reads the DOM or React state, so the table, the cards and exports share one result.
 */

type CellValue = string | number | null | undefined;
type FilterValue = DataGridFilters[string];

const collator = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });
const positiveInteger = (value: number, fallback: number) => Number.isFinite(value) && value >= 1 ? Math.floor(value) : fallback;
/** Missing, empty and incalculable values have no order, so they always sort last. */
const isBlank = (value: CellValue) => value == null || value === '' || Number.isNaN(value);
export const hasDataGridFilter = (value: FilterValue | undefined) => typeof value === 'string' ? !!value.trim() : Array.isArray(value) ? value.length > 0 : !!value && !!(value.min?.trim() || value.max?.trim());
/**
 * The calendar day written at the start of a value, or '' without one. A time or zone after
 * it is ignored rather than converted, so every time zone finds the same rows.
 */
const writtenDay = (value: CellValue) => {
  const day = /^(\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{8})(?=$|[T\s])/.exec(String(value ?? '').trim());
  const date = day && parseDate(day[1]);
  return date ? dateKey(date) : '';
};
/** Mirrors the row filter: only criteria that narrow the result are summarized. */
export function dataGridFilterText<T>(column: DataGridColumn<T>, value: FilterValue | undefined, text: Required<DataGridMessages>, formatNumber = (bound: string) => bound) {
  if (!column.filter || !value || !hasDataGridFilter(value)) return '';
  const label = (option: string) => column.filterOptions?.find(item => item.value === option)?.label ?? option;
  if (column.filter === 'multi-select') return Array.isArray(value) ? value.map(label).join(', ') : '';
  if (typeof value === 'string') return column.filter === 'select' ? label(value) : value.trim();
  if (Array.isArray(value)) return '';
  if (column.filter === 'date') {
    const from = writtenDay(value.min), to = writtenDay(value.max);
    return from && to ? `${from}–${to}` : from ? text.dateFrom(from) : to && text.dateTo(to);
  }
  if (column.filter !== 'number') return '';
  const [min, max] = [value.min, value.max].map(bound => bound?.trim() && formatNumber(bound.trim()));
  return min && max ? `${min}–${max}` : min ? text.atLeast(min) : text.atMost(max ?? '');
}

/** Drops repeated, unknown and unsortable columns, so only criteria that sort remain. */
export function resolveDataGridSorting<T>(requested: DataGridSortModel, columns: readonly DataGridColumn<T>[]): DataGridSort[] {
  const seen = new Set<string>();
  return requested.filter(item => {
    if (seen.has(item.columnId) || !['asc','desc'].includes(item.direction) || !columns.some(column => column.id === item.columnId && column.sortable !== false)) return false;
    seen.add(item.columnId);
    return true;
  });
}

export function filterDataGridRows<T>(rows: readonly T[], columns: readonly DataGridColumn<T>[], needle: string, filters: DataGridFilters): T[] {
  const multiFilters = new Map<string, Set<string>>();
  for (const column of columns) {
    const values = filters[column.id];
    if (column.filter === 'multi-select' && Array.isArray(values) && values.length) multiFilters.set(column.id, new Set(values));
  }
  return rows.filter(row => {
    if (needle && !columns.some(column => searchKey(String(column.accessor(row) ?? '')).includes(needle)
      || searchKey(column.searchAccessor?.(row) ?? '').includes(needle))) return false;
    return columns.every(column => {
      const filter = filters[column.id];
      if (!column.filter || !filter || !hasDataGridFilter(filter)) return true;
      const value = column.accessor(row);
      if (column.filter === 'multi-select') return multiFilters.get(column.id)?.has(String(value ?? '')) ?? true;
      if (column.filter === 'number' && typeof filter === 'object' && !Array.isArray(filter)) {
        if (value == null || String(value).trim() === '') return false;
        const number = Number(value), min = filter.min?.trim(), max = filter.max?.trim();
        return Number.isFinite(number) && (!min || !Number.isFinite(Number(min)) || number >= Number(min)) && (!max || !Number.isFinite(Number(max)) || number <= Number(max));
      }
      if (column.filter === 'date' && typeof filter === 'object' && !Array.isArray(filter)) {
        const day = writtenDay(value), from = writtenDay(filter.min), to = writtenDay(filter.max);
        return (!from && !to) || (!!day && (!from || day >= from) && (!to || day <= to));
      }
      if (typeof filter !== 'string') return true;
      return column.filter === 'select' ? String(value ?? '') === filter : searchKey(String(value ?? '')).includes(searchKey(filter));
    });
  });
}

export function sortDataGridRows<T>(rows: readonly T[], columns: readonly DataGridColumn<T>[], sorting: DataGridSortModel): readonly T[] {
  const sortColumns = sorting.map(({columnId, direction}) => {
    const column = columns.find(item => item.id === columnId)!;
    return {direction, value:column.sortAccessor ?? column.accessor};
  });
  if (!sortColumns.length) return rows;
  // Array.sort is stable. Copy the array once and keep the original row objects.
  return rows.slice().sort((a, b) => {
    for (const {value, direction} of sortColumns) {
      const left = value(a), right = value(b);
      const leftBlank = isBlank(left), rightBlank = isBlank(right);
      if (leftBlank && rightBlank) continue;
      if (leftBlank) return 1;
      if (rightBlank) return -1;
      const comparison = typeof left === 'number' && typeof right === 'number' ? left - right : collator.compare(String(left), String(right));
      if (comparison) return direction === 'asc' ? comparison : -comparison;
    }
    return 0;
  });
}

export const resolveDataGridPageSize = (requested: number) => positiveInteger(requested, 10);

/** The page that can be shown: a request past either end moves to the nearest page. */
export function resolveDataGridPage(requested: number, count: number, size: number, paginated: boolean) {
  const pageCount = paginated ? Math.max(1, Math.ceil(count / size)) : 1;
  return {pageCount, page:paginated ? Math.min(pageCount, positiveInteger(requested, 1)) : 1};
}

export const sliceDataGridPage = <T,>(rows: readonly T[], page: number, size: number) => rows.slice((page - 1) * size, page * size);

export const selectableDataGridRowIds = <T,>(rows: readonly T[], getRowId: (row: T) => string, isRowSelectable?: (row: T) => boolean) =>
  rows.filter(row => !isRowSelectable || isRowSelectable(row)).map(getRowId);
