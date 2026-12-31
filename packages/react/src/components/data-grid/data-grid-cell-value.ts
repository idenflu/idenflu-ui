import { cellDecimal, formatCellDecimal, type CellNumberProps } from '../number-field/NumberField';
import type { DataGridColumn } from './data-grid-types';

/*
 * One value in its three forms: the raw value of the row, the text a cell shows and the text an
 * editor starts from. Sorting, filtering and exports only ever read the raw value.
 */

/** NumberField reads plain decimals, but String(1e-7) has an exponent. */
export const decimalText = (value: string | number) => typeof value === 'number' && String(value).includes('e')
  ? value.toLocaleString('en-US', {useGrouping:false, maximumSignificantDigits:21}) : String(value);
const limitText = (value?: string | number) => value === undefined ? undefined : decimalText(value);

export const cellNumberProps = <T,>({numberOptions: options}: DataGridColumn<T>): CellNumberProps | undefined => options && {
  ...options, decimals:options.decimals ?? 'any', min:limitText(options.min), max:limitText(options.max), step:limitText(options.step),
};

/** A filter compares raw values, so a column whose input is converted keeps its unit and step out. */
export function filterNumberProps<T>(column: DataGridColumn<T>): CellNumberProps {
  const {prefix, suffix, step, grouping} = cellNumberProps(column) ?? {};
  return {decimals:'any', grouping:column.filterGrouping ?? grouping, ...(!column.valueParser && {prefix, suffix, step})};
}

/** The criterion of a hidden number filter, written like the cells once the column has a number format. */
export const filterNumberText = <T,>(column: DataGridColumn<T>, value: string) =>
  column.numberOptions && formatCellDecimal(value, filterNumberProps(column)) || value;

/** The text of a cell, or null when it has no value. */
export function cellText<T>(column: DataGridColumn<T>, row: T): string | number | null {
  const value = column.accessor(row);
  if (value == null || value === '') return value ?? null;
  if (column.valueFormatter) return column.valueFormatter(value, row);
  const number = cellNumberProps(column);
  return number && formatCellDecimal(decimalText(value), number) || value;
}

/** The text an editor starts from. A parser reads the shown text back, so its input has the same form. */
export function editorText<T>(column: DataGridColumn<T>, row: T): string {
  const value = column.accessor(row);
  if (value == null || value === '') return '';
  const shown = column.valueParser && column.valueFormatter && column.editor !== 'select' && column.editor !== 'date'
    ? column.valueFormatter(value, row) : undefined;
  if (column.editor !== 'number') return shown ?? String(value);
  return shown === undefined ? decimalText(value) : cellDecimal(shown, cellNumberProps(column)) ?? shown;
}

/** What a valueParser or valueSetter reported by throwing. */
export const thrownMessage = (error: unknown, fallback: string) => error instanceof Error && error.message || fallback;

/** A calculated decimal in the format of its column. */
export const aggregateText = <T,>(column: DataGridColumn<T>, value: string) => formatCellDecimal(value, cellNumberProps(column) ?? {}) ?? value;
