import * as React from 'react';
import { Icon } from '../icon/Icon';
import { IconButton } from '../icon-button/IconButton';
import { DataGridEditorNoticeContext } from './data-grid-editor-notice';
import { dataGridExportValue, isDataGridColumnExported, saveDataGridFile, type DataGridExportColumn, type DataGridFileMessages } from './data-grid-file';
import { useLocale } from '../locale/LocaleProvider';

export interface DataGridCsvColumn<T> extends DataGridExportColumn<T> {}

export interface DataGridCsvOptions<T> {
  rows: readonly T[];
  columns: readonly DataGridCsvColumn<T>[];
}

function csvCell(value: string | number | null | undefined) {
  let text = value == null ? '' : String(value);
  // Spreadsheet applications may evaluate formula-like text, even after spaces.
  // Real numbers retain their numeric value, including legitimate negatives.
  if (typeof value === 'string' && (/^[\t\r\n]/.test(text) || /^[\u0000-\u0020]*[=+\-@]/.test(text))) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Creates UTF-8 BOM CSV. The caller supplies the intended rows and columns. */
export function createDataGridCsv<T>({ rows, columns: allColumns }: DataGridCsvOptions<T>) {
  const columns = allColumns.filter(isDataGridColumnExported);
  const lines = [columns.map(column => csvCell(column.header)).join(',')];
  for (const row of rows) lines.push(columns.map(column => csvCell(dataGridExportValue(column, row))).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export interface DownloadDataGridCsvOptions<T> extends DataGridCsvOptions<T> {
  fileName?: string;
  /** Text of the save dialog. Defaults to Korean. */
  messages?: Partial<DataGridFileMessages>;
}

/** Prompts for a local save destination, falling back to a named browser download. */
export async function downloadDataGridCsv<T>({ fileName = 'data-grid.csv', messages, ...options }: DownloadDataGridCsvOptions<T>) {
  return saveDataGridFile({format:'csv',fileName,messages,createBlob:()=>new Blob([createDataGridCsv(options)],{type:'text/csv;charset=utf-8'})});
}

export interface DataGridCellEditorProps {
  value: string;
  label: string;
  type?: 'text' | 'number';
  validate?: (value: string) => string | undefined;
  onCommit: (value: string) => void;
  onCancel: () => void;
}

/** Explicit save/cancel editor. Focus restoration and row updates belong to the grid. ref is the input. */
export const DataGridCellEditor = React.forwardRef<
  HTMLInputElement,
  DataGridCellEditorProps
>(function DataGridCellEditor({ value, label, type = 'text', validate, onCommit, onCancel }, ref) {
  const text = useLocale().messages.dataGrid;
  const [draft, setDraft] = React.useState(value);
  const [error, setError] = React.useState('');
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current!, []);
  const notice = React.useContext(DataGridEditorNoticeContext);
  const id = React.useId();
  const errorId = `data-grid-editor-${id}-error`;
  const noticeId = `data-grid-editor-${id}-notice`;
  React.useEffect(() => { input.current?.focus(); input.current?.select(); }, []);
  const commit = () => {
    const numberIssue = type === 'number' && (input.current?.validity.badInput || (draft.trim() !== '' && !Number.isFinite(Number(draft))));
    const issue = numberIssue ? text.invalidNumber : validate?.(draft);
    if (issue) { setError(issue); input.current?.focus(); return; }
    setError('');
    onCommit(draft);
  };
  return <div className="idsControl idsDataGrid-editor" data-size="md" role="group" tabIndex={-1} aria-label={text.editor(label)} onKeyDown={event => {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onCancel(); }
    else if (event.key === 'Enter' && event.target === input.current) { event.preventDefault(); event.stopPropagation(); commit(); }
  }}>
    <input ref={input} className="idsField-input" aria-label={label} type={type} step={type === 'number' ? 'any' : undefined}
      value={draft} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : notice ? noticeId : undefined}
      onChange={event => { setDraft(event.target.value); setError(''); }} />
    <div className="idsDataGrid-editorControls">
      <IconButton type="button" size="md" label={text.save(label)} onClick={commit}><Icon name="check" /></IconButton>
      <IconButton type="button" size="md" label={text.cancel(label)} onClick={onCancel}><Icon name="x" /></IconButton>
    </div>
    {error ? <p className="idsDataGrid-editorError" id={errorId} role="alert">{error}</p>
      : notice && <p className="idsDataGrid-editorNotice" id={noticeId} role="alert">{notice}</p>}
  </div>;
});
