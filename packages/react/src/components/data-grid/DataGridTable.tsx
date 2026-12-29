import type * as React from 'react';
import { ArrowDownIcon, ArrowUpIcon } from '../../icons';
import { DateRangePicker } from '../date-picker/DatePicker';
import type { DataGridMessages } from '../locale/messages';
import { NumberField } from '../number-field/NumberField';
import { MultiSelect, Select } from '../select/Select';
import { Table, TableCell, TableHeader, TableHeaderCell, TableRow } from '../table/Table';
import { filterNumberProps } from './data-grid-cell-value';
import type { DataGridColumnLayout } from './data-grid-column-layout';
import type { DataGridColumnMove } from './data-grid-column-move';
import type { DataGridColumn, DataGridFilters, DataGridSort } from './data-grid-types';
import { joinClass, type DataGridView, type MeasureDataGridRow } from './data-grid-view';

const cellClass = <T,>(column: DataGridColumn<T>, extra?: string) => column.pinned ? joinClass('idsDataGrid-pinned', extra) : extra;

/** One row of the table. `rowProps` carries the row ID and selection. */
export function renderDataGridTableRow<T>({columns, classNames, getRowId, selectAll, checkbox, value}: DataGridView<T>, {cellStyle}: DataGridColumnLayout<T>, row: T, rowProps: React.HTMLAttributes<HTMLTableRowElement>, measure?: MeasureDataGridRow) {
  return <TableRow {...rowProps} key={getRowId(row)} ref={measure} className={classNames.row}>
    {selectAll && <TableCell className={joinClass('idsDataGrid-selectCell', classNames.cell)}>{checkbox(row)}</TableCell>}
    {columns.map(column => <TableCell key={column.id} data-pinned={column.pinned} className={cellClass(column, classNames.cell)} style={cellStyle(column)}>{value(row, column)}</TableCell>)}
  </TableRow>;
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

/** The table with its header: sorting, column edges and the filter row. */
export function renderDataGridTable<T>(
  {id, label, columns, classNames, sorting, onSort, toolbarSize, disabled, text, selectAll}: DataGridView<T>, layout: DataGridColumnLayout<T>,
  headerRef: React.RefObject<HTMLTableSectionElement | null>,
  tableProps: Pick<React.ComponentProps<typeof Table>, 'size' | 'showColumnDividers' | 'aria-rowcount' | 'aria-colcount'>,
  /** Renders the inputs of the filter row. False while it is hidden. */
  renderFilter: false | ((column: DataGridColumn<T>) => React.ReactNode),
  body: React.ReactNode,
  move?: DataGridColumnMove<T>,
) {
  // Row positions are only announced when some rows are not rendered.
  const virtual = tableProps['aria-rowcount'] !== undefined;
  return <Table {...tableProps} onFocus={revealFocus} interactive className={joinClass('idsDataGrid-table', classNames.table)} style={{width:layout.tableWidth}}>
    <caption className="idsDataGrid-visuallyHidden">{label}</caption>
    <colgroup>{selectAll && <col className="idsDataGrid-selectColumn" />}{columns.map(column => <col key={column.id} style={{width:layout.columnWidth(column)}} />)}</colgroup>
    <TableHeader ref={headerRef}>
      <TableRow aria-rowindex={virtual ? 1 : undefined}>
        {selectAll && <TableHeaderCell scope="col" className={joinClass('idsDataGrid-selectCell', classNames.headerCell)}>{selectAll}</TableHeaderCell>}
        {columns.map((column, columnIndex) => {
          const sortIndex = sorting.findIndex(item => item.columnId === column.id);
          const ascending = sorting[sortIndex]?.direction === 'asc', sorted = sortIndex >= 0;
          return <TableHeaderCell key={column.id} scope="col" data-pinned={column.pinned} className={cellClass(column, classNames.headerCell)} style={layout.cellStyle(column)} aria-sort={column.sortable === false || sortIndex > 0 ? undefined : sorted ? ascending ? 'ascending' : 'descending' : 'none'} {...move?.headerProps(column, columnIndex)}>
            {column.sortable === false ? column.header : <>
              <button className="idsDataGrid-sort" type="button" disabled={disabled} aria-describedby={`${id}-sort-help ${id}-sort-${columnIndex}`} onClick={event => onSort(nextSorting(sorting, column.id, event.shiftKey))}>
                <span>{column.header}</span>
                {sorted && <span className="idsDataGrid-sortIcon" aria-hidden="true">{ascending ? <ArrowUpIcon /> : <ArrowDownIcon />}{sorting.length > 1 && <span className="idsDataGrid-sortPriority">{sortIndex + 1}</span>}</span>}
              </button>
              <span className="idsDataGrid-visuallyHidden" id={`${id}-sort-${columnIndex}`}>{sorted ? text.sortState(sortIndex + 1, ascending) : text.unsorted}</span>
            </>}
            {/* After the label, so the name of the header starts with it. */}
            {move?.handle(column, columnIndex, `${id}-move-help`)}
            {column.resizable !== false && <span className="idsDataGrid-resize" role="separator" aria-label={text.columnWidth(column.header)} aria-orientation="vertical" aria-describedby={`${id}-resize-help`} title={text.resizeHint} tabIndex={0} {...layout.resizeHandle(column, columnIndex)} />}
          </TableHeaderCell>;
        })}
      </TableRow>
      {renderFilter && <TableRow id={`${id}-filters`} className="idsControl idsDataGrid-filterRow" data-size={toolbarSize} aria-rowindex={virtual ? 2 : undefined}>
        {selectAll && <TableCell className="idsDataGrid-selectCell" />}
        {columns.map(column => <TableCell key={column.id} data-grid-column-id={column.id} className={cellClass(column)} style={layout.cellStyle(column)}>{renderFilter(column)}</TableCell>)}
      </TableRow>}
    </TableHeader>
    {body}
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
