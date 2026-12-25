import type * as React from 'react';
import type { DataGridMessages } from '../locale/messages';
import type { DataGridClassNames, DataGridColumn, DataGridSort } from './data-grid-types';

/** What the table and the cards share: one result, one selection and one way to draw a value. */
export interface DataGridView<T> {
  id: string;
  label: string;
  /** Visible columns in display order. */
  columns: readonly DataGridColumn<T>[];
  getRowId: (row: T) => string;
  classNames: DataGridClassNames;
  sorting: readonly DataGridSort[];
  onSort: (sorting: DataGridSort[]) => void;
  toolbarSize: 'sm' | 'md' | 'lg';
  /** Sorting waits for rows. */
  disabled: boolean;
  text: Required<DataGridMessages>;
  /** The checkbox of the whole page. False when rows are not selectable. */
  selectAll: React.ReactNode;
  checkbox: (row: T) => React.ReactNode;
  /** The value of a column with its edit button, or the editor in its place. */
  value: (row: T, column: DataGridColumn<T>) => React.ReactNode;
}

export type MeasureDataGridRow = (element: HTMLElement | null) => void;
export const joinClass = (base: string, extra?: string) => extra ? `${base} ${extra}` : base;
