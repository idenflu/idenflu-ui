import * as React from 'react';
import { CellEditor } from './data-grid-cell-editor';
import { dataGridExportValue, isDataGridColumnExported, saveDataGridFile, type DataGridExportColumn, type DataGridFileMessages } from './data-grid-file';
import { dataAttributes } from '../../shared/forwarded-props';

/** CSV에 저장할 열입니다. DataGridColumn을 그대로 전달할 수 있습니다. */
export interface DataGridCsvColumn<T> extends DataGridExportColumn<T> {}

export interface DataGridCsvOptions<T> {
  /** 저장할 행입니다. 받은 순서 그대로 저장하므로 검색과 정렬은 먼저 적용합니다. */
  rows: readonly T[];
  /** 저장할 열입니다. 배열 순서대로 저장합니다. */
  columns: readonly DataGridCsvColumn<T>[];
}

function csvCell(value: string | number | null | undefined) {
  let text = value == null ? '' : String(value);
  // Spreadsheet applications may evaluate formula-like text, even after spaces.
  // Real numbers retain their numeric value, including legitimate negatives.
  if (typeof value === 'string' && (/^[\t\r\n]/.test(text) || /^[\u0000-\u0020]*[=+\-@]/.test(text))) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * CSV 문자열을 만듭니다. 서버에서도 사용할 수 있습니다. Excel이 한글을 읽도록 BOM을 넣고, 수식으로
 * 시작하는 문자열 앞에는 작은따옴표를 붙입니다.
 */
export function createDataGridCsv<T>({ rows, columns: allColumns }: DataGridCsvOptions<T>) {
  const columns = allColumns.filter(isDataGridColumnExported);
  const lines = [columns.map(column => csvCell(column.header)).join(',')];
  for (const row of rows) lines.push(columns.map(column => csvCell(dataGridExportValue(column, row))).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export interface DownloadDataGridCsvOptions<T> extends DataGridCsvOptions<T> {
  /**
   * 저장할 때 제안할 파일 이름입니다. .csv 확장자가 없으면 붙입니다.
   * @defaultValue 'data-grid.csv'
   */
  fileName?: string;
  /**
   * 저장 대화상자의 문구입니다.
   * @defaultValue 한국어 문구
   */
  messages?: Partial<DataGridFileMessages>;
}

/**
 * 저장 위치를 묻고 CSV 파일을 저장합니다. 저장 대화상자를 지원하지 않는 브라우저에서는 다운로드합니다.
 * 버튼 클릭처럼 사용자가 조작할 때 호출합니다.
 */
export async function downloadDataGridCsv<T>({ fileName = 'data-grid.csv', messages, ...options }: DownloadDataGridCsvOptions<T>) {
  return saveDataGridFile({format:'csv',fileName,messages,createBlob:()=>new Blob([createDataGridCsv(options)],{type:'text/csv;charset=utf-8'})});
}

export interface DataGridCellEditorProps {
  /**
   * 입력 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  /** 처음 표시할 값입니다. 이후에는 입력한 값을 편집기가 관리합니다. */
  value: string;
  /** 입력의 접근 가능한 이름입니다. 저장과 취소 버튼의 이름에도 사용합니다. */
  label: string;
  /**
   * 입력의 종류입니다. number는 숫자가 아닌 값을 저장하지 않습니다.
   * @defaultValue 'text'
   */
  type?: 'text' | 'number';
  /**
   * 저장하기 전에 값을 검사합니다. 문자열을 반환하면 저장하지 않고 오류로 표시합니다.
   * @defaultValue undefined
   */
  validate?: (value: string) => string | undefined;
  /** Enter나 저장 버튼으로 검사를 통과한 값을 저장할 때 호출합니다. */
  onCommit: (value: string) => void;
  /** Escape나 취소 버튼으로 편집을 취소할 때 호출합니다. */
  onCancel: () => void;
}

/**
 * 저장과 취소 버튼이 있는 셀 입력입니다. 값을 반영하고 포커스를 되돌리는 일은 사용하는 쪽에서
 * 처리합니다. ref는 입력을 가리킵니다.
 */
export const DataGridCellEditor = React.forwardRef<
  HTMLInputElement,
  DataGridCellEditorProps
>(function DataGridCellEditor({ id, value, label, type, validate, onCommit, onCancel, ...rest }, ref) {
  return <CellEditor value={value} label={label} type={type} validate={validate} onCommit={next => onCommit(next)} onCancel={onCancel} inputProps={{...dataAttributes(rest), id, ref}} />;
});
