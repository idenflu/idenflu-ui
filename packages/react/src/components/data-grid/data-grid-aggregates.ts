import type * as React from 'react';
import { aggregateText, decimalText } from './data-grid-cell-value';
import type { DataGridAggregate, DataGridColumn } from './data-grid-types';

/** The values of a column that can be added. 0 counts, while blank and unreadable values do not. */
export function dataGridNumbers<T>(rows: readonly T[], column: DataGridColumn<T>): number[] {
  return rows.flatMap(row => {
    const value = column.accessor(row);
    if (value == null || String(value).trim() === '') return [];
    const number = Number(value);
    return Number.isFinite(number) ? [number] : [];
  });
}

/**
 * Adds decimals as whole numbers of their smallest unit. Binary fractions would turn 0.1 and 0.2 into
 * 0.30000000000000004, and rounding that away would also change large integers.
 */
function sumDecimals(values: readonly number[]) {
  const texts = values.map(decimalText);
  // Every value counts, so the result does not depend on how the rows are sorted.
  const places = texts.reduce((most, text) => Math.max(most, text.split('.')[1]?.length ?? 0), 0);
  const units = texts.reduce((sum, text) => {
    const [whole, fraction = ''] = text.split('.');
    return sum + BigInt(whole + fraction.padEnd(places, '0'));
  }, 0n);
  return {units, places};
}

/** `units` of 10^-places as a decimal, without zeros that carry no value. */
function unitsText(units: bigint, places: number) {
  const digits = String(units < 0n ? -units : units).padStart(places + 1, '0');
  const fraction = digits.slice(digits.length - places).replace(/0+$/, '');
  return `${units < 0n ? '-' : ''}${digits.slice(0, digits.length - places)}${places && fraction ? `.${fraction}` : ''}`;
}

/** Rounded half away from zero, like the cells. */
function averageText(units: bigint, places: number, count: number, shown: number) {
  const scaled = (units < 0n ? -units : units) * 10n ** BigInt(shown), divisor = BigInt(count) * 10n ** BigInt(places);
  const rounded = (scaled * 2n + divisor) / (divisor * 2n);
  return unitsText(units < 0n ? -rounded : rounded, shown);
}

/** The shown result of one column. undefined when there is no number to add. */
export function aggregateDataGridColumn<T>(aggregate: DataGridAggregate<T>, column: DataGridColumn<T>, rows: readonly T[], countText: (count: number) => string): React.ReactNode {
  if (aggregate === 'count') return countText(rows.length);
  const values = dataGridNumbers(rows, column);
  if (typeof aggregate === 'function') return aggregate({rows, values, columnId:column.id});
  if (!values.length) return undefined;
  const {units, places} = sumDecimals(values);
  if (aggregate === 'sum') return aggregateText(column, unitsText(units, places));
  // An average rarely ends, so a column without a limit keeps two decimals or as many as its values.
  const limit = column.numberOptions?.decimals;
  const shown = typeof limit === 'number' ? Number.isInteger(limit) ? Math.max(0, Math.min(6, limit)) : 0 : Math.max(2, places);
  return aggregateText(column, averageText(units, places, values.length, shown));
}
