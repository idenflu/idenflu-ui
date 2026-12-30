import type * as React from 'react';
import type { DataGridMessages } from '../locale/messages';
import { aggregateDataGridColumn } from './data-grid-aggregates';
import type { DataGridItem, DataGridRowGroupNode } from './data-grid-row-groups';
import type { DataGridAggregate, DataGridColumn, DataGridRowGrouping, DataGridSummaryRow } from './data-grid-types';

/** A line of results below their columns: the subtotals of a group or one summary row. */
export interface DataGridTotals {
  /** Whether the line shows a result in this column, even an unavailable one. */
  has: (columnId: string) => boolean;
  value: (columnId: string) => React.ReactNode;
}
export interface DataGridGroupTitle extends DataGridTotals {
  /** Titles of the groups around this one. */
  parents: string;
  title: string;
  count: string;
}
export interface DataGridSummary extends DataGridTotals {
  id: string;
  label: React.ReactNode;
  scope: string;
}

type Text = Required<DataGridMessages>;
type Values = Readonly<Record<string, React.ReactNode>> | undefined;
type Aggregates<T> = Readonly<Record<string, DataGridAggregate<T>>> | undefined;

const own = (values: object | undefined, key: string) => !!values && Object.prototype.hasOwnProperty.call(values, key);
const shown = (value: React.ReactNode, text: Text) => value == null || typeof value === 'boolean' || value === '' ? <span className="idsDataGrid-emptyValue">
  <span aria-hidden="true">—</span><span className="idsDataGrid-visuallyHidden">{text.summaryUnavailable}</span>
</span> : value;

/** Results of the app come first. Without known rows, nothing is calculated from the ones at hand. */
function totals<T>(columns: readonly DataGridColumn<T>[], aggregates: Aggregates<T>, values: Values, rows: readonly T[] | undefined, text: Text): DataGridTotals {
  const results = new Map<string, React.ReactNode>();
  return {
    has: id => own(aggregates, id) || own(values, id),
    value: id => {
      if (!results.has(id)) {
        const column = columns.find(item => item.id === id);
        results.set(id, shown(own(values, id) ? values![id] : rows && column && own(aggregates, id) ? aggregateDataGridColumn(aggregates![id], column, rows, text.rowCount) : undefined, text));
      }
      return results.get(id);
    },
  };
}

/** Titles and subtotals of the groups, calculated once however often scrolling renders them. */
export function describeDataGridGroups<T>(columns: readonly DataGridColumn<T>[], grouping: DataGridRowGrouping<T>, /** Rows of the group may be missing. */ partial: boolean, text: Text) {
  const known = new WeakMap<DataGridRowGroupNode<T>, DataGridTotals & {count?: number}>();
  return ({group, shown: onPage}: Extract<DataGridItem<T>, {group: object}>): DataGridGroupTitle => {
    let result = known.get(group);
    if (!result) {
      const {id, columnId, keys, rows} = group, given = grouping.getGroupValues?.({id, columnId, keys, rows});
      result = {
        ...totals(columns, grouping.aggregates, given ? given.values ?? {} : undefined, given ? undefined : rows, text),
        count:given?.count ?? (partial ? undefined : rows.length),
      };
      known.set(group, result);
    }
    const labels = group.labels.map(label => label ?? text.groupBlank), {count} = result;
    return {
      ...result, parents:labels.slice(0, -1).join(' '), title:labels[labels.length - 1],
      count:[count !== undefined && text.rowCount(count), count !== onPage && text.groupPageCount(onPage)].filter(Boolean).join(' · '),
    };
  };
}

/** Rows of each scope. `rows` is missing where the grid did not receive all of them. */
export type DataGridSummaryScopes<T> = Record<NonNullable<DataGridSummaryRow<T>['scope']>, {rows?: readonly T[]; count: number}>;

export function summarizeDataGridRows<T>(columns: readonly DataGridColumn<T>[], summaryRows: readonly DataGridSummaryRow<T>[], scopes: DataGridSummaryScopes<T>, text: Text): DataGridSummary[] {
  return summaryRows.map(({id, label, scope = 'filtered', aggregates, values}) => {
    const {rows, count} = scopes[scope], result = totals(columns, aggregates, values, rows, text);
    return {
      ...result, id, label:label ?? text.summary, scope:text.summaryScope(scope, count),
      // A server that sends one page still tells how many rows there are.
      value:columnId => !rows && !own(values, columnId) && own(aggregates, columnId) && aggregates![columnId] === 'count' ? text.rowCount(count) : result.value(columnId),
    };
  });
}
