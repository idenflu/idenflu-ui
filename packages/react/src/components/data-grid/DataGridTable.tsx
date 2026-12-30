import type * as React from 'react';
import { ArrowDownIcon, ArrowUpIcon, KeyboardArrowRightIcon } from '../../icons';
import { DateRangePicker } from '../date-picker/DatePicker';
import type { DataGridMessages } from '../locale/messages';
import { NumberField } from '../number-field/NumberField';
import { MultiSelect, Select } from '../select/Select';
import { Table, TableCell, TableFooter, TableHeader, TableHeaderCell, TableRow } from '../table/Table';
import { filterNumberProps } from './data-grid-cell-value';
import { labelDataGridCells, placeDataGridCells, singleDataGridCells, type DataGridCellSpan } from './data-grid-column-coordinates';
import type { DataGridBodyCell } from './data-grid-cell-spans';
import type { DataGridHeaderCell } from './data-grid-column-groups';
import type { DataGridColumnLayout } from './data-grid-column-layout';
import type { DataGridColumnMove } from './data-grid-column-move';
import type { DataGridGroupTitle, DataGridSummary, DataGridTotals } from './data-grid-totals';
import type { DataGridColumn, DataGridFilters, DataGridSort } from './data-grid-types';
import { joinClass, type DataGridView, type MeasureDataGridRow } from './data-grid-view';

const cellClass = <T,>(column: DataGridColumn<T>, extra?: string) => column.pinned ? joinClass('idsDataGrid-pinned', extra) : extra;

/** The columns of every row in this table, with the ones that are rendered. */
export interface DataGridTableCells<T> {
  layout: DataGridColumnLayout<T>;
  /** null renders every column. */
  rendered: ReadonlySet<number> | null;
}

/** Writes the cells of one row at the shared column coordinates. */
function renderCells<T, C extends DataGridCellSpan>(
  {columns, selectAll}: DataGridView<T>, {layout, rendered}: DataGridTableCells<T>, row: readonly C[],
  render: (column: DataGridColumn<T>, props: {'data-pinned'?: 'start' | 'end'; style: React.CSSProperties; colSpan?: number; 'aria-colindex'?: number}, cell: C) => React.ReactNode,
) {
  const leading = selectAll ? 2 : 1;
  return placeDataGridCells(row, rendered).map(place => {
    if (place.gap) return <TableCell key={`gap-${place.index}`} aria-hidden="true" className="idsDataGrid-gap" colSpan={place.span} />;
    const {index, span} = place.cell, column = columns[index];
    return render(column, {
      'data-pinned':column.pinned, style:layout.cellStyle(column, columns[index + span - 1]),
      ...(span > 1 && {colSpan:span}), ...(rendered && {'aria-colindex':index + leading}),
    }, place.cell);
  });
}
/** The checkbox column of a row, which counts as the first column. */
const selectProps = (cells: {rendered: ReadonlySet<number> | null}) => cells.rendered ? {'aria-colindex':1} : undefined;

/** One row of the table. `rowProps` carries the row ID and selection. */
export function renderDataGridTableRow<T>(
  view: DataGridView<T>, cells: DataGridTableCells<T>, row: T, rowProps: React.HTMLAttributes<HTMLTableRowElement>, measure?: MeasureDataGridRow,
  /** Merged cells of the row, and what is known about the rows of one. */
  merged?: {cells: readonly DataGridBodyCell[]; rowOf: (cell: DataGridBodyCell) => T; selected: (cell: DataGridBodyCell) => boolean; reachesEnd: (cell: DataGridBodyCell) => boolean},
) {
  const {columns, classNames, getRowId, selectAll, checkbox, value} = view;
  return <TableRow {...rowProps} key={getRowId(row)} ref={measure} className={classNames.row}>
    {selectAll && <TableCell {...selectProps(cells)} className={joinClass('idsDataGrid-selectCell', classNames.cell)}>{checkbox(row)}</TableCell>}
    {merged ? renderCells(view, cells, merged.cells, (column, props, cell) => cell.rowSpan > 1 || cell.source !== cell.end
      // A press on a value of several rows must not select the first of them.
      ? <TableCell key={column.id} {...props} rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined} className={cellClass(column, joinClass('idsDataGrid-mergedCell', classNames.cell))}
        {...{'data-merged':'true', 'data-selected':merged.selected(cell) || undefined, 'data-last':merged.reachesEnd(cell) || undefined, 'data-grid-ignore-row-click':'true'}}>{value(merged.rowOf(cell), column)}</TableCell>
      : <TableCell key={column.id} {...props} className={cellClass(column, classNames.cell)}>{value(row, column)}</TableCell>)
      : renderCells(view, cells, singleDataGridCells(columns.length), (column, props) => <TableCell key={column.id} {...props} className={cellClass(column, classNames.cell)}>{value(row, column)}</TableCell>)}
  </TableRow>;
}

/** Results below their columns, after a label that takes the columns before the first one. */
function renderTotals<T>(view: DataGridView<T>, cells: DataGridTableCells<T>, {has, value}: DataGridTotals, scope: 'row' | 'rowgroup', label: React.ReactNode) {
  return <>
    {view.selectAll && <TableCell {...selectProps(cells)} className="idsDataGrid-selectCell" />}
    {renderCells(view, cells, labelDataGridCells(cells.layout.places, has), (column, props, cell) => cell.keep
      ? <TableHeaderCell key={column.id} {...props} style={{...props.style, textAlign:'start'}} scope={scope} className={cellClass(column, 'idsDataGrid-totalLabel')}>
        {label}{has(column.id) && <div className="idsDataGrid-totalValue">{value(column.id)}</div>}
      </TableHeaderCell>
      : <TableCell key={column.id} {...props} className={cellClass(column)}>{has(column.id) && value(column.id)}</TableCell>)}
  </>;
}

/** The button that opens and closes a group, with its title and the number of its rows. */
export function renderDataGridGroupTitle({parents, title, count}: DataGridGroupTitle, {group, expanded}: {group: {id: string; level: number}; expanded: boolean}, onToggle: (groupId: string) => void) {
  return <div className="idsDataGrid-groupTitle" style={{'--_ids-data-grid-group-level':group.level} as React.CSSProperties}>
    <button type="button" className="idsDataGrid-groupToggle" aria-expanded={expanded} data-grid-group-toggle={group.id} onClick={() => onToggle(group.id)}>
      <KeyboardArrowRightIcon className="idsDataGrid-groupIndicator" />
      <span>{parents && <span className="idsDataGrid-visuallyHidden">{parents} </span>}{title}</span>
    </button>
    <span className="idsDataGrid-groupCount">{count}</span>
  </div>;
}

/** The title row of a group with its subtotals. It is not a data row, so it is never selected or edited. */
export function renderDataGridGroupRow<T>(view: DataGridView<T>, cells: DataGridTableCells<T>, title: DataGridGroupTitle, label: React.ReactNode, rowProps: React.HTMLAttributes<HTMLTableRowElement> & {key: string}, measure?: MeasureDataGridRow) {
  const {key, ...props} = rowProps;
  return <TableRow {...props} key={key} ref={measure}>{renderTotals(view, cells, title, 'rowgroup', label)}</TableRow>;
}

/** Summary rows below the data, in the columns of the table. */
export function renderDataGridSummary<T>(view: DataGridView<T>, cells: DataGridTableCells<T>, summaries: readonly DataGridSummary[], sticky: boolean, firstRowIndex: number | undefined) {
  if (!summaries.length) return null;
  return <TableFooter className="idsDataGrid-summary" {...(sticky ? {'data-sticky':'true'} : {'data-ids-static':'true'})}>
    {summaries.map((summary, index) => <TableRow key={summary.id} {...{'data-grid-summary-id':summary.id}} aria-rowindex={firstRowIndex === undefined ? undefined : firstRowIndex + index}>
      {renderTotals(view, cells, summary, 'row', <div className="idsDataGrid-summaryLabel"><span>{summary.label}</span> <span className="idsDataGrid-summaryScope">{summary.scope}</span></div>)}
    </TableRow>)}
  </TableFooter>;
}

/** The next criteria after a press on a header: ascending, descending, then none. */
function nextSorting(sorting: readonly DataGridSort[], columnId: string, multiple: boolean): DataGridSort[] {
  const current = sorting.find(item => item.columnId === columnId);
  const changed: DataGridSort[] = !current ? [{columnId, direction:'asc'}] : current.direction === 'asc' ? [{columnId, direction:'desc'}] : [];
  if (!multiple) return changed;
  return current ? sorting.flatMap(item => item === current ? changed : [item]) : [...sorting, ...changed];
}

/**
 * Browsers leave a control that is partly outside the view or behind a pinned column. Keyboard
 * focus shows all of it. A press also focuses inputs visibly, and keeps its place under the pointer.
 */
const revealFocus = ({target}: React.FocusEvent<HTMLElement>) => {
  if (target.matches(':focus-visible:not(input)')) target.scrollIntoView?.({block:'nearest', inline:'nearest'});
};

interface TableParts<T> {
  headerRef: React.RefObject<HTMLTableSectionElement | null>;
  tableProps: Pick<React.ComponentProps<typeof Table>, 'size' | 'showColumnDividers' | 'aria-rowcount' | 'aria-colcount' | 'onBlur'> & {onFocus?: React.FocusEventHandler<HTMLElement>};
  /** Group titles above the row of the columns. */
  headerRows: readonly (readonly DataGridHeaderCell[])[];
  /** Header of a column without the titles of its groups, and those titles. */
  headerText: (column: DataGridColumn<T>) => {group: string; header: string};
  /** Renders the inputs of the filter row. False while it is hidden. */
  renderFilter: false | ((column: DataGridColumn<T>) => React.ReactNode);
  /** The settings menu of a column, or nothing. */
  menu?: (column: DataGridColumn<T>, columnIndex: number) => React.ReactNode;
  move?: DataGridColumnMove<T>;
  body: React.ReactNode;
  summary: React.ReactNode;
}

/** The table with its header: group titles, sorting, column edges and the filter row. */
export function renderDataGridTable<T>(view: DataGridView<T>, cells: DataGridTableCells<T>, {headerRef, tableProps, headerRows, headerText, renderFilter, menu, move, body, summary}: TableParts<T>) {
  const {id, label, columns, classNames, sorting, onSort, toolbarSize, disabled, text, selectAll} = view, {layout} = cells;
  // Row positions are only announced when some rows are not rendered.
  const virtual = tableProps['aria-rowcount'] !== undefined, {onFocus} = tableProps, depth = headerRows.length;
  const renderHeader = (column: DataGridColumn<T>, props: React.ThHTMLAttributes<HTMLTableCellElement>, {index:columnIndex, rowSpan}: DataGridHeaderCell) => {
    const sortIndex = sorting.findIndex(item => item.columnId === column.id);
    const ascending = sorting[sortIndex]?.direction === 'asc', sorted = sortIndex >= 0, {group, header} = headerText(column);
    // The name of a column has to stand on its own, because its controls are also read outside the table.
    const name = group ? <><span className="idsDataGrid-visuallyHidden">{group} </span>{header}</> : header;
    const settings = menu?.(column, columnIndex);
    return <TableHeaderCell key={column.id} scope="col" {...props} rowSpan={rowSpan > 1 ? rowSpan : undefined} className={cellClass(column, classNames.headerCell)} aria-sort={column.sortable === false || sortIndex > 0 ? undefined : sorted ? ascending ? 'ascending' : 'descending' : 'none'} {...(menu && {'data-grid-header-id':column.id, 'data-menu':settings ? 'true' : undefined})} {...move?.headerProps(column, columnIndex)}>
      {column.sortable === false ? name : <>
        <button className="idsDataGrid-sort" type="button" disabled={disabled} aria-describedby={`${id}-sort-help ${id}-sort-${columnIndex}`} onClick={event => onSort(nextSorting(sorting, column.id, event.shiftKey))}>
          <span>{name}</span>
          {sorted && <span className="idsDataGrid-sortIcon" aria-hidden="true">{ascending ? <ArrowUpIcon /> : <ArrowDownIcon />}{sorting.length > 1 && <span className="idsDataGrid-sortPriority">{sortIndex + 1}</span>}</span>}
        </button>
        <span className="idsDataGrid-visuallyHidden" id={`${id}-sort-${columnIndex}`}>{sorted ? text.sortState(sortIndex + 1, ascending) : text.unsorted}</span>
      </>}
      {/* After the label, so the name of the header starts with it. */}
      {move?.handle(column, columnIndex, `${id}-move-help`)}
      {settings}
      {column.resizable !== false && <span className="idsDataGrid-resize" role="separator" aria-label={text.columnWidth(column.header)} aria-orientation="vertical" aria-describedby={`${id}-resize-help`} title={text.resizeHint} tabIndex={0} {...layout.resizeHandle(column, columnIndex)} />}
    </TableHeaderCell>;
  };
  return <Table {...tableProps} onFocus={event => { onFocus?.(event); revealFocus(event); }} interactive className={joinClass('idsDataGrid-table', classNames.table)} style={{width:layout.tableWidth}}>
    <caption className="idsDataGrid-visuallyHidden">{label}</caption>
    <colgroup>{selectAll && <col className="idsDataGrid-selectColumn" />}{columns.map(column => <col key={column.id} style={{width:layout.columnWidth(column)}} />)}</colgroup>
    {/* Rows of different heights and empty cells only stay together when the whole header sticks. */}
    <TableHeader ref={headerRef} className={depth > 1 || cells.rendered ? 'idsDataGrid-stickyHeader' : undefined}>
      {headerRows.map((row, level) => <TableRow key={level} aria-rowindex={virtual ? level + 1 : undefined}>
        {selectAll && !level && <TableHeaderCell scope="col" {...selectProps(cells)} rowSpan={depth > 1 ? depth : undefined} className={joinClass('idsDataGrid-selectCell', classNames.headerCell)}>{selectAll}</TableHeaderCell>}
        {renderCells(view, cells, row, (column, {style, ...props}, cell) => cell.group
          ? <TableHeaderCell key={`${cell.group.id}:${cell.index}`} scope="colgroup" {...props} data-grid-column-group={cell.group.id} style={{...style, textAlign:cell.group.align ?? 'center'}} className={cellClass(column, joinClass('idsDataGrid-groupHeader', classNames.headerCell))}><span>{cell.group.header}</span></TableHeaderCell>
          : renderHeader(column, {...props, style}, cell))}
      </TableRow>)}
      {renderFilter && <TableRow id={`${id}-filters`} data-ids-header-split="true" className="idsControl idsDataGrid-filterRow" data-size={toolbarSize} aria-rowindex={virtual ? depth + 1 : undefined}>
        {selectAll && <TableCell {...selectProps(cells)} className="idsDataGrid-selectCell" />}
        {renderCells(view, cells, singleDataGridCells(columns.length), (column, props) => <TableCell key={column.id} {...props} data-grid-column-id={column.id} className={cellClass(column)}>{renderFilter(column)}</TableCell>)}
      </TableRow>}
    </TableHeader>
    {body}
    {summary}
  </Table>;
}

/** The filter input of one column, in the header row of the table or above the cards. */
export function renderDataGridFilter<T>(
  column: DataGridColumn<T>, filter: DataGridFilters[string] | undefined, size: 'sm' | 'md' | 'lg', text: Required<DataGridMessages>,
  onChange: (value: DataGridFilters[string], typing?: boolean) => void,
  /** Remounts pickers whose own state must drop a refused choice. */
  refusalCount?: number,
) {
  const range = typeof filter === 'object' && filter !== null && !Array.isArray(filter) ? filter : undefined;
  if (column.filter === 'text') return <input className="idsField-input" aria-label={text.filter(column.header)} placeholder={text.filterContains} value={typeof filter === 'string' ? filter : ''} onChange={event => onChange(event.target.value, true)} />;
  if (column.filter === 'select') return <Select classNames={{trigger:"idsDataGrid-filterTrigger"}} hideLabel size={size} label={text.filter(column.header)} placeholder={text.filterAll} popupStrategy="fixed" value={typeof filter === 'string' && filter ? `option:${filter}` : 'all'} onValueChange={value => onChange(value === 'all' ? '' : value.slice(7))} options={[{value:'all',label:text.filterAll}, ...(column.filterOptions || []).map(option => ({...option,value:`option:${option.value}`}))]} />;
  if (column.filter === 'multi-select') return <MultiSelect key={refusalCount} classNames={{trigger:"idsDataGrid-filterTrigger"}} hideLabel size={size} searchable maxVisibleLabels={1} label={text.filter(column.header)} placeholder={text.filterAll} popupStrategy="fixed" value={Array.isArray(filter) ? filter.map(value => `option:${value}`) : []} onValueChange={values => onChange(values.map(value => value.slice(7)))} options={(column.filterOptions || []).map(option => ({...option,value:`option:${option.value}`}))} />;
  if (column.filter === 'number') {
    const bound = (key: 'min' | 'max') => (
      <NumberField
        hideLabel hideStepper changeOnInput size={size}
        {...filterNumberProps(column)}
        label={key === 'min' ? text.filterMin(column.header) : text.filterMax(column.header)}
        placeholder={key === 'min' ? text.minPlaceholder : text.maxPlaceholder}
        value={range?.[key] || null}
        onValueChange={value => onChange({...range, [key]:value ?? ''}, true)}
      />
    );
    return <div className="idsDataGrid-numberFilter">
      {bound('min')}<span aria-hidden="true">–</span>{bound('max')}
    </div>;
  }
  if (column.filter === 'date') return <DateRangePicker key={refusalCount} hideLabel size={size} label={text.filter(column.header)} startLabel={text.filterFrom(column.header)} endLabel={text.filterTo(column.header)} value={[range?.min || null, range?.max || null]} onValueChange={([min, max]) => onChange({...(min && {min}), ...(max && {max})})} />;
  return null;
}
