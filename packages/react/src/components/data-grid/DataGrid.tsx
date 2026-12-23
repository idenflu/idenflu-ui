import * as React from 'react';
import { cva } from 'class-variance-authority';
import { ControlSizeContext } from '../../shared/control-size';
import { Button } from '../button/Button';
import { Chip } from '../chip/Chip';
import { IconButton } from '../icon-button/IconButton';
import { Checkbox } from '../selection';
import { Icon } from '../icon/Icon';
import { Pagination } from '../pagination/Pagination';
import { DecorativeRing } from '../spinner/SpinnerRing';
import { Table, TableContainer, TableHeader, TableRow, TableHeaderCell, TableCell } from '../table/Table';
import { TextField } from '../text-field/TextField';
import { Popover } from '../popover/Popover';
import { Tooltip } from '../tooltip/Tooltip';
import { MultiSelect, Select } from '../select/Select';
import { DataGridCellEditor, downloadDataGridCsv } from './DataGridTools';
import { downloadDataGridXlsx } from './data-grid-xlsx-download';
import { DataGridEditorNoticeContext } from './data-grid-editor-notice';
import { dataGridFileName, isDataGridColumnExported, type DataGridExportFormat } from './data-grid-file';
import { DataGridBody, type DataGridVirtualizationOptions } from './data-grid-virtual';
import { TableScrollbars } from '../table/TableScrollbars';
import { useLocale } from '../locale/LocaleProvider';
import type { DataGridMessages } from '../locale/messages';
import { createDataGridResizes, getDataGridColumnWidthBounds as widthBounds, getDataGridResizeOverrides, getDataGridSavedWidths, isFluidDataGridColumn, resizeDataGridColumn, resolveDataGridColumnWidths, type DataGridColumnResizes } from './data-grid-sizing';
import { resolveDataGridToolbarOrder, type DataGridToolbarItem } from './data-grid-toolbar';
import { dataAttributes, focusWithin, type FocusWithinProps } from '../../shared/forwarded-props';
import { useFocusAfterReset } from '../../shared/use-focus-after-reset';
export type { DataGridVirtualizationOptions } from './data-grid-virtual';
export type { DataGridToolbarItem } from './data-grid-toolbar';
export type { DataGridExportFormat } from './data-grid-file';

const useClientLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

export interface DataGridColumn<T> {
  id: string;
  header: string;
  accessor: (row: T) => string | number | null | undefined;
  /** Additional searchable text alongside the accessor value. */
  searchAccessor?: (row: T) => string | null | undefined;
  /**
   * CSV와 Excel에만 저장할 값입니다. 코드값을 이름으로 내보낼 때 사용하며, 화면·정렬·필터·편집은 바뀌지 않습니다.
   * 생략하면 accessor 값을 저장합니다.
   */
  exportAccessor?: (row: T) => string | number | null | undefined;
  /** false이면 CSV와 Excel에서 제외합니다. 동작 버튼만 있는 열에 사용합니다. @defaultValue true */
  exportable?: boolean;
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
  align?: 'start' | 'center' | 'end';
  width?: number | string;
  /** Positive weight for distributing remaining viewport width; overrides width. */
  flex?: number;
  minWidth?: number;
  maxWidth?: number;
  resizable?: boolean;
  pinned?: 'start';
  filter?: 'text' | 'number' | 'select' | 'multi-select';
  filterOptions?: readonly {value:string; label:string}[];
  editable?: boolean | ((row: T) => boolean);
  editor?: 'text' | 'number';
  validate?: (value: string, row: T) => string | undefined;
}
export interface DataGridSort { columnId: string; direction: 'asc' | 'desc' }
export type DataGridSortModel = readonly DataGridSort[];
export type DataGridFilters = Record<string, string | string[] | {min?: string; max?: string}>;
export interface DataGridCellEdit<T> { row: T; rowId: string; columnId: string; value: string }
export interface DataGridFooterContext<T> {
  totalCount: number;
  filteredCount: number;
  selectedCount: number;
  /** Sorted matching rows across all pages; empty while loading or errored. */
  filteredRows: readonly T[];
  /** All rows on the current page, including those outside a virtual window. */
  pageRows: readonly T[];
  /** Valid selected rows from the original data, including filtered-out rows. */
  selectedRows: readonly T[];
  page: number;
  pageCount: number;
  pageSize: number;
  pagination: boolean;
  loading: boolean;
  hasError: boolean;
}
export interface DataGridProps<T> extends FocusWithinProps {
  /** 바깥 요소의 ID입니다. data-* 속성도 같은 요소에 전달합니다. */
  id?: string;
  label: string;
  rows: readonly T[];
  columns: readonly DataGridColumn<T>[];
  getRowId: (row: T) => string;
  getRowLabel?: (row: T) => string;
  selectable?: boolean;
  /** Clicking non-interactive row content toggles selection. Defaults to true. */
  selectOnRowClick?: boolean;
  isRowSelectable?: (row: T) => boolean;
  selectedRowIds?: readonly string[];
  defaultSelectedRowIds?: readonly string[];
  onSelectedRowIdsChange?: (ids: string[]) => void;
  /**
   * With pagination, a fully selected page offers to select every selectable row
   * in the current search and filter result. Defaults to false; the header checkbox
   * keeps selecting the current page only.
   */
  showSelectAllResults?: boolean;
  /** Additional actions shown in the top toolbar while rows are selected. */
  selectionActions?: React.ReactNode;
  /** Additional top-toolbar actions shown regardless of row selection. */
  toolbarActions?: React.ReactNode;
  /** Shared size for toolbar controls and column filters. Defaults to sm; body and footer sizes are unchanged. */
  toolbarSize?: 'sm' | 'md' | 'lg';
  /** Render these toolbar groups first, then append unspecified groups in default order. */
  toolbarOrder?: readonly DataGridToolbarItem[];
  searchable?: boolean;
  searchLabel?: string;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  filters?: DataGridFilters;
  defaultFilters?: DataGridFilters;
  onFiltersChange?: (filters: DataGridFilters) => void;
  sort?: DataGridSort | null;
  defaultSort?: DataGridSort | null;
  onSortChange?: (sort: DataGridSort | null) => void;
  /** Ordered multi-column sorting. Takes precedence over the legacy sort prop. */
  sortModel?: DataGridSortModel;
  defaultSortModel?: DataGridSortModel;
  onSortModelChange?: (sortModel: DataGridSort[]) => void;
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  defaultPageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
  density?: 'default' | 'compact';
  defaultDensity?: 'default' | 'compact';
  onDensityChange?: (density: 'default' | 'compact') => void;
  /** A controlled density without onDensityChange remains read-only. */
  showDensityToggle?: boolean;
  /** Show an initially off control for column filters. Turning off clears them. */
  showColumnFilterToggle?: boolean;
  showColumnVisibility?: boolean;
  /** 숨긴 열 ID. 지정하면 앱이 표시할 열을 정합니다. 없는 열 ID는 무시합니다. */
  hiddenColumnIds?: readonly string[];
  /** 처음 숨길 열 ID. ‘기본 열 복원’도 첫 렌더링의 이 값으로 되돌립니다. @defaultValue [] */
  defaultHiddenColumnIds?: readonly string[];
  /** 숨긴 열이 바뀔 때 전체 ID 목록으로 호출합니다. */
  onHiddenColumnIdsChange?: (ids: string[]) => void;
  /** 열 ID별 너비(px). 지정하면 앱이 너비를 정하며, 열의 minWidth와 maxWidth 안에서 적용합니다. */
  columnWidths?: Readonly<Record<string, number>>;
  /** 저장한 열 너비로 시작할 때 사용하는 초기값(px)입니다. */
  defaultColumnWidths?: Readonly<Record<string, number>>;
  /** 너비 조절을 마치거나 기본 너비로 되돌릴 때 한 번 호출합니다. 끄는 동안에는 호출하지 않습니다. */
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  loading?: boolean;
  error?: React.ReactNode;
  onRetry?: () => void;
  emptyMessage?: React.ReactNode;
  /** Caps the table viewport, excluding the toolbar and footer. Numbers are pixels. */
  maxHeight?: number | string;
  /** Fills the remaining height of a bounded column flex layout. */
  fillHeight?: boolean;
  /** Changing this value resets both scroll axes without changing grid state. */
  scrollResetKey?: string | number;
  className?: string;
  exportable?: boolean;
  exportFileName?: string;
  /** Available file formats. CSV remains the default for existing callers. */
  exportFormats?: readonly DataGridExportFormat[];
  onCellEdit?: (change: DataGridCellEdit<T>) => void;
  /** Render a measured window of rows instead of the complete result. */
  virtualized?: boolean | DataGridVirtualizationOptions;
  /** Defaults to false with virtualization and true for ordinary tables. */
  pagination?: boolean;
  /** Replace the complete footer. Undefined keeps the default; null/false hides it. */
  footer?: React.ReactNode | ((context: DataGridFooterContext<T>) => React.ReactNode);
}

function useGridValue<T>(controlled: T | undefined, initial: T, onChange?: (value: T) => void) {
  const [internal, setInternal] = React.useState(initial);
  const value = controlled === undefined ? internal : controlled;
  const set = (next: T) => {
    if (Object.is(next, value)) return;
    if (controlled === undefined) setInternal(next);
    onChange?.(next);
  };
  return [value, set] as const;
}
const gridClasses = cva('idsDataGrid-root', {
  variants: {
    density: { default: 'idsDataGrid-default', compact: 'idsDataGrid-compact' },
    fillHeight: { true: 'idsDataGrid-fillHeight' },
  },
});
const collator = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });
const positiveInteger = (value: number, fallback: number) => Number.isFinite(value) && value >= 1 ? Math.floor(value) : fallback;
/** Missing, empty and incalculable values have no order, so they always sort last. */
const isBlank = (value: string | number | null | undefined) => value == null || value === '' || Number.isNaN(value);
const searchableText = (value: string) => value.trim().toLocaleLowerCase();
const hasFilter = (value: DataGridFilters[string]) => typeof value === 'string' ? !!value.trim() : Array.isArray(value) ? value.length > 0 : !!value && !!(value.min?.trim() || value.max?.trim());
/** Mirrors the row filter: only criteria that narrow the result are summarized. */
function appliedFilterText<T>(column: DataGridColumn<T>, value: DataGridFilters[string] | undefined, text: DataGridMessages) {
  if (!column.filter || !value || !hasFilter(value)) return '';
  const label = (option: string) => column.filterOptions?.find(item => item.value === option)?.label ?? option;
  if (column.filter === 'multi-select') return Array.isArray(value) ? value.map(label).join(', ') : '';
  if (typeof value === 'string') return column.filter === 'select' ? label(value) : value.trim();
  if (Array.isArray(value) || column.filter !== 'number') return '';
  const min = value.min?.trim(), max = value.max?.trim();
  return min && max ? `${min}–${max}` : min ? text.atLeast(min) : text.atMost(max ?? '');
}

/** A client-side data table. Selection is keyed by stable row IDs across pages. ref is the root group. */
// forwardRef drops type parameters, so the cast keeps DataGrid generic over its row type.
export const DataGrid = React.forwardRef(function DataGrid<T>({
  id: rootId, label, rows, columns, getRowId, getRowLabel,
  selectable = false, selectOnRowClick = true, isRowSelectable, selectedRowIds, defaultSelectedRowIds = [], onSelectedRowIdsChange, showSelectAllResults = false, selectionActions, toolbarActions,
  toolbarSize = 'sm', toolbarOrder,
  searchable = true, searchLabel: searchLabelProp, query: controlledQuery, defaultQuery = '', onQueryChange,
  filters: controlledFilters, defaultFilters = {}, onFiltersChange,
  sort: controlledSort, defaultSort = null, onSortChange,
  sortModel: controlledSortModel, defaultSortModel, onSortModelChange,
  page: controlledPage, defaultPage = 1, onPageChange,
  pageSize: controlledPageSize, defaultPageSize = 10, onPageSizeChange, pageSizeOptions = [5, 10, 20, 50],
  density: controlledDensity, defaultDensity = 'default', onDensityChange, showDensityToggle = true, showColumnFilterToggle = false, showColumnVisibility = true,
  hiddenColumnIds, defaultHiddenColumnIds = [], onHiddenColumnIdsChange, columnWidths, defaultColumnWidths, onColumnWidthsChange,
  loading = false, error, onRetry, emptyMessage: emptyMessageProp, maxHeight, fillHeight = false, scrollResetKey, className,
  exportable = false, exportFileName = 'data-grid.csv', exportFormats = ['csv'], onCellEdit,
  virtualized = false, pagination, footer, onFocus, onBlur, ...rest
}: DataGridProps<T>, ref: React.ForwardedRef<HTMLDivElement>) {
  const text = useLocale().messages.dataGrid;
  const searchLabel = searchLabelProp ?? text.search;
  const emptyMessage = emptyMessageProp ?? text.empty;
  const id = React.useId();
  const [density, setDensity] = useGridValue(controlledDensity, defaultDensity, onDensityChange);
  const [query, setQuery] = useGridValue(controlledQuery, defaultQuery, onQueryChange);
  const [internalSortModel, setInternalSortModel] = React.useState<DataGridSortModel>(() => defaultSortModel ?? (defaultSort ? [defaultSort] : []));
  const requestedSortModel = React.useMemo(() => controlledSortModel ?? (controlledSort !== undefined ? controlledSort ? [controlledSort] : [] : internalSortModel), [controlledSortModel, controlledSort, internalSortModel]);
  const sorting = React.useMemo(() => {
    const seen = new Set<string>();
    return requestedSortModel.filter(item => {
      if (seen.has(item.columnId) || !['asc','desc'].includes(item.direction) || !columns.some(column => column.id === item.columnId && column.sortable !== false)) return false;
      seen.add(item.columnId);
      return true;
    });
  }, [requestedSortModel, columns]);
  const sort = sorting[0] ?? null;
  const [filters, setFilters] = useGridValue<DataGridFilters>(controlledFilters, defaultFilters, onFiltersChange);
  const [columnFiltersEnabled, setColumnFiltersEnabled] = React.useState(false);
  const filtersEnabled = !showColumnFilterToggle || columnFiltersEnabled;
  const appliedFilters = React.useMemo(()=>filtersEnabled ? filters : {},[filtersEnabled,filters]);
  const [requestedPage, setPage] = useGridValue(controlledPage, defaultPage, onPageChange);
  const [requestedPageSize, setPageSize] = useGridValue(controlledPageSize, defaultPageSize, onPageSizeChange);
  const [selected, setSelected] = useGridValue<readonly string[]>(selectedRowIds, defaultSelectedRowIds, values => onSelectedRowIdsChange?.([...values]));
  // Restoring the default columns returns to the hidden IDs given on the first render.
  const [initialHidden] = React.useState<readonly string[]>(() => [...defaultHiddenColumnIds]);
  const [hidden, setHidden] = useGridValue(hiddenColumnIds, initialHidden, ids => onHiddenColumnIdsChange?.([...ids]));
  const [internalResizes, setInternalResizes] = React.useState(() => createDataGridResizes(defaultColumnWidths));
  const committedResizes = React.useMemo(() => columnWidths ? createDataGridResizes(columnWidths) : internalResizes, [columnWidths, internalResizes]);
  // Widths while a separator is dragged. The app only hears about the result.
  const [draggedResizes, setDraggedResizes] = React.useState<DataGridColumnResizes | null>(null);
  const resizes = draggedResizes ?? committedResizes;
  const [editing, setEditing] = React.useState<{rowId:string; columnId:string} | null>(null);
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState('');
  const [focusedRowId, setFocusedRowId] = React.useState<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null), scroll = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const focusEvents = focusWithin({ onFocus, onBlur });
  // A reset hides the button that was pressed. Continue where the next criterion is
  // entered: the search field, else the first column filter, else the table itself.
  const focusAfterReset = useFocusAfterReset(() => root.current?.querySelector<HTMLElement>('.idsDataGrid-search input')
    ?? root.current?.querySelector<HTMLElement>('.idsDataGrid-filterRow input:not(:disabled), .idsDataGrid-filterRow button:not(:disabled)')
    ?? scroll.current ?? root.current);
  const header = React.useRef<HTMLTableSectionElement>(null);
  const prepareScroll = React.useRef<((offset:number) => void) | null>(null);
  const [viewportWidth, setViewportWidth] = React.useState<number>();
  const restoreEditor = React.useRef<string | null>(null);
  const editorInput = React.useRef<HTMLInputElement>(null), editorStart = React.useRef('');
  // The last move that an unsaved draft refused. Each refusal returns focus to the editor and
  // its count remounts multi-select filters, whose lists stay open after a choice.
  const [refusal, setRefusal] = React.useState<{editing: typeof editing; typing: boolean; count: number} | null>(null);
  const drag = React.useRef<{
    id:string; startX:number; startWidth:number; direction:number;
    resizes:DataGridColumnResizes; next:DataGridColumnResizes; leadingWidths:Array<readonly [string, number]>;
  } | null>(null);
  const virtualEnabled = virtualized !== false;
  const virtualMaxHeight = typeof maxHeight === 'number'
    ? Number.isFinite(maxHeight) && maxHeight > 0 ? maxHeight : 480
    : typeof maxHeight === 'string' && maxHeight.trim() && !/^(none|initial|inherit|unset|revert|revert-layer)$/i.test(maxHeight.trim()) ? maxHeight : 480;
  const viewportMaxHeight = virtualEnabled && (!fillHeight || maxHeight !== undefined) ? virtualMaxHeight : maxHeight;
  const paginated = pagination ?? !virtualEnabled;
  const size = positiveInteger(requestedPageSize, 10);
  const needle = searchable ? searchableText(query) : '';
  const criteria = JSON.stringify([needle, sorting, appliedFilters, size]);
  const previousCriteria = React.useRef(criteria);
  const eventResetCriteria = React.useRef<string | null>(null);
  const criteriaChanged = previousCriteria.current !== criteria;
  const filtered = React.useMemo(() => {
    const multiFilters = new Map<string, Set<string>>();
    for (const column of columns) {
      const values = appliedFilters[column.id];
      if (column.filter === 'multi-select' && Array.isArray(values) && values.length) multiFilters.set(column.id, new Set(values));
    }
    const matching = rows.filter(row => {
      if (needle && !columns.some(column => searchableText(String(column.accessor(row) ?? '')).includes(needle)
        || searchableText(column.searchAccessor?.(row) ?? '').includes(needle))) return false;
      return columns.every(column => {
        const filter = appliedFilters[column.id];
        if (!column.filter || !filter || !hasFilter(filter)) return true;
        const value = column.accessor(row);
        if (column.filter === 'multi-select') return multiFilters.get(column.id)?.has(String(value ?? '')) ?? true;
        if (column.filter === 'number' && typeof filter === 'object' && !Array.isArray(filter)) {
          if (value == null || String(value).trim() === '') return false;
          const number = Number(value), min = filter.min?.trim(), max = filter.max?.trim();
          return Number.isFinite(number) && (!min || !Number.isFinite(Number(min)) || number >= Number(min)) && (!max || !Number.isFinite(Number(max)) || number <= Number(max));
        }
        if (typeof filter !== 'string') return true;
        return column.filter === 'select' ? String(value ?? '') === filter : searchableText(String(value ?? '')).includes(searchableText(filter));
      });
    });
    const sortColumns = sorting.map(item => ({...item, column:columns.find(column => column.id === item.columnId)!}));
    if (!sortColumns.length) return matching;
    return matching.map((row, index) => ({row, index})).sort((a, b) => {
      for (const {column, direction} of sortColumns) {
        const left = column.accessor(a.row), right = column.accessor(b.row);
        const leftBlank = isBlank(left), rightBlank = isBlank(right);
        if (leftBlank && rightBlank) continue;
        if (leftBlank) return 1;
        if (rightBlank) return -1;
        const comparison = typeof left === 'number' && typeof right === 'number' ? left - right : collator.compare(String(left), String(right));
        if (comparison) return direction === 'asc' ? comparison : -comparison;
      }
      return a.index - b.index;
    }).map(item => item.row);
  }, [rows, columns, needle, appliedFilters, sorting]);
  const hasError = error !== undefined && error !== null && error !== false;
  const blocked = loading || hasError;
  const pageCount = paginated ? Math.max(1, Math.ceil(filtered.length / size)) : 1;
  const page = !paginated || (criteriaChanged && controlledPage === undefined) ? 1 : Math.min(pageCount, positiveInteger(requestedPage, 1));
  const shownRows = React.useMemo(() => paginated ? filtered.slice((page - 1) * size, page * size) : filtered, [paginated, filtered, page, size]);
  const visibleColumns = React.useMemo(() => {
    const visible = columns.filter(column => !hidden.includes(column.id));
    // Keep a usable table when defaults hide every column or the column set changes.
    if (!visible.length && columns.length) visible.push(columns[0]);
    return visible.sort((a, b) => Number(b.pinned === 'start') - Number(a.pinned === 'start'));
  }, [columns, hidden]);
  const validIds = React.useMemo(() => new Set(rows.filter(row => !isRowSelectable || isRowSelectable(row)).map(getRowId)), [rows, isRowSelectable, getRowId]);
  const selectedSet = React.useMemo(() => new Set(selected.filter(value => validIds.has(value))), [selected, validIds]);
  const selectableIds = React.useMemo(() => shownRows.filter(row => !isRowSelectable || isRowSelectable(row)).map(getRowId), [shownRows, isRowSelectable, getRowId]);
  const selectedOnPage = React.useMemo(() => selectableIds.filter(value => selectedSet.has(value)).length, [selectableIds, selectedSet]);
  const allOnPage = selectableIds.length > 0 && selectedOnPage === selectableIds.length;
  // Every selectable matching row, including rows on other pages or outside a virtual window.
  const resultSelectableIds = React.useMemo(() => selectable && showSelectAllResults && paginated && !blocked
    ? filtered.filter(row => !isRowSelectable || isRowSelectable(row)).map(getRowId) : [], [selectable, showSelectAllResults, paginated, blocked, filtered, isRowSelectable, getRowId]);
  const selectedInResults = React.useMemo(() => resultSelectableIds.filter(value => selectedSet.has(value)).length, [resultSelectableIds, selectedSet]);
  const allResultsSelected = resultSelectableIds.length > 0 && selectedInResults === resultSelectableIds.length;
  const resultScopeVisible = resultSelectableIds.length > selectableIds.length && (allOnPage || allResultsSelected);
  const count = blocked ? 0 : filtered.length;
  const footerSelectedRows = React.useMemo(() => typeof footer === 'function' && selectable && selectedSet.size
    ? rows.filter(row => selectedSet.has(getRowId(row))) : [], [footer, selectable, selectedSet, rows, getRowId]);
  const sizes = [...new Set([...pageSizeOptions.filter(value => Number.isInteger(value) && value > 0), size])].sort((a, b) => a - b);
  const anyFilters = columns.some(column => column.filter);
  const activeFilters = columns.some(column => column.filter && appliedFilters[column.id] && hasFilter(appliedFilters[column.id]));
  // Hidden columns keep their criteria; summarize them so they can be reviewed and removed one at a time.
  const hiddenFilters = columns.flatMap(column => {
    const value = visibleColumns.includes(column) ? '' : appliedFilterText(column, appliedFilters[column.id], text);
    return value ? [{column, text: value}] : [];
  });
  const filterRowVisible = anyFilters && filtersEnabled;
  const headerRows = filterRowVisible ? 2 : 1;
  const keepRowIds = React.useMemo(() => [...new Set([editing?.rowId, focusedRowId].filter((value): value is string => value != null))], [editing?.rowId, focusedRowId]);
  const shownIds = React.useMemo(() => new Set(shownRows.map(getRowId)), [shownRows, getRowId]);
  const resolvedWidths = React.useMemo(
    () => resolveDataGridColumnWidths(visibleColumns, viewportWidth, getDataGridResizeOverrides(resizes, visibleColumns), selectable ? 52 : 0),
    [visibleColumns, viewportWidth, resizes, selectable],
  );
  const widthById = new Map(visibleColumns.map((column, index) => [column.id, resolvedWidths[index]]));
  const columnWidth = (column: DataGridColumn<T>) => widthById.get(column.id)!;
  const pinnedOffsets = new Map<string, number>();
  let pinnedWidth = selectable ? 52 : 0;
  for (const column of visibleColumns) if (column.pinned === 'start') { pinnedOffsets.set(column.id, pinnedWidth); pinnedWidth += columnWidth(column); }
  // Sticky columns must leave room to show every scrolling column at its minimum width.
  // Otherwise scrolling moves cells underneath them, so pinning is released until the
  // measured viewport is wide enough again. Column widths themselves never change.
  const scrollingMinWidth = visibleColumns.reduce((largest, column) => column.pinned === 'start' ? largest : Math.max(largest, widthBounds(column).min), 0);
  const pinningReleased = pinnedWidth > 0 && viewportWidth !== undefined && viewportWidth - pinnedWidth < scrollingMinWidth;
  const cellStyle = (column: DataGridColumn<T>): React.CSSProperties => ({textAlign:column.align || 'start', ...(column.pinned === 'start' ? {insetInlineStart:pinnedOffsets.get(column.id)} : {})});
  const widthsBefore = (columnIndex: number) => visibleColumns.slice(0, columnIndex).filter(isFluidDataGridColumn)
    .map(column => [column.id, columnWidth(column)] as const);
  const commitResizes = (next: DataGridColumnResizes) => {
    if (next === committedResizes) return;
    if (!columnWidths && !defaultColumnWidths && !onColumnWidthsChange) { setInternalResizes(next); return; }
    // Saved widths must describe the whole layout, so the screen uses exactly what is reported.
    const widths = getDataGridSavedWidths(next);
    if (!columnWidths) setInternalResizes(createDataGridResizes(widths));
    onColumnWidthsChange?.(widths);
  };
  const resetWidth = (column: DataGridColumn<T>) => {
    drag.current = null;
    setDraggedResizes(null);
    if (!committedResizes.has(column.id)) return;
    const next = new Map(committedResizes);
    next.delete(column.id);
    commitResizes(next);
  };
  const endDrag = () => {
    const end = drag.current;
    if (!end) return;
    drag.current = null;
    setDraggedResizes(null);
    if (end.next !== end.resizes) commitResizes(end.next);
  };
  // A separator that disappears with its column cannot report the end of its drag.
  React.useEffect(() => {
    if (!draggedResizes || visibleColumns.some(column => column.id === drag.current?.id)) return;
    drag.current = null;
    setDraggedResizes(null);
  }, [draggedResizes, visibleColumns]);

  const measureViewport = React.useCallback(() => {
    const width = scroll.current?.clientWidth;
    if (width && width > 0) setViewportWidth(width);
  }, []);
  // Also measure React commits: a previously hidden tab can be revealed at a
  // different width before ResizeObserver delivers its next notification.
  useClientLayoutEffect(measureViewport);
  useClientLayoutEffect(() => {
    const element = scroll.current;
    const win = element?.ownerDocument.defaultView;
    if (!element || !win) return;
    const Observer = (win as Window & {ResizeObserver?: typeof ResizeObserver}).ResizeObserver;
    const observer = Observer ? new Observer(measureViewport) : null;
    observer?.observe(element);
    win.addEventListener('resize', measureViewport);
    return () => { observer?.disconnect(); win.removeEventListener('resize', measureViewport); };
  }, [measureViewport]);

  const previousScrollResetKey = React.useRef(scrollResetKey);
  React.useEffect(() => {
    if (Object.is(previousScrollResetKey.current, scrollResetKey)) return;
    previousScrollResetKey.current = scrollResetKey;
    const element = scroll.current;
    if (!element) return;
    element.scrollTop = 0;
    element.scrollLeft = 0;
  }, [scrollResetKey]);

  // Reflect page clamping in the uncontrolled state and notify controlled owners once.
  const clampRequest = React.useRef('');
  React.useEffect(() => {
    const changed = previousCriteria.current !== criteria;
    previousCriteria.current = criteria;
    const alreadyRequested = changed && eventResetCriteria.current === criteria;
    eventResetCriteria.current = null;
    // Rows are missing while loading or after an error. Check the page once they arrive.
    if (!paginated || (blocked && !changed)) return;
    const nextPage = changed ? 1 : page;
    if (requestedPage === nextPage) { clampRequest.current = ''; return; }
    const key = `${criteria}:${requestedPage}:${nextPage}`;
    if (clampRequest.current !== key) { clampRequest.current = key; if (!alreadyRequested) setPage(nextPage); }
  }, [requestedPage, page, criteria, paginated, blocked, setPage]);

  React.useEffect(() => { editorStart.current = editorInput.current?.value ?? ''; }, [editing]);
  /**
   * Leaving an edited cell would discard its draft, so the move is refused and the editor
   * asks to save or cancel first. App changes to rows or controlled props are not refused.
   */
  const keepsDraft = (typing = false) => {
    const input = editorInput.current;
    if (!editing || !input || (input.value === editorStart.current && !input.validity.badInput)) return false;
    setRefusal(previous => ({editing, typing, count: (previous?.count ?? 0) + 1}));
    return true;
  };
  React.useEffect(() => {
    const input = editorInput.current;
    // The next keys of a search or filter must not end up in the draft, so typing moves
    // to the editor group instead of its input.
    if (refusal) (refusal.typing ? input?.closest<HTMLElement>('.idsDataGrid-editor') : input)?.focus();
  }, [refusal]);
  React.useEffect(() => {
    if (editing || !restoreEditor.current) return;
    const key = restoreEditor.current;
    restoreEditor.current = null;
    const button = [...(root.current?.querySelectorAll<HTMLButtonElement>('[data-grid-edit]') || [])].find(item => item.dataset.gridEdit === key);
    (button || scroll.current)?.focus();
  }, [editing]);
  React.useEffect(() => {
    if (editing && (!shownIds.has(editing.rowId) || !visibleColumns.some(column => column.id === editing.columnId) || blocked)) {
      const active = root.current?.ownerDocument.activeElement;
      if (!active || active.tagName === 'BODY' || active.closest('.idsDataGrid-editor')) restoreEditor.current = JSON.stringify([editing.rowId, editing.columnId]);
      setEditing(null);
    }
  }, [editing, shownIds, visibleColumns, blocked]);
  React.useEffect(() => {
    if (!focusedRowId || (!blocked && shownIds.has(focusedRowId))) return;
    const active = root.current?.ownerDocument.activeElement;
    if (!active || active.tagName === 'BODY') scroll.current?.focus();
    setFocusedRowId(null);
  }, [focusedRowId, shownIds, blocked]);

  const resetPageFor = (nextQuery = query, nextSort = sorting, nextFilters = appliedFilters, nextSize = size) => {
    if (!paginated) return;
    eventResetCriteria.current = JSON.stringify([searchable ? searchableText(nextQuery) : '', nextSort, filtersEnabled ? nextFilters : {}, nextSize]);
    setPage(1);
  };
  const changeHidden = (next: readonly string[]) => {
    if (next.length === hidden.length && next.every(value => hidden.includes(value))) return;
    if (editing && next.includes(editing.columnId) && keepsDraft()) return;
    setHidden(next);
  };
  const changeQuery = (next: string) => { setQuery(next); resetPageFor(next); };
  const enabledExportFormats=exportable?[...new Set(exportFormats.filter(format=>format==='csv'||format==='xlsx'))]:[];
  const nothingToExport = !visibleColumns.some(isDataGridColumnExported);
  const exportFile = async (format:DataGridExportFormat, exportRows: readonly T[], fileName: string) => {
    setExportError('');
    setExporting(true);
    try {
      const options={rows: exportRows, columns: visibleColumns, fileName, messages: text};
      await (format==='xlsx'?downloadDataGridXlsx({...options, sheetName: text.sheetName}):downloadDataGridCsv(options));
    } catch {
      setExportError(text.exportFailed(format==='xlsx'?'Excel':'CSV'));
    } finally {
      setExporting(false);
    }
  };
  const changeFilter = (columnId: string, next: DataGridFilters[string], typing = false) => { if (keepsDraft(typing)) return; const nextFilters = {...filters, [columnId]:next}; setFilters(nextFilters); resetPageFor(query, sorting, nextFilters); };
  const removeHiddenFilter = (columnId: string, button: HTMLElement) => {
    if (keepsDraft()) return;
    const nextFilters = {...filters};
    delete nextFilters[columnId];
    // Keep keyboard users in the summary, or return them to the column menu that hid the column.
    const chips = [...(button.closest('.idsDataGrid-hiddenFilters')?.querySelectorAll<HTMLButtonElement>('.idsChip-remove') || [])];
    const index = chips.indexOf(button as HTMLButtonElement);
    const target = chips[index + 1] || chips[index - 1]
      || root.current?.querySelector<HTMLElement>('.idsDataGrid-tools [data-grid-columns]') || root.current;
    setFilters(nextFilters);
    resetPageFor(query, sorting, nextFilters);
    target?.focus({preventScroll:true});
  };
  // Adds or removes only the current result; selections outside it remain untouched.
  const toggleResults = () => {
    if (!allResultsSelected) { setSelected([...new Set([...selectedSet, ...resultSelectableIds])]); return; }
    const results = new Set(resultSelectableIds);
    setSelected([...selectedSet].filter(value => !results.has(value)));
    root.current?.querySelector<HTMLElement>('thead input[type="checkbox"]:not(:disabled)')?.focus({preventScroll:true});
  };
  const finishEditing = (row: T, column: DataGridColumn<T>, value?: string) => {
    if (value !== undefined) onCellEdit?.({row, rowId:getRowId(row), columnId:column.id, value});
    restoreEditor.current = JSON.stringify([getRowId(row), column.id]);
    setEditing(null);
  };
  const changeSort = (columnId: string, multiple: boolean) => {
    if (keepsDraft()) return;
    const current = sorting.find(item => item.columnId === columnId);
    const nextDirection = !current ? 'asc' : current.direction === 'asc' ? 'desc' : null;
    const next:DataGridSort[] = multiple
      ? current ? sorting.flatMap(item => item.columnId !== columnId ? [item] : nextDirection ? [{columnId, direction:nextDirection}] : []) : [...sorting, {columnId, direction:'asc'}]
      : nextDirection ? [{columnId, direction:nextDirection}] : [];
    if (controlledSortModel === undefined && controlledSort === undefined) setInternalSortModel(next);
    onSortModelChange?.(next);
    const primary = next[0] ?? null;
    if (primary?.columnId !== sort?.columnId || primary?.direction !== sort?.direction) onSortChange?.(primary);
    resetPageFor(query, next);
  };
  const toggleRow = (rowId: string) => {
    const next = new Set(selectedSet);
    if (next.has(rowId)) next.delete(rowId); else next.add(rowId);
    setSelected([...next]);
  };
  const togglePage = () => {
    const next = new Set(selectedSet);
    for (const rowId of selectableIds) { if (allOnPage) next.delete(rowId); else next.add(rowId); }
    setSelected([...next]);
  };
  const renderRow = (row:T, rowIndex:number, measure?: (element:HTMLTableRowElement | null) => void) => {
          const rowId = getRowId(row);
          const rowClickable = selectable && selectOnRowClick && (!isRowSelectable || isRowSelectable(row));
          return <TableRow key={rowId} ref={measure} data-index={virtualEnabled ? rowIndex : undefined} data-grid-row-id={rowId} aria-rowindex={virtualEnabled ? (paginated ? (page - 1) * size : 0) + rowIndex + headerRows + 1 : undefined} data-selected={selectable && selectedSet.has(rowId) || undefined} data-row-selectable={rowClickable || undefined} onClick={rowClickable ? event => {
            if (event.defaultPrevented || event.button !== 0) return;
            const target = event.target as Element;
            if (target.closest('button,a[href],input,select,textarea,label,summary,[role="button"],[role="link"],[role="checkbox"],[role="combobox"],[role="switch"],[role="slider"],[role="spinbutton"],[contenteditable]:not([contenteditable="false"]),[data-grid-ignore-row-click]')) return;
            const selection = event.currentTarget.ownerDocument.defaultView?.getSelection();
            if (selection && !selection.isCollapsed && (event.currentTarget.contains(selection.anchorNode) || event.currentTarget.contains(selection.focusNode))) return;
            toggleRow(rowId);
            event.currentTarget.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus({preventScroll:true});
          } : undefined}>
            {selectable && <TableCell className="idsDataGrid-selectCell"><Checkbox label={<span className="idsDataGrid-visuallyHidden">{text.selectRow(String(getRowLabel ? getRowLabel(row) : rowId))}</span>} checked={selectedSet.has(rowId)} disabled={!!isRowSelectable && !isRowSelectable(row)} onChange={() => toggleRow(rowId)} /></TableCell>}
            {visibleColumns.map(column => {
              const editValue = editing?.rowId === rowId && editing.columnId === column.id;
              const editable = !!onCellEdit && (typeof column.editable === 'function' ? column.editable(row) : !!column.editable);
              return <TableCell key={column.id} className={column.pinned === 'start' ? 'idsDataGrid-pinned' : undefined} style={cellStyle(column)}>{editValue ? <DataGridEditorNoticeContext.Provider value={refusal?.editing === editing ? text.unsavedEdit ?? '' : ''}><DataGridCellEditor ref={editorInput} value={String(column.accessor(row) ?? '')} label={column.header} type={column.editor} validate={column.validate ? value => column.validate!(value, row) : undefined} onCommit={value => finishEditing(row, column, value)} onCancel={() => finishEditing(row, column)} /></DataGridEditorNoticeContext.Provider> : <div className="idsDataGrid-cellContent"><span>{column.cell ? column.cell(row) : column.accessor(row) ?? <span className="idsDataGrid-emptyValue">—</span>}</span>{editable && <IconButton type="button" className="idsDataGrid-editButton" data-grid-edit={JSON.stringify([rowId,column.id])} label={text.editCell(String(getRowLabel ? getRowLabel(row) : rowId), column.header)} onClick={() => { if (!keepsDraft()) setEditing({rowId,columnId:column.id}); }}><Icon name="edit" /></IconButton>}</div>}</TableCell>;
            })}
          </TableRow>;

  };
  const columnCount = Math.max(1, visibleColumns.length + (selectable ? 1 : 0));
  const status = loading ? text.loading : hasError ? text.loadFailed : !rows.length ? emptyMessage : !count ? text.noResults : paginated ? text.pageRange((page - 1) * size + 1, Math.min(page * size, count), count) : text.itemCount(count);
  const footerStatus = <p className={footer === undefined ? 'idsDataGrid-status' : 'idsDataGrid-visuallyHidden'} id={`${id}-status`} role="status" aria-live="polite" aria-atomic="true">{status}{selectable && selectedSet.size > 0 ? ` · ${text.selectedCount(selectedSet.size)}` : ''}</p>;
  const footerContent = typeof footer === 'function' ? footer({
    totalCount: rows.length, filteredCount: count, selectedCount: selectable ? selectedSet.size : 0,
    filteredRows: blocked ? [] : filtered, pageRows: blocked ? [] : shownRows, selectedRows: footerSelectedRows,
    page, pageCount, pageSize: size, pagination: paginated, loading, hasError,
  }) : footer;
  const showFooter = footer === undefined || (footerContent != null && typeof footerContent !== 'boolean');

  const clearSelection = () => {
    setSelected([]);
    const target = root.current?.querySelector<HTMLElement>('thead input[type="checkbox"]:not(:disabled)')
      || root.current?.querySelector<HTMLElement>('.idsDataGrid-search input') || root.current;
    target?.focus({preventScroll:true});
  };

  // Secondary tools stay neutral so the title and data read first. A pressed toggle fills
  // with primary, which keeps its state at 3:1 or more against the toolbar in both themes.
  const toolbarItems: Record<DataGridToolbarItem, React.ReactNode> = {
    search: searchable && <TextField hideLabel size={toolbarSize} className="idsDataGrid-search" label={searchLabel} type="search" clearable={false} placeholder={text.searchPlaceholder} value={query} onChange={event => { if (!keepsDraft(true)) changeQuery(event.target.value); }} prefix={<Icon name="search" />} prefixDecorative action={query ? <button className="idsField-action" type="button" aria-label={text.clearSearch} onClick={event => { if (keepsDraft()) return; focusAfterReset(event.currentTarget); changeQuery(''); }}><Icon name="x" /></button> : undefined} />,
    selection: selectable && (selectedSet.size > 0 ? <div className="idsDataGrid-selection">
      <div className="idsDataGrid-selectionActions">
        {selectionActions}
        {enabledExportFormats.map(format=><Tooltip key={format} content={text.exportSelectedTooltip(format==='xlsx'?'Excel':'CSV')}><Button variant="ghost" iconOnly aria-label={text.exportSelected(format==='xlsx'?'Excel':'CSV')} disabled={blocked || exporting || nothingToExport} aria-busy={exporting || undefined} onClick={() => exportFile(format,rows.filter(row => selectedSet.has(getRowId(row))),dataGridFileName(exportFileName,format).replace(/\.(csv|xlsx)$/i,`-selected.${format}`))}><Icon name={format==='xlsx'?'excel':'download'} /></Button></Tooltip>)}
        <Tooltip content={text.clearSelection}><Button variant="ghost" iconOnly aria-label={text.clearSelection} onClick={clearSelection}><Icon name="x" /></Button></Tooltip>
      </div>
    </div> : <div className="idsDataGrid-selectionSpace" aria-hidden="true">
      {Array.from({length:enabledExportFormats.length + 1}, (_, index) => <span key={index} />)}
    </div>),
    columnFilters: showColumnFilterToggle && anyFilters && <Tooltip content={filtersEnabled ? text.hideColumnFilters : text.showColumnFilters}>
      <Button color={filtersEnabled ? 'primary' : 'secondary'} variant={filtersEnabled ? 'default' : 'outline'} iconOnly aria-label={text.columnFilters} aria-pressed={filtersEnabled} aria-controls={filterRowVisible ? `${id}-filters` : undefined} disabled={blocked} onClick={() => {
        if (keepsDraft()) return;
        setColumnFiltersEnabled(!filtersEnabled);
        if (filtersEnabled) { setFilters({}); resetPageFor(query, sorting, {}); }
      }}><Icon name="filter" /></Button>
    </Tooltip>,
    density: showDensityToggle && (controlledDensity === undefined || !!onDensityChange) && <Tooltip content={density === 'compact' ? text.useDefaultRows : text.useCompactRows}>
      <Button color={density === 'compact' ? 'primary' : 'secondary'} variant={density === 'compact' ? 'default' : 'outline'} iconOnly aria-label={text.compactRows} aria-pressed={density === 'compact'} disabled={blocked} onClick={() => setDensity(density === 'compact' ? 'default' : 'compact')}>
        <Icon name={density === 'compact' ? 'rows-compact' : 'rows-comfortable'} />
      </Button>
    </Tooltip>,
    columns: showColumnVisibility && columns.length > 1 && <Popover placement="bottom-end" trigger={<IconButton variant="outline" color="secondary" data-grid-columns="" label={text.visibleColumns} tooltip={text.visibleColumns}><Icon name="columns" /></IconButton>} label={text.visibleColumnsGroup(label)}>
      <ControlSizeContext.Provider value="md"><div className="idsControl idsDataGrid-columnOptions" data-size="md"><strong>{text.visibleColumnsTitle}</strong><p>{text.visibleColumnsHint}</p>{columns.map(column => {
        const checked = visibleColumns.some(item => item.id === column.id);
        return <Checkbox key={column.id} label={column.header} checked={checked} disabled={checked && visibleColumns.length === 1} onChange={() => changeHidden(checked ? [...hidden, column.id] : hidden.filter(value => value !== column.id))} />;
      })}
      {/* Only the column visibility changes: criteria, selection, page and resized widths stay.
          The button stays enabled so keyboard focus remains on it inside the popover. */}
      <Button className="idsDataGrid-columnReset" variant="outline" color="secondary" onClick={() => changeHidden(initialHidden)}>{text.resetColumns}</Button>
      </div></ControlSizeContext.Provider>
    </Popover>,
    export: <>{enabledExportFormats.map(format=><Tooltip key={format} content={text.exportAllTooltip(format==='xlsx'?'Excel':'CSV')}><Button color="secondary" variant="outline" iconOnly aria-label={text.exportAll(format==='xlsx'?'Excel':'CSV')} disabled={blocked || !count || exporting || nothingToExport} aria-busy={exporting || undefined} onClick={() => exportFile(format,filtered,dataGridFileName(exportFileName,format))}><Icon name={format==='xlsx'?'excel':'download'} /></Button></Tooltip>)}</>,
    resetFilters: activeFilters && <Button variant="ghost" onClick={event => { if (keepsDraft()) return; focusAfterReset(event.currentTarget); setFilters({}); resetPageFor(query, sorting, {}); }}>{text.resetFilters}</Button>,
    actions: toolbarActions != null && <div className="idsDataGrid-toolbarActions">{toolbarActions}</div>,
  };

  return <div {...dataAttributes(rest)} {...focusEvents} ref={root} id={rootId} className={gridClasses({ density, fillHeight, className })} tabIndex={-1} role="group" aria-label={label} data-density={density} data-virtualized={virtualEnabled || undefined} data-fill-height={fillHeight || undefined} data-pinning={pinningReleased ? 'released' : undefined}>
    <p className="idsDataGrid-visuallyHidden" id={`${id}-sort-help`}>{text.sortHelp}</p>
    <p className="idsDataGrid-visuallyHidden" id={`${id}-resize-help`}>{text.resizeHelp}</p>
    <div className="idsDataGrid-toolbar">
      <div className="idsDataGrid-heading"><strong>{label}</strong><span className={selectable && selectedSet.size > 0 ? 'idsDataGrid-selectionCount' : undefined}>{selectable && selectedSet.size > 0 ? text.selectedCount(selectedSet.size) : text.itemCount(rows.length)}</span></div>
      <div className="idsControl idsDataGrid-tools" data-size={toolbarSize}>
        <ControlSizeContext.Provider value={toolbarSize}>
          {resolveDataGridToolbarOrder(toolbarOrder).map(item => <React.Fragment key={item}>{toolbarItems[item]}</React.Fragment>)}
        </ControlSizeContext.Provider>
      </div>
      {hiddenFilters.length > 0 && <div className="idsDataGrid-hiddenFilters" role="group" aria-labelledby={`${id}-hidden-filters`}>
        <span id={`${id}-hidden-filters`}>{text.hiddenFilters}</span>
        {hiddenFilters.map(({column, text: value}) => <Chip key={column.id} size={toolbarSize} closable disabled={blocked} closeLabel={text.removeFilter(column.header, value)} onClose={event => removeHiddenFilter(column.id, event.currentTarget)}>{`${column.header} · ${value}`}</Chip>)}
      </div>}
      {resultScopeVisible && <div className="idsDataGrid-selectionScope" role="group" aria-label={text.selectionScope}>
        <p aria-live="polite">{allResultsSelected ? text.allResultsSelected(resultSelectableIds.length) : selectedInResults > selectedOnPage ? text.someResultsSelected(resultSelectableIds.length, selectedInResults) : text.pageSelected(selectedOnPage)}</p>
        <Button variant="ghost" size={toolbarSize} onClick={toggleResults}>{allResultsSelected ? text.clearResultSelection : text.selectAllResults(resultSelectableIds.length)}</Button>
      </div>}
      {exportError && <p className="idsDataGrid-exportError" role="alert">{exportError}</p>}
    </div>

    <div className="idsTable-viewport idsDataGrid-viewport" style={viewportMaxHeight === undefined ? undefined : {maxHeight:viewportMaxHeight}}>
    <TableContainer id={`${id}-scroll`} ref={scroll} className="idsDataGrid-scroll" label={text.table(label)} aria-busy={loading} style={{...(virtualEnabled ? {overflowAnchor:'none'} : {}), ...(pinnedWidth ? {'--_data-grid-pinned-width':`${pinnedWidth}px`} : {})} as React.CSSProperties}>
      <Table size={density === 'compact' ? 'sm' : 'md'} interactive aria-rowcount={virtualEnabled ? headerRows + (blocked || !count ? 1 : filtered.length) : undefined} aria-colcount={virtualEnabled ? columnCount : undefined} className="idsDataGrid-table" style={{width:visibleColumns.reduce((sum, column) => sum + columnWidth(column), selectable ? 52 : 0)}}>
        <caption className="idsDataGrid-visuallyHidden">{label}</caption>
        <colgroup>{selectable && <col className="idsDataGrid-selectColumn" />}{visibleColumns.map(column => <col key={column.id} style={{width:columnWidth(column)}} />)}</colgroup>
        <TableHeader ref={header}><TableRow aria-rowindex={virtualEnabled ? 1 : undefined}>
          {selectable && <TableHeaderCell scope="col" className="idsDataGrid-selectCell"><Checkbox label={<span className="idsDataGrid-visuallyHidden">{paginated ? text.selectPage : text.selectResults}</span>} checked={allOnPage} indeterminate={selectedOnPage > 0 && !allOnPage} disabled={blocked || !selectableIds.length} onChange={togglePage} /></TableHeaderCell>}
          {visibleColumns.map((column, columnIndex) => {
            const sortIndex = sorting.findIndex(item => item.columnId === column.id);
            const currentSort = sorting[sortIndex];
            return <TableHeaderCell key={column.id} scope="col" className={column.pinned === 'start' ? 'idsDataGrid-pinned' : undefined} style={cellStyle(column)} aria-sort={column.sortable === false || sortIndex > 0 ? undefined : currentSort ? currentSort.direction === 'asc' ? 'ascending' : 'descending' : 'none'}>
            {column.sortable === false ? column.header : <><button className="idsDataGrid-sort" type="button" disabled={blocked} aria-describedby={`${id}-sort-help ${id}-sort-${columnIndex}`} onClick={event => changeSort(column.id, event.shiftKey)}><span>{column.header}</span>{currentSort && <span className="idsDataGrid-sortIcon" aria-hidden="true"><Icon name={currentSort.direction === 'asc' ? 'arrow-up' : 'arrow-down'} />{sorting.length > 1 && <span className="idsDataGrid-sortPriority">{sortIndex + 1}</span>}</span>}</button><span className="idsDataGrid-visuallyHidden" id={`${id}-sort-${columnIndex}`}>{currentSort ? text.sortState(sortIndex + 1, currentSort.direction === 'asc') : text.unsorted}</span></>}
            {column.resizable !== false && <span className="idsDataGrid-resize" role="separator" aria-label={text.columnWidth(column.header)} aria-orientation="vertical" aria-valuenow={columnWidth(column)} aria-valuemin={widthBounds(column).min} aria-valuemax={widthBounds(column).max} aria-describedby={`${id}-resize-help`} title={text.resizeHint} tabIndex={0} onDoubleClick={() => resetWidth(column)} onKeyDown={event => {
              if (event.key === 'Enter') {
                event.preventDefault(); event.stopPropagation(); resetWidth(column); return;
              }
              const step = event.shiftKey ? 1 : 10;
              if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
                event.preventDefault(); event.stopPropagation();
                const startWidth = columnWidth(column);
                const bounds = widthBounds(column);
                const width = event.key === 'Home' ? bounds.min : event.key === 'End' ? bounds.max : startWidth + (event.key === 'ArrowLeft' ? -step : step);
                commitResizes(resizeDataGridColumn(committedResizes, column, startWidth, width, widthsBefore(columnIndex)));
              }
            }} onPointerDown={event => {
              if (event.button !== 0) return;
              event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture?.(event.pointerId);
              drag.current = {
                id:column.id, startX:event.clientX, startWidth:columnWidth(column), resizes:committedResizes, next:committedResizes,
                leadingWidths:widthsBefore(columnIndex),
                direction:event.currentTarget.ownerDocument.defaultView?.getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1,
              };
            }} onPointerMove={event => {
              const start = drag.current;
              if (start?.id !== column.id) return;
              const width = start.startWidth + (event.clientX - start.startX) * start.direction;
              start.next = resizeDataGridColumn(start.resizes, column, start.startWidth, width, start.leadingWidths);
              setDraggedResizes(start.next);
            }} onPointerUp={event => { endDrag(); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={endDrag} onLostPointerCapture={endDrag} />}
          </TableHeaderCell>; })}
        </TableRow>{filterRowVisible && <TableRow id={`${id}-filters`} className="idsControl idsDataGrid-filterRow" data-size={toolbarSize} aria-rowindex={virtualEnabled ? 2 : undefined}>{selectable && <TableCell className="idsDataGrid-selectCell" />}{visibleColumns.map(column => {
          const filter = filters[column.id];
          const numericFilter = typeof filter === 'object' && filter !== null && !Array.isArray(filter) ? filter : undefined;
          return <TableCell key={column.id} className={column.pinned === 'start' ? 'idsDataGrid-pinned' : undefined} style={cellStyle(column)}>{column.filter === 'text' ? <input className="idsField-input" aria-label={text.filter(column.header)} placeholder={text.filterContains} value={typeof filter === 'string' ? filter : ''} onChange={event => changeFilter(column.id, event.target.value, true)} /> : column.filter === 'select' ? <Select hideLabel size={toolbarSize} label={text.filter(column.header)} placeholder={text.filterAll} popupStrategy="fixed" value={typeof filter === 'string' && filter ? `option:${filter}` : 'all'} onValueChange={value => changeFilter(column.id, value === 'all' ? '' : value.slice(7))} options={[{value:'all',label:text.filterAll}, ...(column.filterOptions || []).map(option => ({...option,value:`option:${option.value}`}))]} /> : column.filter === 'multi-select' ? <MultiSelect key={refusal?.count} hideLabel size={toolbarSize} searchable maxVisibleLabels={1} label={text.filter(column.header)} placeholder={text.filterAll} popupStrategy="fixed" value={Array.isArray(filter) ? filter.map(value => `option:${value}`) : []} onValueChange={values => changeFilter(column.id, values.map(value => value.slice(7)))} options={(column.filterOptions || []).map(option => ({...option,value:`option:${option.value}`}))} /> : column.filter === 'number' ? <div className="idsDataGrid-numberFilter"><input className="idsField-input" type="number" step="any" aria-label={text.filterMin(column.header)} placeholder={text.minPlaceholder} value={numericFilter?.min ?? ''} onChange={event => changeFilter(column.id, {...numericFilter, min:event.target.value}, true)} /><span aria-hidden="true">–</span><input className="idsField-input" type="number" step="any" aria-label={text.filterMax(column.header)} placeholder={text.maxPlaceholder} value={numericFilter?.max ?? ''} onChange={event => changeFilter(column.id, {...numericFilter, max:event.target.value}, true)} /></div> : null}</TableCell>;
        })}</TableRow>}</TableHeader>
        <DataGridBody enabled={virtualEnabled && !blocked && count > 0}
          rows={shownRows} getRowId={getRowId} scrollRef={scroll} headerRef={header} prepareScrollRef={prepareScroll}
          keepRowIds={keepRowIds} options={typeof virtualized === 'object' ? virtualized : undefined}
          density={density} headerRows={headerRows} maxHeight={virtualMaxHeight}
          resetKey={JSON.stringify([criteria, paginated ? page : 'all', virtualEnabled && [blocked, headerRows], scrollResetKey])}
          measureKey={JSON.stringify([density, resolvedWidths, visibleColumns.map(column => column.id), headerRows])}
          columnCount={columnCount} renderRow={renderRow} onFocusCapture={event => {
          const row = (event.target as HTMLElement).closest<HTMLTableRowElement>('tr[data-grid-row-id]');
          if (row?.dataset.gridRowId) setFocusedRowId(row.dataset.gridRowId);
        }} onBlurCapture={event => {
          if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget as Node)) setFocusedRowId(null);
        }} emptyContent={blocked || !count ? <TableRow key="state" aria-rowindex={virtualEnabled ? headerRows + 1 : undefined}><TableCell className="idsDataGrid-stateCell" colSpan={Math.max(1, visibleColumns.length + (selectable ? 1 : 0))}>
          <div className="idsDataGrid-state" style={{width:viewportWidth ?? '100%'}}>{loading ? <><DecorativeRing /><p>{text.loading}</p></> : hasError ? <><p>{error}</p>{onRetry && <Button variant="outline" onClick={onRetry}>{text.retry}</Button>}</> : rows.length && (needle || activeFilters) ? <><Icon name="search" /><strong>{text.noResults}</strong><p>{text.noResultsHint}</p><Button variant="outline" onClick={event => { focusAfterReset(event.currentTarget); setQuery(''); setFilters({}); resetPageFor('', sorting, {}); }}>{text.resetConditions}</Button></> : <><Icon name="grid" /><p>{emptyMessage}</p></>}</div>
        </TableCell></TableRow> : undefined} />
      </Table>
    </TableContainer>
    <TableScrollbars enabled={!blocked && count > 0} headerRef={header} scrollRef={scroll} prepareScrollRef={prepareScroll} viewportWidth={viewportWidth} controls={`${id}-scroll`} label={label} />
    </div>
    {footer !== undefined && footerStatus}
    {showFooter && <div className={`idsDataGrid-footer${footer === undefined ? '' : ' idsDataGrid-customFooter'}`}>
      {footer === undefined ? <>{footerStatus}
      {paginated && <div className="idsDataGrid-pageTools"><div className="idsDataGrid-pageSize"><Select size="md" label={text.rowsPerPage} value={String(size)} disabled={blocked} popupStrategy="fixed" onValueChange={value => { if (keepsDraft()) return; setPageSize(Number(value)); resetPageFor(query, sorting, filters, Number(value)); }} options={sizes.map(value => ({value:String(value),label:text.pageSize(value)}))} /></div>
        {!blocked && <Pagination page={page} pageCount={pageCount} onPageChange={next => { if (!keepsDraft()) setPage(next); }} aria-label={text.pagination(label)} />}
      </div>}</> : footerContent}
    </div>}
  </div>;
}) as <T>(
  props: DataGridProps<T> & React.RefAttributes<HTMLDivElement>
) => React.ReactElement | null;
