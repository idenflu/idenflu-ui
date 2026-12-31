import * as React from 'react';
import { ArrowDownIcon, ArrowUpIcon } from '../../icons';
import { IconButton } from '../icon-button/IconButton';
import { Select } from '../select/Select';
import type { DataGridColumn } from './data-grid-types';
import type { DataGridGroupTitle, DataGridSummary, DataGridTotals } from './data-grid-totals';
import { joinClass, type DataGridView, type MeasureDataGridRow } from './data-grid-view';

/** One row as a card. `itemProps` carries the row ID, selection and list position. */
export function renderDataGridCard<T>({columns, classNames, getRowId, selectAll, checkbox, value}: DataGridView<T>, row: T, itemProps: React.LiHTMLAttributes<HTMLLIElement>, measure?: MeasureDataGridRow) {
  // Without a title column, the first one left to the grid leads the card.
  const lead = columns.some(column => column.card === 'title') ? undefined : columns.find(column => column.card === undefined);
  const slot = (name: DataGridColumn<T>['card'], className: string, render: (column: DataGridColumn<T>) => React.ReactNode, Tag: 'div' | 'dl' = 'div') => {
    const items = columns.filter(column => (column === lead ? 'title' : column.card ?? 'field') === name);
    return items.length > 0 && <Tag className={className}>{items.map(column => <React.Fragment key={column.id}>{render(column)}</React.Fragment>)}</Tag>;
  };
  const plain = (column: DataGridColumn<T>) => value(row, column);
  const title = slot('title', 'idsDataGrid-cardTitle', plain);
  const aside = slot('aside', 'idsDataGrid-cardAside', column => <div><span className="idsDataGrid-visuallyHidden">{column.header}</span>{value(row, column)}</div>);
  return <li {...itemProps} key={getRowId(row)} ref={measure} className={joinClass('idsDataGrid-card', classNames.row)}>
    {selectAll && <div className="idsDataGrid-cardSelect">{checkbox(row)}</div>}
    <div className="idsDataGrid-cardBody">
      {(title || aside) && <div className="idsDataGrid-cardHead">{title}{aside}</div>}
      {slot('field', 'idsDataGrid-cardFields', column => <><dt>{column.header}</dt><dd>{value(row, column)}</dd></>, 'dl')}
      {slot('action', 'idsDataGrid-cardActions', plain)}
    </div>
  </li>;
}

/** Results with the name of their column, which cards show without a header. */
function renderCardTotals<T>(columns: readonly DataGridColumn<T>[], {has, value}: DataGridTotals) {
  const results = columns.filter(column => has(column.id));
  return results.length > 0 && <dl className="idsDataGrid-cardFields">
    {results.map(column => <React.Fragment key={column.id}><dt>{column.header}</dt><dd>{value(column.id)}</dd></React.Fragment>)}
  </dl>;
}

/** The title of a group in the list, above the cards of its rows. */
export function renderDataGridCardGroup<T>({columns}: DataGridView<T>, title: DataGridGroupTitle, label: React.ReactNode, itemProps: React.LiHTMLAttributes<HTMLLIElement> & {key: string}, measure?: MeasureDataGridRow) {
  const {key, ...props} = itemProps;
  return <li {...props} key={key} ref={measure} className="idsDataGrid-cardGroup">{label}{renderCardTotals(columns, title)}</li>;
}

/** Summary rows below the list of cards. */
export function renderDataGridCardSummary<T>({id, columns}: DataGridView<T>, summaries: readonly DataGridSummary[]) {
  return summaries.map(summary => <div key={summary.id} data-grid-summary-id={summary.id} className="idsDataGrid-cardSummary" role="group" aria-labelledby={`${id}-summary-${summary.id}`}>
    <div className="idsDataGrid-summaryLabel" id={`${id}-summary-${summary.id}`}><span>{summary.label}</span> <span className="idsDataGrid-summaryScope">{summary.scope}</span></div>
    {renderCardTotals(columns, summary)}
  </div>);
}

/** Selecting the page and sorting, which the table offers in its header. */
export function renderDataGridCardBar<T>({selectAll, sorting, toolbarSize: size, disabled, text, onSort}: DataGridView<T>, sortColumns: readonly DataGridColumn<T>[]) {
  const sort = sorting[0], descending = sort?.direction === 'desc';
  const direction = text.sortDirection(descending);
  return (selectAll || sortColumns.length > 0) && <div className="idsControl idsDataGrid-cardBar" data-size={size}>
    {selectAll}
    {sortColumns.length > 0 && <div className="idsDataGrid-cardSort">
      <Select className="idsDataGrid-sortField" hideLabel size={size} label={text.sortBy} popupStrategy="fixed" disabled={disabled} value={sort ? `column:${sort.columnId}` : 'none'} onValueChange={value => onSort(value === 'none' ? [] : [{columnId:value.slice(7), direction:'asc'}])} options={[{value:'none',label:text.unsorted}, ...sortColumns.map(column => ({value:`column:${column.id}`,label:column.header}))]} />
      {sort && <IconButton size={size} variant="outline" color="secondary" label={direction} tooltip={direction} disabled={disabled} onClick={() => onSort(sorting.map((item, index) => index ? item : {...item, direction:descending ? 'asc' : 'desc'}))}>{descending ? <ArrowDownIcon /> : <ArrowUpIcon />}</IconButton>}
    </div>}
  </div>;
}
