import * as React from 'react';
import { cva } from 'class-variance-authority';
import { feedbackIcons } from '../../shared/status-icons';
import { ControlSizeContext } from '../../shared/control-size';
import { Button } from '../button/Button';
import { Chip } from '../chip/Chip';
import { IconButton } from '../icon-button/IconButton';
import { Checkbox } from '../selection';
import { ColumnsIcon, DownloadIcon, ExcelIcon, FilterIcon, GridIcon, RowsComfortableIcon, RowsCompactIcon, SearchIcon, XIcon } from '../../icons';
import { Pagination } from '../pagination/Pagination';
import { DecorativeRing } from '../spinner/SpinnerRing';
import { TableCell, TableContainer, TableRow } from '../table/Table';
import { TextField } from '../text-field/TextField';
import { DropdownMenu, DropdownMenuItem } from '../dropdown-menu/DropdownMenu';
import { Popover } from '../popover/Popover';
import { Tooltip } from '../tooltip/Tooltip';
import { Select } from '../select/Select';
import { downloadDataGridCsv } from './DataGridTools';
import { DataGridTruncatedCell } from './DataGridTruncatedCell';
import { downloadDataGridXlsx } from './data-grid-xlsx-download';
import { dataGridFileName, isDataGridColumnExported, type DataGridExportFormat } from './data-grid-file';
import { DataGridBody, defaultVirtualHeight, virtualRowEstimate } from './data-grid-virtual';
import { TableScrollbars } from '../table/TableScrollbars';
import { useDataGridMessages } from '../locale/data-grid-messages';
import { dataAttributes, focusWithin } from '../../shared/forwarded-props';
import { searchKey } from '../../shared/search-key';
import { useFocusAfterReset } from '../../shared/use-focus-after-reset';
import { renderDataGridCard, renderDataGridCardBar, renderDataGridCardGroup, renderDataGridCardSummary } from './DataGridCards';
import { renderDataGridFilter, renderDataGridGroupRow, renderDataGridGroupTitle, renderDataGridSummary, renderDataGridTable, renderDataGridTableRow, type DataGridTableCells } from './DataGridTable';
import { planDataGridSpans, spansDataGridCells, type DataGridRowBlock } from './data-grid-cell-spans';
import { cellText, filterNumberText } from './data-grid-cell-value';
import { moveDataGridColumn, orderDataGridColumns, resolveDataGridColumnOrder, useDataGridColumnLayout, visibleDataGridColumns } from './data-grid-column-layout';
import { dataGridGroupTitle, nameDataGridColumns, resolveDataGridGroupPaths, resolveDataGridHeaderRows } from './data-grid-column-groups';
import { DataGridColumnMenu, dataGridPins, resolveDataGridMenuItems, sortDataGridColumn, useDataGridMenuFocus, type DataGridPins } from './data-grid-column-menu';
import { useDataGridColumnMove } from './data-grid-column-move';
import { DataGridColumnWindow, type DataGridFocusArea } from './data-grid-column-window';
import { useDataGridEditing } from './data-grid-editing';
import { DataGridLayoutFocus } from './data-grid-layout-focus';
import { dataGridGroupKey, dataGridItemKey, groupDataGridRows, listDataGridItems, type DataGridItem } from './data-grid-row-groups';
import { dataGridFilterText, filterDataGridRows, hasDataGridFilter, resolveDataGridPage, resolveDataGridPageSize, resolveDataGridSorting, sliceDataGridPage, sortDataGridRows } from './data-grid-rows';
import { useDataGridSelection } from './data-grid-selection';
import { nextDataGridRequest } from './data-grid-server';
import { describeDataGridGroups, summarizeDataGridRows } from './data-grid-totals';
import { resolveDataGridToolbarOrder, type DataGridToolbarItem } from './data-grid-toolbar';
import type { DataGridColumn, DataGridColumnGroup, DataGridFilters, DataGridProps, DataGridSort, DataGridSortModel } from './data-grid-types';
import { joinClass, type DataGridView, type MeasureDataGridRow } from './data-grid-view';
import { useDataGridStorage } from './data-grid-storage';
import { pinDataGridColumns } from './data-grid-view-settings';
import { useDataGridFocusedRow, useDataGridRetryFocus, useDataGridSections, useDataGridViewport } from './data-grid-viewport';
export type { DataGridAggregate, DataGridAggregateContext, DataGridColumnGroup, DataGridColumnMenuItem, DataGridRowGroup, DataGridRowGrouping, DataGridRowGroupValues, DataGridSummaryRow } from './data-grid-types';
export { clearDataGridStorage } from './data-grid-storage';
export type { DataGridColumnVirtualizationOptions } from './data-grid-column-window';
export type { DataGridCellEdit, DataGridCellSaveResult, DataGridClassNames, DataGridColumn, DataGridEditorOption, DataGridEditorProps, DataGridExternalConditions, DataGridFilters, DataGridFooterContext, DataGridNumberOptions, DataGridPersistKey, DataGridProps, DataGridSort, DataGridSortModel } from './data-grid-types';
export { isSameDataGridView, normalizeDataGridView, pinDataGridColumns, type DataGridViewSettings } from './data-grid-view-settings';
export type { DataGridServerOptions, DataGridServerRequest } from './data-grid-server';
export type { DataGridVirtualizationOptions } from './data-grid-virtual';
export type { DataGridSlots, DataGridToolbarProps, DataGridEmptyStateProps, DataGridPaginationProps } from './data-grid-slots';
export type { DataGridToolbarItem } from './data-grid-toolbar';
export type { DataGridExportFormat } from './data-grid-file';

type Conditions = {query: string; filters: DataGridFilters; sortModel: DataGridSort[]; pageSize: number};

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
const noGroups: readonly DataGridColumnGroup[] = [], noSummary: readonly [] = [];
const formatName = (format: DataGridExportFormat) => format === 'xlsx' ? 'Excel' : 'CSV';
/** Identifies the criteria of a result, so a change of any of them returns to the first page. */
const criteriaKey = (needle: string, sorting: DataGridSortModel, filters: DataGridFilters, size: number) =>
  JSON.stringify([needle, sorting.map(({ columnId, direction }) => [columnId, direction]), filters, size]);
const gridClasses = cva('idsDataGrid-root', {
  variants: {
    density: { default: 'idsDataGrid-default', compact: 'idsDataGrid-compact' },
    fillHeight: { true: 'idsDataGrid-fillHeight' },
    showSideBorders: { true: 'idsDataGrid-sideBorders' },
  },
});
// forwardRef drops type parameters, so the casts keep the grids generic over their row type.
const DataGridCore = React.forwardRef(function DataGridCore<T>({
  id: rootId, label, hideLabel = false, rows, server, columns:givenColumns, getRowId, getRowLabel,
  selectable = false, selectOnRowClick = true, isRowSelectable, selectedRowIds, defaultSelectedRowIds = [], onSelectedRowIdsChange, showSelectAllResults = false, selectionActions, toolbarActions,
  toolbarSize = 'sm', toolbarOrder,
  searchable = true, searchLabel: searchLabelProp, query: controlledQuery, defaultQuery = '', onQueryChange,
  filters: controlledFilters, defaultFilters = {}, onFiltersChange,
  sort: controlledSort, defaultSort = null, onSortChange,
  sortModel: controlledSortModel, defaultSortModel, onSortModelChange,
  page: controlledPage, defaultPage = 1, onPageChange,
  pageSize: controlledPageSize, defaultPageSize = 10, onPageSizeChange, pageSizeOptions = [5, 10, 20, 50],
  density: controlledDensity, defaultDensity = 'default', onDensityChange, showDensityToggle = true, showColumnDividers = false, showSideBorders = false, showColumnFilterToggle = false, showColumnVisibility = true,
  hiddenColumnIds, defaultHiddenColumnIds = [], onHiddenColumnIdsChange, columnOrder, defaultColumnOrder = [], onColumnOrderChange, reorderable = false, columnWidths, defaultColumnWidths, onColumnWidthsChange,
  loading = false, error, onRetry, externalConditions, emptyMessage: emptyMessageProp, maxHeight, fillHeight = false, cardBreakpoint, scrollResetKey, className, classNames = {},
  exportable = false, exportFileName = 'data-grid.csv', exportFormats = ['csv'], exportColumns = 'visible', onCellEdit, onCellSave, editOnTab,
  columnGroups = noGroups, columnMenu = false, pinnedColumns, onPinnedColumnsChange, virtualizedColumns = false,
  rowGrouping, collapsedGroupIds, defaultCollapsedGroupIds = [], onCollapsedGroupIdsChange, summaryRows = noSummary, stickySummary = false,
  virtualized = false, pagination, slots: overrides, footer, onFocus, onBlur, ...rest
}: DataGridProps<T>, ref: React.ForwardedRef<HTMLDivElement>) {
  const text = useDataGridMessages();
  const searchLabel = searchLabelProp ?? text.search;
  const { toolbar: Toolbar, emptyState: EmptyState, pagination: PageNavigation } = overrides ?? {};
  const emptyMessage = emptyMessageProp ?? text.empty;
  const id = React.useId();
  const root = React.useRef<HTMLDivElement>(null), scroll = React.useRef<HTMLDivElement>(null);
  const header = React.useRef<HTMLTableSectionElement>(null);
  const prepareScroll = React.useRef<((offset:number) => void) | null>(null), prepareColumns = React.useRef<((offset:number) => void) | null>(null);
  const remeasure = React.useRef<(() => void) | null>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const [density, setDensity] = useGridValue(controlledDensity, defaultDensity, onDensityChange);
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState('');
  const focusEvents = focusWithin({ onFocus, onBlur });
  // A reset hides the button that was pressed. Continue where the next criterion is
  // entered: the search field, else the first column filter, else the table itself.
  const focusAfterReset = useFocusAfterReset(() => root.current?.querySelector<HTMLElement>('.idsDataGrid-search input')
    ?? root.current?.querySelector<HTMLElement>(':is(.idsDataGrid-filterRow, .idsDataGrid-cardFilters) :is(input, button):not(:disabled)')
    ?? scroll.current ?? root.current);

  // Columns carry their pinning and the titles of their groups from here on, so every control names and places them alike.
  const [initialPins] = React.useState(() => dataGridPins(givenColumns));
  const [internalPins, setInternalPins] = React.useState<DataGridPins | null>(null);
  const pins = pinnedColumns ?? internalPins;
  // Compared by content, so an app may write both of them inline without its rows being sorted again.
  const pinKey = pins && JSON.stringify(pins), groupKey = JSON.stringify(columnGroups);
  const groupPaths = React.useMemo(() => resolveDataGridGroupPaths(columnGroups), [groupKey]);
  const headerTexts = React.useMemo(() => new Map(givenColumns.map(column => [column.id, column.header])), [givenColumns]);
  const columns = React.useMemo(() => nameDataGridColumns(pins ? pinDataGridColumns(givenColumns, pins) : givenColumns, groupPaths), [givenColumns, pinKey, groupPaths]);

  // Criteria. The server request replaces every separate control of them.
  const request = server?.request;
  const [query, setQuery] = useGridValue(request?.query ?? controlledQuery, defaultQuery, onQueryChange);
  const [internalSortModel, setInternalSortModel] = React.useState<DataGridSortModel>(() => defaultSortModel ?? (defaultSort ? [defaultSort] : []));
  const requestedSortModel = React.useMemo(() => request?.sortModel ?? controlledSortModel ?? (controlledSort !== undefined ? controlledSort ? [controlledSort] : [] : internalSortModel), [request?.sortModel, controlledSortModel, controlledSort, internalSortModel]);
  const sorting = React.useMemo(() => resolveDataGridSorting(requestedSortModel, columns), [requestedSortModel, columns]);
  const sort = sorting[0] ?? null;
  const [filters, setFilters] = useGridValue<DataGridFilters>(request?.filters ?? controlledFilters, defaultFilters, onFiltersChange);
  const [columnFiltersEnabled, setColumnFiltersEnabled] = React.useState(false);
  const [cardFiltersOpen, setCardFiltersOpen] = React.useState(false);
  // The server has already applied its filters, so the inputs that hold them must be reachable.
  if (request && showColumnFilterToggle && !columnFiltersEnabled && columns.some(column => column.filter && hasDataGridFilter(request.filters[column.id]))) setColumnFiltersEnabled(true);
  const filtersEnabled = !showColumnFilterToggle || columnFiltersEnabled;
  const appliedFilters = React.useMemo(()=>filtersEnabled ? filters : {},[filtersEnabled,filters]);
  const [requestedPage, setPage] = useGridValue(request?.page ?? controlledPage, defaultPage, onPageChange);
  const [requestedPageSize, setPageSize] = useGridValue(request?.pageSize ?? controlledPageSize, defaultPageSize, onPageSizeChange);
  const virtualEnabled = virtualized !== false;
  const paginated = pagination ?? (!!server || !virtualEnabled);
  const size = resolveDataGridPageSize(requestedPageSize);
  const needle = searchable || request ? searchKey(query) : '';
  const criteria = criteriaKey(needle, sorting, appliedFilters, size);
  const previousCriteria = React.useRef(criteria);
  const eventResetCriteria = React.useRef<string | null>(null);
  const criteriaChanged = previousCriteria.current !== criteria;

  // Rows
  const remote = !!server;
  const matching = React.useMemo(() => remote ? rows : sortDataGridRows(filterDataGridRows(rows, columns, needle, appliedFilters), columns, sorting), [remote, rows, columns, needle, appliedFilters, sorting]);
  // Groups are formed before the page is cut, so the rows of one stay together on the pages they cover.
  const grouped = React.useMemo(() => rowGrouping && groupDataGridRows(matching, columns, rowGrouping), [matching, columns, rowGrouping]);
  const filtered = grouped?.rows ?? matching;
  /** Rows of every page. Only the server knows them all when it sends one page. */
  const total = server ? Number.isFinite(server.rowCount) ? Math.max(0, Math.floor(server.rowCount)) : 0 : filtered.length;
  const hasError = error !== undefined && error !== null && error !== false;
  const blocked = loading || hasError;
  const { page, pageCount } = resolveDataGridPage(criteriaChanged && !request && controlledPage === undefined ? 1 : requestedPage, total, size, paginated);
  const shownRows = React.useMemo(() => paginated && !remote ? sliceDataGridPage(filtered, page, size) : filtered, [paginated, remote, filtered, page, size]);
  const [collapsed, setCollapsed] = useGridValue<readonly string[]>(collapsedGroupIds, defaultCollapsedGroupIds, ids => onCollapsedGroupIdsChange?.([...ids]));
  const shownPaths = React.useMemo(() => grouped && (paginated && !remote ? sliceDataGridPage(grouped.paths, page, size) : grouped.paths), [grouped, paginated, remote, page, size]);
  /** The lines of the page: its rows, and the titles of their groups. */
  const items = React.useMemo(() => listDataGridItems(shownRows, getRowId, shownPaths, new Set(collapsed)), [shownRows, getRowId, shownPaths, collapsed]);
  const listedRows = React.useMemo(() => shownPaths ? items.flatMap(item => item.group ? [] : [item.row]) : shownRows, [items, shownPaths, shownRows]);
  const listedKeys = React.useMemo(() => new Set(items.map(dataGridItemKey)), [items]);
  const count = blocked ? 0 : total, hasRows = !blocked && shownRows.length > 0;
  // The page is gone and the last one is being requested, so an empty result would be wrong.
  const waiting = loading || (remote && !blocked && !hasRows && count > 0 && requestedPage > pageCount);
  // The server answers new criteria while the previous request runs or after it failed.
  const disabled = blocked && !remote;
  const startRetry = useDataGridRetryFocus(root, scroll, loading, hasError);

  // Columns
  // Restoring the default columns returns to the hidden IDs and the order given on the first render.
  const [initialHidden] = React.useState<readonly string[]>(() => [...defaultHiddenColumnIds]);
  const [hidden, setHidden] = useGridValue(hiddenColumnIds, initialHidden, ids => onHiddenColumnIdsChange?.([...ids]));
  const [initialOrder] = React.useState<readonly string[]>(() => [...defaultColumnOrder]);
  const [savedOrder, setOrder] = useGridValue(columnOrder, initialOrder, ids => onColumnOrderChange?.([...ids]));
  const [fullOrder, orderedColumns] = React.useMemo(() => {
    const ids = resolveDataGridColumnOrder(columns.map(column => column.id), savedOrder);
    const ranks = new Map(ids.map((id, index) => [id, index]));
    return [ids, [...columns].sort((a, b) => ranks.get(a.id)! - ranks.get(b.id)!)];
  }, [columns, savedOrder]);
  const visibleColumns = React.useMemo(() => visibleDataGridColumns(columns, hidden, orderedColumns), [columns, hidden, orderedColumns]);
  const visibleIds = visibleColumns.map(column => column.id);
  const [viewportWidth, narrow, compactTools] = useDataGridViewport(root, scroll, cardBreakpoint, scrollResetKey);
  const layout = useDataGridColumnLayout(visibleColumns, selectable, viewportWidth, columnWidths, defaultColumnWidths, onColumnWidthsChange);
  const columnCount = Math.max(1, visibleColumns.length + (selectable ? 1 : 0));

  const requestPage = (next: number) => server ? server.onRequestChange({...server.request, page:next}) : setPage(next);
  // Reflect page clamping in the uncontrolled state and notify controlled owners once.
  const clampRequest = React.useRef('');
  React.useEffect(() => {
    const changed = previousCriteria.current !== criteria;
    previousCriteria.current = criteria;
    const alreadyRequested = changed && eventResetCriteria.current === criteria;
    eventResetCriteria.current = null;
    // Rows are missing while loading or after an error. Check the page once they arrive.
    // The app resets the page of a request itself, and no count is known before the first answer.
    if (!paginated || (blocked && (remote || !changed)) || (remote && !total)) return;
    const nextPage = changed && !remote ? 1 : page;
    if (requestedPage === nextPage) { clampRequest.current = ''; return; }
    const key = `${criteria}:${requestedPage}:${nextPage}`;
    if (clampRequest.current !== key) { clampRequest.current = key; if (!alreadyRequested) requestPage(nextPage); }
  });

  const rowLabel = (row: T) => String(getRowLabel ? getRowLabel(row) : getRowId(row));
  const { editing, cards, keepsDraft, refusalCount, renderEditor, renderEditButton, saveMessage } = useDataGridEditing(root, scroll, {getRowId, rowLabel, onCellEdit, onCellSave, narrow, text, editOnTab, rows:listedRows, columns:visibleColumns});
  const [focusedRowId, focusCapture, leaveRow] = useDataGridFocusedRow(root, scroll, listedKeys, blocked, dataGridGroupKey, rowId => {
    // The outermost collapsed group is the only one of its groups whose title is still shown.
    const index = shownPaths ? shownRows.findIndex(row => getRowId(row) === rowId) : -1;
    const group = shownPaths?.[index]?.find(item => collapsed.includes(item.id));
    return group && [...root.current?.querySelectorAll<HTMLElement>('[data-grid-group-toggle]') ?? []].find(element => element.dataset.gridGroupToggle === group.id);
  });
  const keepRowIds = React.useMemo(() => [...new Set([editing?.rowId, focusedRowId].filter((value): value is string => value != null))], [editing?.rowId, focusedRowId]);

  const columnMove = useDataGridColumnMove(reorderable && !cards, scroll, visibleColumns, text, (...move) => setOrder(moveDataGridColumn(fullOrder, ...move)), layout.places);
  const [menuColumnId, focusFromMenu] = useDataGridMenuFocus(root, scroll, visibleIds);

  // Selection
  const [selected, setSelected] = useGridValue<readonly string[]>(selectedRowIds, defaultSelectedRowIds, values => onSelectedRowIdsChange?.([...values]));
  const { selectedSet, clearSelection, selectedOnPage, rowProps, checkbox, selectAll, scope } = useDataGridSelection(root, {
    rows, filteredRows:filtered, shownRows, listedRows, getRowId, rowLabel, isRowSelectable, selected, setSelected, selectable, selectOnRowClick,
    offersResults:selectable && showSelectAllResults && paginated && !blocked && !remote, remote, paginated, cards, blocked, toolbarSize, text,
  });
  const selectedCount = selectable ? selectedSet.size : 0;
  const usesSelectedRows = typeof footer === 'function' || summaryRows.some(row => row.scope === 'selected');
  const footerSelectedRows = React.useMemo(() => usesSelectedRows && selectedCount
    ? rows.filter(row => selectedSet.has(getRowId(row))) : [], [usesSelectedRows, selectedCount, selectedSet, rows, getRowId]);

  const virtualMaxHeight = typeof maxHeight === 'number'
    ? Number.isFinite(maxHeight) && maxHeight > 0 ? maxHeight : defaultVirtualHeight
    : typeof maxHeight === 'string' && maxHeight.trim() && !/^(none|initial|inherit|unset|revert|revert-layer)$/i.test(maxHeight.trim()) ? maxHeight : defaultVirtualHeight;
  const viewportMaxHeight = virtualEnabled && (!fillHeight || maxHeight !== undefined) ? virtualMaxHeight : maxHeight;
  const virtualOptions = typeof virtualized === 'object' ? virtualized : undefined;
  // A virtual grid that fills its parent starts from the default height instead of its rows.
  // It still grows and shrinks to a parent with a height, but without one the rows would
  // stretch the viewport until every row is on screen and rendered.
  const viewportBasis = virtualEnabled && fillHeight && maxHeight === undefined
    && items.length * virtualRowEstimate(virtualOptions, density, cards) > defaultVirtualHeight ? defaultVirtualHeight : undefined;
  const sizes = [...new Set([...pageSizeOptions.filter(value => Number.isInteger(value) && value > 0), size])].sort((a, b) => a - b);
  const anyFilters = columns.some(column => column.filter);
  const activeFilters = columns.some(column => column.filter && hasDataGridFilter(appliedFilters[column.id]));
  // Cards have no header row for the inputs, so a button opens them above the cards.
  const filterRowVisible = anyFilters && filtersEnabled && (!cards || showColumnFilterToggle || cardFiltersOpen);
  // Criteria without a visible input stay in effect; summarize them so they can be reviewed and removed one at a time.
  const hiddenFilters = orderedColumns.flatMap(column => {
    const value = filterRowVisible && visibleColumns.includes(column) ? '' : dataGridFilterText(column, appliedFilters[column.id], text, bound => filterNumberText(column, bound));
    return value ? [{column, text: value}] : [];
  });
  const headerCells = React.useMemo(() => resolveDataGridHeaderRows(layout.places, groupPaths), [layout.places, groupPaths]);
  const headerRows = headerCells.length + (filterRowVisible ? 1 : 0);

  /** Every change of the criteria by the user. Any of them returns to the first page. */
  const changeConditions = (next: Partial<Conditions>) => {
    if (server) {
      const nextRequest = nextDataGridRequest(server.request, next);
      if (nextRequest) server.onRequestChange(nextRequest);
      return;
    }
    if (next.query !== undefined) setQuery(next.query);
    if (next.filters) setFilters(next.filters);
    if (next.sortModel) {
      if (controlledSortModel === undefined && controlledSort === undefined) setInternalSortModel(next.sortModel);
      onSortModelChange?.(next.sortModel);
      const primary = next.sortModel[0] ?? null;
      if (primary?.columnId !== sort?.columnId || primary?.direction !== sort?.direction) onSortChange?.(primary);
    }
    if (next.pageSize) setPageSize(next.pageSize);
    if (!paginated) return;
    eventResetCriteria.current = criteriaKey(
      next.query === undefined ? needle : searchable ? searchKey(next.query) : '', next.sortModel ?? sorting,
      next.filters && filtersEnabled ? next.filters : appliedFilters, next.pageSize ?? size,
    );
    setPage(1);
  };
  const changeHidden = (next: readonly string[]) => {
    if (next.length === hidden.length && next.every(value => hidden.includes(value))) return;
    if (editing && next.includes(editing.columnId) && keepsDraft()) return;
    setHidden(next);
  };
  /** Without a callback the grid keeps the pins itself. With only the callback the app applies them to its columns. */
  const changePins = (next: Record<string, 'start' | 'end'>) => {
    if (!pinnedColumns && !onPinnedColumnsChange) setInternalPins(next);
    onPinnedColumnsChange?.(next);
  };
  const currentPins = {...pinnedColumns ?? dataGridPins(columns)};
  const pinColumn = (columnId: string, edge: 'start' | 'end' | null) => {
    if (keepsDraft()) return;
    const next = {...currentPins};
    if (edge) next[columnId] = edge; else delete next[columnId];
    changePins(next);
    focusFromMenu({columnId, target:'menu', neighbors:[]});
  };
  const resetColumns = () => {
    changeHidden(initialHidden);
    if ((pinnedColumns || onPinnedColumnsChange || internalPins) && JSON.stringify(Object.entries(currentPins).sort()) !== JSON.stringify(Object.entries(initialPins).sort())) changePins(initialPins);
    if (reorderable && JSON.stringify(savedOrder) !== JSON.stringify(initialOrder)) setOrder(initialOrder);
  };
  const enabledExportFormats=exportable?[...new Set(exportFormats.filter(format=>format==='csv'||format==='xlsx'))]:[];
  const fileColumns = exportColumns === 'all' ? orderDataGridColumns(orderedColumns) : visibleColumns;
  const exportFile = async (format: DataGridExportFormat, selectedOnly: boolean) => {
    const name = dataGridFileName(exportFileName, format);
    const options = {
      rows: selectedOnly ? rows.filter(row => selectedSet.has(getRowId(row))) : filtered, columns: fileColumns, messages: text,
      fileName: selectedOnly ? name.replace(/\.(csv|xlsx)$/i, `-selected.${format}`) : name,
    };
    setExportError('');
    setExporting(true);
    try {
      await (format === 'xlsx' ? downloadDataGridXlsx({...options, sheetName: text.sheetName}) : downloadDataGridCsv(options));
    } catch {
      setExportError(text.exportFailed(formatName(format)));
    } finally {
      setExporting(false);
    }
  };
  const changeFilter = (columnId: string, next: DataGridFilters[string], typing = false) => {
    if (keepsDraft(typing)) return;
    changeConditions({filters:{...filters, [columnId]:next}});
  };
  const removeHiddenFilter = (columnId: string, button: HTMLElement) => {
    if (keepsDraft()) return;
    const nextFilters = {...filters};
    delete nextFilters[columnId];
    // Keep keyboard users in the summary, or return them to the column menu that hid the column.
    const chips = [...(button.closest('.idsDataGrid-hiddenFilters')?.querySelectorAll<HTMLButtonElement>('[data-ids-remove-filter]') || [])];
    const index = chips.indexOf(button as HTMLButtonElement);
    const target = chips[index + 1] || chips[index - 1]
      || root.current?.querySelector<HTMLElement>(`.idsDataGrid-tools [${cards ? 'data-grid-filters' : 'data-grid-columns'}]`) || root.current;
    changeConditions({filters:nextFilters});
    target?.focus({preventScroll:true});
  };
  /** The value of a column with its edit button, or the editor in its place. */
  const renderValue = (row: T, column: DataGridColumn<T>) => {
    const editor = renderEditor(row, column);
    if (editor) return editor;
    const value = column.cell ? column.cell(row) : cellText(column, row) ?? <span className="idsDataGrid-emptyValue">—</span>;
    const format = column.conditionalFormat?.(row);
    const content = format ? (
      <Chip size="sm" color={format.tone}>
        {React.createElement(feedbackIcons[format.tone], { size: 14, 'aria-hidden': true })}
        <span>{value} · {format.label}</span>
      </Chip>
    ) : value;
    const editButton = renderEditButton(row, column);
    // A card has room for the whole value.
    return column.truncate && !cards ? <DataGridTruncatedCell columnId={column.id} action={editButton}>{content}</DataGridTruncatedCell> : <div className="idsDataGrid-cellContent" data-grid-column-id={column.id}><span>{content}</span>{editButton}</div>;
  };
  const position = (rowIndex: number) => (paginated ? (page - 1) * size : 0) + rowIndex + 1;
  /** Position of a line for assistive technology, which counts group titles as rows of their own. */
  const linePosition = (index: number) => shownPaths ? index + 1 : position(index);
  const lineCount = shownPaths ? items.length : total;
  const renderFilter = (column: DataGridColumn<T>) =>
    renderDataGridFilter(column, filters[column.id], toolbarSize, text, (value, typing) => changeFilter(column.id, value, typing), refusalCount);
  const ownConditions = !!(needle || activeFilters);
  // Rows the app already filtered look like an empty list here, so it reports its own conditions.
  const narrowed = !!externalConditions?.active || ((remote || rows.length > 0) && ownConditions);
  const status = waiting ? text.loading : hasError ? text.loadFailed : !hasRows ? narrowed ? text.noResults : typeof emptyMessage === 'object' ? text.empty : emptyMessage
    : paginated ? text.pageRange(position(0), position(shownRows.length - 1), count) : text.itemCount(count);
  // The table body shows the same sentence then, so the footer keeps its space and only announces it.
  const statusInBody = waiting || (!hasError && !hasRows);
  const footerStatus = <p className={footer === undefined ? `idsDataGrid-status${statusInBody ? ' idsDataGrid-statusAnnounced' : ''}` : 'idsDataGrid-visuallyHidden'} id={`${id}-status`} role="status" aria-live="polite" aria-atomic="true">{status}{selectedCount > 0 && ` · ${text.selectedCount(selectedCount)}`}</p>;
  const footerContent = typeof footer === 'function' ? footer({
    totalCount: remote ? total : rows.length, filteredCount: count, selectedCount,
    filteredRows: blocked ? [] : filtered, pageRows: blocked ? [] : shownRows, selectedRows: footerSelectedRows,
    page, pageCount, pageSize: size, pagination: paginated, loading, hasError,
  }) : footer;
  /** Clears criteria from a button that disappears with them. */
  const reset = (conditions?: Partial<Conditions>, after?: () => void): React.MouseEventHandler<HTMLElement> => event => {
    if (keepsDraft()) return;
    focusAfterReset(event.currentTarget);
    if (conditions) changeConditions(conditions);
    after?.();
  };
  // The empty result is cleared of every condition behind it. Without conditions of its own the grid
  // reports no change, so an app that queries on each callback sends one request.
  const resetConditions = reset(ownConditions ? {query:'', filters:{}} : undefined, externalConditions?.active ? externalConditions.onReset : undefined);
  const renderState = () => {
    if (waiting) return <><DecorativeRing /><p>{text.loading}</p></>;
    if (hasError) return <><p>{error}</p>{onRetry && <Button variant="outline" data-ids-retry="true"
      onClickCapture={event => startRetry(event.currentTarget)} onClick={onRetry}>{text.retry}</Button>}</>;
    if (narrowed) {
      if (EmptyState) return <EmptyState reason="noResults" message={text.noResults} onReset={resetConditions} />;
      return <><SearchIcon /><strong className="idsDataGrid-noResults">{text.noResults}</strong><p>{text.noResultsHint}</p><Button variant="outline" onClick={resetConditions}>{text.resetConditions}</Button></>;
    }
    return EmptyState ? <EmptyState reason="empty" message={emptyMessage} /> : <><GridIcon /><p>{emptyMessage}</p></>;
  };
  const stateContent = !waiting && !hasError && EmptyState === null ? null : (
    <div className="idsDataGrid-state" style={{width:viewportWidth ?? '100%'}}>{renderState()}</div>
  );
  const changePage = (next: number) => {
    if (!paginated || disabled || !Number.isInteger(next) || next < 1 || next > pageCount || next === page || keepsDraft()) return;
    requestPage(next);
  };
  /** Opens the filter row when it is switched off, so the menu can lead to an input in it. */
  const goToFilter = (columnId: string) => {
    if (!filtersEnabled) { if (keepsDraft()) return; setColumnFiltersEnabled(true); }
    focusFromMenu({columnId, target:'filter', neighbors:[]});
  };
  const renderMenu = (column: DataGridColumn<T>, index: number) => {
    const menuItems = resolveDataGridMenuItems(column, columnMenu, showColumnVisibility);
    return menuItems.length > 0 && <DataGridColumnMenu name={column.header} items={menuItems} text={text} sorting={sorting} columnId={column.id} pinned={column.pinned}
      filtered={!!column.filter && hasDataGridFilter(appliedFilters[column.id])} last={visibleColumns.length === 1} width={layout.widthState(column)} disabled={disabled}
      onSort={direction => { if (!keepsDraft()) changeConditions({sortModel:sortDataGridColumn(sorting, column.id, direction)}); }}
      onFilter={action => { if (action === 'focus') goToFilter(column.id); else changeFilter(column.id, ''); }}
      onPin={edge => pinColumn(column.id, edge)}
      onHide={() => {
        if (keepsDraft()) return;
        changeHidden([...hidden, column.id]);
        focusFromMenu({columnId:column.id, target:'menu', neighbors:[...visibleIds.slice(index + 1), ...visibleIds.slice(0, index).reverse()]});
      }}
      onWidth={action => {
        if (action === 'focus') focusFromMenu({columnId:column.id, target:'separator', neighbors:[]});
        else if (action === 'reset') layout.resetWidth(column); else layout.stepWidth(column, index, action);
      }} />;
  };
  const endPinned = !cards && !layout.pinningReleased && layout.pinnedEndWidth > 0;
  const showFooter = footer === undefined || (footerContent != null && typeof footerContent !== 'boolean');

  const toggleGroup = (groupId: string) => {
    const closing = !collapsed.includes(groupId);
    // Rows inside a closed group are not rendered, and neither would be a draft in one of them.
    if (closing && editing && grouped?.paths.some((path, index) => path.some(group => group.id === groupId) && getRowId(grouped.rows[index]) === editing.rowId) && keepsDraft()) return;
    setCollapsed(closing ? [...collapsed, groupId] : collapsed.filter(value => value !== groupId));
  };
  // One page of a server is the whole result only when nothing was left out of it.
  const partial = remote && total > rows.length;
  const describeGroup = React.useMemo(() => rowGrouping && describeDataGridGroups(columns, rowGrouping, partial, text), [columns, rowGrouping, partial, text]);
  const summaries = React.useMemo(() => hasRows && summaryRows.length ? summarizeDataGridRows(columns, summaryRows, {
    page:{rows:shownRows, count:shownRows.length},
    filtered:{rows:partial ? undefined : filtered, count:total},
    selected:{rows:footerSelectedRows.length === selectedCount ? footerSelectedRows : undefined, count:selectedCount},
  }, text) : [], [hasRows, summaryRows, columns, shownRows, partial, filtered, total, footerSelectedRows, selectedCount, text]);
  const editable = !!(onCellEdit || onCellSave);
  const spanCells = React.useMemo(() => !cards && spansDataGridCells(visibleColumns) ? planDataGridSpans(items, visibleColumns, layout.places, editable) : undefined, [cards, items, visibleColumns, layout.places, editable]);
  const columnWindowed = virtualizedColumns !== false && !cards;
  // Sections that stick are only measured for the features that place something between them.
  useDataGridSections(scroll, !cards && (stickySummary || !!spanCells || headerCells.length > 1 || columnWindowed), `${hasRows} ${headerRows} ${summaries.length} ${stickySummary}`);
  const hasStop = React.useCallback((index: number, area: DataGridFocusArea) => {
    const column = visibleColumns[index];
    return area === 'header' || (area === 'filter' ? !!column.filter : !!(column.editable || column.cell || column.truncate));
  }, [visibleColumns]);

  const bodyProps = {
    enabled:virtualEnabled && hasRows, rows:items, getRowId:dataGridItemKey, scrollRef:scroll, headerRef:header, prepareScrollRef:prepareScroll,
    keepRowIds, options:virtualOptions, density, headerRows, groupRows:headerCells.length - 1, remeasureRef:remeasure, partialColumns:columnWindowed, maxHeight:virtualMaxHeight, columnCount, ...focusCapture,
    resetKey:JSON.stringify([criteria, paginated ? page : 'all', virtualEnabled && [blocked, !cards && headerRows], scrollResetKey]),
    measureKey:JSON.stringify([density, layout.widths, visibleColumns.map(column => column.id), headerRows]),
  };
  // A hidden column that sorts the rows stays in the list, so its order can be seen and changed.
  const sortColumns = cards ? orderedColumns.filter(column => column.sortable !== false && (visibleColumns.includes(column) || column.id === sort?.columnId)) : [];
  const view: DataGridView<T> = {id, label, columns:visibleColumns, getRowId, classNames, sorting, onSort:sortModel => { if (!keepsDraft()) changeConditions({sortModel}); }, toolbarSize, disabled, text, selectAll, checkbox, value:renderValue};
  const renderRow = (cells: DataGridTableCells<T>) => (item: DataGridItem<T>, index: number, block: DataGridRowBlock, measure?: MeasureDataGridRow) => {
    const place = !virtualEnabled ? undefined : cards
      ? {'data-index':index, 'aria-setsize':lineCount, 'aria-posinset':linePosition(index)} : {'data-index':index, 'aria-rowindex':linePosition(index) + headerRows};
    if (item.group) {
      const title = describeGroup!(item), label = renderDataGridGroupTitle(title, item, toggleGroup), props = {key:item.key, ...{'data-grid-group-id':item.group.id}, ...place};
      return cards ? renderDataGridCardGroup(view, title, label, props, measure) : renderDataGridGroupRow(view, cells, title, label, props, measure);
    }
    const {row} = item, props = {...rowProps(row), ...place};
    if (cards) return renderDataGridCard(view, row, props, measure);
    return renderDataGridTableRow(view, cells, row, props, measure, spanCells && {
      cells:spanCells(index, block), rowOf:({source}) => items[source].row as T, reachesEnd:({end}) => end === items.length - 1,
      selected:({source, end}) => selectable && items.slice(source, end + 1).every(({row:member}) => member !== undefined && selectedSet.has(getRowId(member))),
    });
  };

  // Secondary tools stay neutral so the title and data read first. A pressed toggle has the
  // tint and accent edge of every pressed button, so only main actions have a solid fill.
  const exportReady = enabledExportFormats.length > 0 && !blocked && !exporting && fileColumns.some(isDataGridColumnExported);
  const canExport = exportReady && hasRows, canExportSelected = exportReady && (remote ? selectedOnPage : selectedCount) > 0;
  const iconTool = (label: string, icon: React.ReactNode, props: React.ComponentProps<typeof Button>, tooltip = label, key?: string) =>
    <Tooltip key={key} content={tooltip}><Button iconOnly aria-label={label} {...props}>{icon}</Button></Tooltip>;
  const toggleTool = (label: string, icon: React.ReactNode, pressed: boolean, tooltip: string, props: React.ComponentProps<typeof Button>) =>
    iconTool(label, icon, {color:'secondary', variant:'outline', 'aria-pressed':pressed, disabled, ...props}, tooltip);
  const formatCount = enabledExportFormats.length;
  const exportMenu = compactTools && formatCount > 1;
  // A narrow default toolbar has one export button for the results and the selected rows. An app that
  // places the tools itself may use only one of them, so there each keeps its own export.
  const joinsExports = compactTools && Toolbar === undefined && formatCount > 0;
  const joinedMenu = joinsExports && (exportMenu || selectedCount > 0);
  const exportTools = (selectedOnly: boolean) => exportMenu || joinedMenu ? renderExportMenu(selectedOnly) : enabledExportFormats.map(format => {
    const name = formatName(format);
    // One page of the server must not read as the whole result.
    const [label, tooltip] = remote && paginated
      ? selectedOnly ? [text.exportPageSelected, text.exportPageSelectedTooltip] : [text.exportPage, text.exportPageTooltip]
      : selectedOnly ? [text.exportSelected, text.exportSelectedTooltip] : [text.exportAll, text.exportAllTooltip];
    return iconTool(label(name), format === 'xlsx' ? <ExcelIcon /> : <DownloadIcon />, {
      ...(selectedOnly ? {variant:'ghost'} : {color:'secondary', variant:'outline'}), disabled:!(selectedOnly ? canExportSelected : canExport), 'aria-busy':exporting || undefined, onClick:() => exportFile(format, selectedOnly),
      ...{'data-grid-export':`${selectedOnly ? 'selected' : 'all'}:${format}`},
    }, tooltip(name), format);
  });
  const exportItems = (selectedOnly: boolean) => enabledExportFormats.map(format => {
    const value = `${selectedOnly ? 'selected' : 'all'}:${format}`;
    return <DropdownMenuItem key={value} value={value} disabled={!exporting && !(selectedOnly ? canExportSelected : canExport)} data-grid-export={value} icon={format === 'xlsx' ? <ExcelIcon /> : <DownloadIcon />}>{formatName(format)}</DropdownMenuItem>;
  });
  /** The rows that go into the file and how many, above their formats. */
  const exportScope = (selectedOnly: boolean) => {
    const headingId = `${id}-export-${selectedOnly ? 'selected' : 'all'}`;
    const rowCount = !selectedOnly ? filtered.length : remote ? selectedOnPage : selectedCount;
    return <div className="idsDataGrid-exportScope" role="group" aria-labelledby={headingId}>
      <div className="idsDataGrid-exportScopeName" id={headingId}>{text.exportScope(selectedOnly, remote && paginated, rowCount)}</div>
      {exportItems(selectedOnly)}
    </div>;
  };
  const renderExportMenu = (selectedOnly: boolean) => {
    const label = joinedMenu ? text.export : text.exportMenu(selectedOnly, remote && paginated);
    const available = selectedOnly ? canExportSelected : canExport || (joinedMenu && canExportSelected);
    return <DropdownMenu placement="bottom-end" classNames={{popup:'idsDataGrid-exportPopup'}} onSelect={value => {
      const [target, format] = value.split(':');
      if (!exporting && (target === 'selected' ? canExportSelected : canExport)) void exportFile(format as DataGridExportFormat, target === 'selected');
    }} trigger={
      // Stays focusable while a file is being made, because the menu returns focus to it.
      <IconButton data-grid-export={selectedOnly ? 'selected' : 'all'} variant={selectedOnly ? 'ghost' : 'outline'} color={selectedOnly ? 'primary' : 'secondary'} label={label} tooltip={label}
        disabled={!available && !exporting} aria-disabled={exporting || undefined} aria-busy={exporting || undefined}
        onClick={event => { if (exporting) event.preventDefault(); }}
        onKeyDown={event => { if (exporting && event.key.startsWith('Arrow')) event.preventDefault(); }}><DownloadIcon /></IconButton>
    }>
      {joinedMenu ? exportScope(false) : exportItems(selectedOnly)}
      {joinedMenu && selectedCount > 0 && exportScope(true)}
    </DropdownMenu>;
  };
  const selectionLabel = !joinsExports && enabledExportFormats.length > 0 && <span className="idsDataGrid-selectionLabel">{text.selectedRows}</span>;
  const filterTool = {'data-grid-filters':'true', 'aria-controls':filterRowVisible ? `${id}-filters` : undefined};
  const compact = density === 'compact';
  const toolbarItems: Record<DataGridToolbarItem, React.ReactNode> = {
    search: searchable && <TextField hideLabel size={toolbarSize} className={joinClass('idsDataGrid-search', classNames.search)} label={searchLabel} type="search" clearable={false} placeholder={text.searchPlaceholder} value={query} onChange={event => { if (!keepsDraft(true)) changeConditions({query:event.target.value}); }} prefix={<SearchIcon />} prefixDecorative action={query ? <button className="idsField-action" type="button" aria-label={text.clearSearch} onClick={reset({query:''})}><XIcon /></button> : undefined} />,
    selection: selectable && (selectedCount ? <div className={joinClass('idsDataGrid-selection', classNames.selection)}>
      <div className="idsDataGrid-selectionActions">
        {selectionActions}
        {selectionLabel}
        {!joinsExports && exportTools(true)}
        {iconTool(text.clearSelection, <XIcon />, {variant:'ghost', onClick:clearSelection})}
      </div>
    </div> : <div className={joinClass('idsDataGrid-selectionSpace', classNames.selection)} aria-hidden="true">
      {selectionLabel}
      {Array.from({length:(joinsExports ? 0 : exportMenu ? 1 : formatCount) + 1}, (_, index) => <span key={index} />)}
    </div>),
    columnFilters: anyFilters && (showColumnFilterToggle ? toggleTool(text.columnFilters, <FilterIcon />, filtersEnabled, filtersEnabled ? text.hideColumnFilters : text.showColumnFilters, {...filterTool, onClick:() => {
      if (keepsDraft()) return;
      setColumnFiltersEnabled(!filtersEnabled);
      if (filtersEnabled) changeConditions({filters:{}});
    }}) : cards && iconTool(text.columnFilters, <FilterIcon />, {...filterTool, color:'secondary', variant:'outline', 'aria-expanded':cardFiltersOpen, disabled, onClick:() => setCardFiltersOpen(!cardFiltersOpen)})),
    density: showDensityToggle && (controlledDensity === undefined || !!onDensityChange) && toggleTool(text.compactRows, compact ? <RowsCompactIcon /> : <RowsComfortableIcon />, compact, compact ? text.useDefaultRows : text.useCompactRows, {onClick:() => setDensity(compact ? 'default' : 'compact')}),
    columns: showColumnVisibility && columns.length > 1 && <Popover data-ids-columns-menu="true" classNames={{popup: "idsDataGrid-columnsPopup"}} placement="bottom-end" trigger={<IconButton variant="outline" color="secondary" data-grid-columns="true" label={text.visibleColumns} tooltip={text.visibleColumns}><ColumnsIcon /></IconButton>} label={text.visibleColumnsGroup(label)}>
      <ControlSizeContext.Provider value="md"><div className="idsControl idsDataGrid-columnOptions" data-size="md"><strong>{text.visibleColumnsTitle}</strong><p>{text.visibleColumnsHint}</p>{orderedColumns.map(column => {
        const checked = visibleColumns.some(item => item.id === column.id);
        return <Checkbox key={column.id} className="idsDataGrid-columnChoice" classNames={{label:"idsDataGrid-columnLabel"}} label={column.header} checked={checked} disabled={checked && visibleColumns.length === 1} onChange={() => changeHidden(checked ? [...hidden, column.id] : hidden.filter(value => value !== column.id))} />;
      })}
      {/* Only the visibility and order of columns change: criteria, selection, page and resized widths stay.
          The button stays enabled so keyboard focus remains on it inside the popover. */}
      <Button className="idsDataGrid-columnReset" variant="outline" color="secondary" onClick={resetColumns}>{text.resetColumns}</Button>
      </div></ControlSizeContext.Provider>
    </Popover>,
    export: <>{exportTools(false)}</>,
    resetFilters: activeFilters && <Button variant="ghost" onClick={reset({filters:{}})}>{text.resetFilters}</Button>,
    actions: toolbarActions != null && <div className={joinClass('idsDataGrid-toolbarActions', classNames.toolbarActions)}>{toolbarActions}</div>,
  };

  // While a query runs or after it failed, the rows and the count still belong to the previous one.
  const knownCount = remote ? total : rows.length;
  const headingCount = selectedCount ? text.selectedCount(selectedCount) : !blocked ? text.itemCount(knownCount) : knownCount ? text.previousItemCount(knownCount) : '';
  const heading = <div className="idsDataGrid-heading">{!hideLabel && <strong>{label}</strong>}<span className={selectedCount ? 'idsDataGrid-selectionCount' : undefined}>{headingCount}</span></div>;
  const order = resolveDataGridToolbarOrder(toolbarOrder);
  const showToolbar = Toolbar !== null || hiddenFilters.length > 0 || scope || exportError;

  return <div {...dataAttributes(rest)} {...focusEvents} ref={root} id={rootId} className={gridClasses({ density, fillHeight, showSideBorders, className })} tabIndex={-1} role="group" aria-label={label} data-density={density} data-virtualized={virtualEnabled || undefined} data-fill-height={fillHeight || undefined} data-layout={cards ? 'cards' : undefined} data-pinning={!cards && layout.pinningReleased ? 'released' : undefined}>
    <p className="idsDataGrid-visuallyHidden" id={`${id}-sort-help`}>{text.sortHelp}</p>
    <p className="idsDataGrid-visuallyHidden" id={`${id}-resize-help`}>{text.resizeHelp}</p>
    {columnMove && <><p className="idsDataGrid-visuallyHidden" id={`${id}-move-help`}>{text.moveHelp}</p><p className="idsDataGrid-visuallyHidden" aria-live="polite">{columnMove.message}</p></>}
    {saveMessage !== undefined && <p className="idsDataGrid-visuallyHidden" aria-live="polite">{saveMessage}</p>}
    {showToolbar && <div className={joinClass('idsDataGrid-toolbar', classNames.toolbar)}>
      {Toolbar === undefined && heading}
      {Toolbar !== null && <div className={joinClass('idsControl idsDataGrid-tools', classNames.tools)} data-size={toolbarSize}>
        <ControlSizeContext.Provider value={toolbarSize}>
          {Toolbar ? (
            <Toolbar heading={heading} tools={toolbarItems} order={order} totalCount={knownCount} filteredCount={count} selectedCount={selectedCount}
              loading={loading} hasError={hasError} canExport={canExport} canExportSelected={canExportSelected} />
          ) : order.map(item => <React.Fragment key={item}>{toolbarItems[item]}</React.Fragment>)}
        </ControlSizeContext.Provider>
      </div>}
      {hiddenFilters.length > 0 && <div className="idsDataGrid-hiddenFilters" role="group" aria-labelledby={`${id}-hidden-filters`}>
        <span id={`${id}-hidden-filters`}>{cards ? text.appliedFilters : text.hiddenFilters}</span>
        {hiddenFilters.map(({column, text: value}) => <Chip key={column.id} data-ids-remove-filter="true" data-grid-column-id={column.id} className="idsDataGrid-filterChip" size={toolbarSize} closable disabled={disabled} closeLabel={text.removeFilter(column.header, value)} onClose={event => removeHiddenFilter(column.id, event.currentTarget)}>{`${column.header} · ${value}`}</Chip>)}
      </div>}
      {scope}
      {exportError && <p className="idsDataGrid-exportError" role="alert">{exportError}</p>}
    </div>}

    {cards && filterRowVisible && <div className="idsControl idsDataGrid-cardFilters" id={`${id}-filters`} data-size={toolbarSize} role="group" aria-label={text.columnFilters}>
      {visibleColumns.filter(column => column.filter).map(column => <div key={column.id} data-grid-column-id={column.id}><span aria-hidden="true">{column.header}</span>{renderFilter(column)}</div>)}
    </div>}
    {cards && renderDataGridCardBar(view, sortColumns)}
    <div className={joinClass('idsDataGrid-viewport', classNames.viewport)} style={{maxHeight:viewportMaxHeight, flexBasis:viewportBasis}}>
    <TableContainer data-ids-outer-frame="true" id={`${id}-scroll`} ref={scroll} className={joinClass(endPinned ? 'idsDataGrid-scroll idsDataGrid-endPinned' : 'idsDataGrid-scroll', classNames.scroll)} label={cards ? label : text.table(label)} tabIndex={cards && viewportMaxHeight === undefined && !fillHeight ? -1 : 0} aria-busy={waiting} style={{...(virtualEnabled ? {overflowAnchor:'none'} : {}), ...(layout.pinnedWidth && !cards ? {'--_ids-data-grid-pinned-width':`${layout.pinnedWidth}px`} : {}), ...(endPinned && {'--_ids-data-grid-pinned-end-width':`${layout.pinnedEndWidth}px`})} as React.CSSProperties}>
      {cards ? !hasRows ? stateContent : <><DataGridBody {...bodyProps} cards label={label} renderRow={renderRow({layout, rendered:null})} />{renderDataGridCardSummary(view, summaries)}</>
        : <DataGridColumnWindow enabled={columnWindowed} places={layout.places} options={typeof virtualizedColumns === 'object' ? virtualizedColumns : undefined} viewportWidth={viewportWidth} scrollRef={scroll}
          keepColumnIds={[editing?.columnId, columnMove?.movingId, menuColumnId]} hasStop={hasStop} prepareRef={prepareColumns} remeasureRef={remeasure}>{({rendered, onFocus: onTableFocus, onBlur: onTableBlur}) => renderDataGridTable(view, {layout, rendered}, {headerRef:header, tableProps:{
          size:density === 'compact' ? 'sm' : 'md', showColumnDividers, onFocus:onTableFocus, onBlur:onTableBlur,
          'aria-rowcount':virtualEnabled ? headerRows + (hasRows ? lineCount + summaries.length : 1) : undefined, 'aria-colcount':virtualEnabled || rendered ? columnCount : undefined,
        }, headerRows:headerCells, headerText:column => ({group:dataGridGroupTitle(groupPaths, column.id), header:headerTexts.get(column.id) ?? column.header}), renderFilter:filterRowVisible && renderFilter, menu:renderMenu,
        summary:renderDataGridSummary(view, {layout, rendered}, summaries, stickySummary, virtualEnabled ? headerRows + lineCount + 1 : undefined), move:columnMove,
        body:<DataGridBody {...bodyProps} renderRow={renderRow({layout, rendered})} emptyContent={!hasRows ? <TableRow key="state" aria-rowindex={virtualEnabled ? headerRows + 1 : undefined}><TableCell className="idsDataGrid-stateCell" colSpan={columnCount}>{stateContent}</TableCell></TableRow> : undefined} />})}</DataGridColumnWindow>}
    </TableContainer>
    <TableScrollbars key={cards ? 'cards' : 'table'} enabled={hasRows} headerRef={header} scrollRef={scroll} prepareScrollRef={prepareScroll} prepareInlineScrollRef={prepareColumns} footerClassName="idsDataGrid-scrollbarFooter" viewportWidth={viewportWidth} controls={`${id}-scroll`} label={label} />
    </div>
    {footer !== undefined && footerStatus}
    {showFooter && <div className={joinClass(`idsDataGrid-footer${footer === undefined ? '' : ' idsDataGrid-customFooter'}`, classNames.footer)}>
      {footer === undefined ? <>{footerStatus}
      {paginated && <div className="idsDataGrid-pageTools"><div className="idsDataGrid-pageSize"><Select className="idsDataGrid-pageField" classNames={{trigger:"idsDataGrid-pageTrigger",popup:"idsDataGrid-pagePopup"}} size="md" label={text.rowsPerPage} value={String(size)} disabled={disabled} popupStrategy="fixed" onValueChange={value => { if (!keepsDraft()) changeConditions({pageSize:Number(value)}); }} options={sizes.map(value => ({value:String(value),label:text.pageSize(value)}))} /></div>
        {(!blocked || (remote && total > 0)) && PageNavigation !== null && (PageNavigation ? (
          <PageNavigation label={text.pagination(label)} page={page} pageCount={pageCount}
            canPrevious={page > 1} canNext={page < pageCount} onPageChange={changePage} />
        ) : <Pagination data-ids-condense="true" page={page} pageCount={pageCount} onPageChange={changePage} aria-label={text.pagination(label)} />)}
      </div>}</> : footerContent}
    </div>}
    <DataGridLayoutFocus layout={`${cards} ${exportMenu}`} exportLayout={joinedMenu} rootRef={root} scrollRef={scroll} leaveRow={leaveRow} />
  </div>;
}) as <T>(
  props: DataGridProps<T> & React.RefAttributes<HTMLDivElement>
) => React.ReactElement | null;

function StoredDataGrid<T>({storageKey, gridRef, ...props}: DataGridProps<T> & {storageKey: string; gridRef: React.ForwardedRef<HTMLDivElement>}) {
  const [stored, key] = useDataGridStorage<T>(storageKey, props);
  return <DataGridCore key={key} {...stored} ref={gridRef} />;
}

/**
 * 전달한 rows를 브라우저에서 검색, 필터, 정렬하고 페이지로 나누는 데이터 표입니다. 선택은 행 ID로
 * 유지하므로 페이지나 조건을 바꿔도 남습니다. ref는 바깥 요소를 가리킵니다.
 */
export const DataGrid = React.forwardRef(function DataGrid<T>(props: DataGridProps<T>, ref: React.ForwardedRef<HTMLDivElement>) {
  const {storageKey} = props;
  // Another key is another user or screen, so nothing of the grid before it may stay.
  return storageKey ? <StoredDataGrid key={storageKey} {...props} storageKey={storageKey} gridRef={ref} /> : <DataGridCore {...props} ref={ref} />;
}) as <T>(
  props: DataGridProps<T> & React.RefAttributes<HTMLDivElement>
) => React.ReactElement | null;
