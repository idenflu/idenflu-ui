import * as React from 'react';
import { EditIcon, WarningIcon } from '../../icons';
import { IconButton } from '../icon-button/IconButton';
import type { DataGridMessages } from '../locale/messages';
import { DecorativeRing } from '../spinner/SpinnerRing';
import { CellEditor, type CellEditorHandle } from './data-grid-cell-editor';
import { isDataGridCellEditable } from './data-grid-cell-spans';
import { cellNumberProps, editorText, thrownMessage } from './data-grid-cell-value';
import type { DataGridCellEdit, DataGridColumn, DataGridProps } from './data-grid-types';

interface EditingCell {
  rowId: string;
  columnId: string;
  /** The layout the edit started in. */
  cards: boolean;
}

/** Card slots are rendered by role, then by display order within the slot. */
function cardEditOrder<T>(columns: readonly DataGridColumn<T>[]) {
  const lead = columns.some(column => column.card === 'title') ? undefined : columns.find(column => !column.card);
  return ['title', 'aside', 'field', 'action'].flatMap(slot =>
    columns.filter(column => (column === lead ? 'title' : column.card ?? 'field') === slot));
}

/** An edit on its way to the server, or one that the server refused. */
interface UnsavedCell {
  /** The text as it was typed, so a retry converts it once like the first attempt. */
  draft: string;
  failure?: {message: string};
}

const cellKey = (rowId: string, columnId: string) => JSON.stringify([rowId, columnId]);

interface EditingOptions<T> extends Pick<DataGridProps<T>, 'onCellEdit' | 'onCellSave' | 'editOnTab'> {
  rows: readonly T[];
  columns: readonly DataGridColumn<T>[];
  getRowId: (row: T) => string;
  /** Names the row in its edit buttons. */
  rowLabel: (row: T) => string;
  /** The grid is narrow enough for cards. */
  narrow: boolean;
  text: Required<DataGridMessages>;
}

/**
 * The cell being edited, the guard that keeps its unsaved draft and the focus that returns to
 * its edit button. The table and the cards render the same buttons and editors from here.
 */
export function useDataGridEditing<T>(
  root: React.RefObject<HTMLDivElement | null>, scroll: React.RefObject<HTMLDivElement | null>,
  {getRowId, rowLabel, onCellEdit, onCellSave, narrow, text, editOnTab, rows, columns}: EditingOptions<T>,
) {
  const [editing, setEditing] = React.useState<EditingCell | null>(null);
  // Turning a phone while a cell is edited would remount the editor and lose the draft.
  const cards = editing ? editing.cards : narrow;
  const restoreEditor = React.useRef<string | null>(null);
  const editor = React.useRef<CellEditorHandle>(null);
  // Unsaved values stay with their cell while its row is sorted, paged or reloaded. The ref
  // refuses a second request before the first one is rendered.
  const [unsaved, setUnsaved] = React.useState<ReadonlyMap<string, UnsavedCell>>(() => new Map());
  const pending = React.useRef(new Set<string>());
  const [message, setMessage] = React.useState('');
  // The last move that an unsaved draft refused. Each refusal returns focus to the editor and
  // its count remounts multi-select filters, whose lists stay open after a choice.
  const [refusal, setRefusal] = React.useState<{editing: EditingCell; typing: boolean; count: number} | null>(null);

  /**
   * Leaving an edited cell would discard its draft, so the move is refused and the editor
   * asks to save or cancel first. App changes to rows or controlled props are not refused.
   */
  const keepsDraft = (typing = false) => {
    if (!editing || pending.current.has(cellKey(editing.rowId, editing.columnId)) || !editor.current?.dirty()) return false;
    setRefusal(previous => ({editing, typing, count: (previous?.count ?? 0) + 1}));
    return true;
  };
  React.useEffect(() => {
    // The next keys of a search or filter must not end up in the draft, so typing moves
    // to the editor group instead of its input.
    if (refusal) editor.current?.focus(refusal.typing);
  }, [refusal]);
  React.useEffect(() => {
    if (editing || !restoreEditor.current) return;
    const key = restoreEditor.current;
    restoreEditor.current = null;
    const button = [...(root.current?.querySelectorAll<HTMLButtonElement>('[data-grid-edit]') || [])].find(item => item.dataset.gridEdit === key);
    (button || scroll.current)?.focus();
  }, [editing, root, scroll]);
  // Only a mounted, still editable cell owns this handle. Losing a row, a column
  // or permission to edit must also end the draft, even if the row ID is unchanged.
  const ownsFocus = () => {
    const active = root.current?.ownerDocument.activeElement;
    return !active || active.tagName === 'BODY' || !!root.current?.contains(active.closest('.idsDataGrid-editor'));
  };
  React.useEffect(() => {
    if (editing && !editor.current) {
      if (ownsFocus()) restoreEditor.current = cellKey(editing.rowId, editing.columnId);
      setEditing(null);
    }
  });

  const finish = (key: string, next?: EditingCell) => {
    if (next) {
      setEditing(next);
      return;
    }
    restoreEditor.current = key;
    setEditing(null);
  };
  const keepUnsaved = (key: string, cell?: UnsavedCell) => setUnsaved(previous => {
    const next = new Map(previous);
    if (cell) next.set(key, cell); else next.delete(key);
    return next;
  });
  /** The answer may arrive after the user moved on, so it only touches its own cell. */
  const answer = (key: string, draft: string, name: readonly [string, string], next?: EditingCell, failure?: {message: string}) => {
    pending.current.delete(key);
    keepUnsaved(key, failure && {draft, failure});
    const open = editing && cellKey(editing.rowId, editing.columnId) === key;
    if (!failure || !open) setMessage(failure ? `${text.cellSaveFailed(...name)}. ${failure.message}` : text.cellSaved(...name));
    if (failure || !open) return;
    if (ownsFocus()) finish(key, next); else setEditing(null);
  };
  const latestAnswer = React.useRef(answer);
  React.useEffect(() => { latestAnswer.current = answer; });
  const commit = (row: T, column: DataGridColumn<T>, value: string, changed: boolean, draft: string, next?: EditingCell): string | void => {
    const rowId = getRowId(row), key = cellKey(rowId, column.id), change: DataGridCellEdit<T> = {row, rowId, columnId:column.id, value};
    if (changed && column.valueSetter && !pending.current.has(key)) {
      try { change.nextRow = column.valueSetter(row, value); } catch (error) { return thrownMessage(error, text.saveFailed); }
    }
    // A Tab through an untouched cell is navigation, not a save request. Neither is an untouched
    // value that the column would convert or write into its row.
    if (!onCellSave && (changed || !(next || column.valueParser || column.valueSetter))) onCellEdit?.(change);
    if (!onCellSave || !changed) { keepUnsaved(key); finish(key, next); return; }
    if (pending.current.has(key)) return;
    pending.current.add(key);
    keepUnsaved(key, {draft});
    setMessage('');
    const settle = (failure?: {message: string}) => latestAnswer.current(key, draft, [rowLabel(row), column.header], next, failure);
    new Promise<Awaited<ReturnType<typeof onCellSave>>>(resolve => resolve(onCellSave(change)))
      .then(result => settle(result?.error ? {message:text.saveRefused(result.error)} : undefined), () => settle({message:text.saveFailed}));
  };
  const canEdit = (row: T, column: DataGridColumn<T>) =>
    !!(onCellEdit || onCellSave) && isDataGridCellEditable(column, row);
  // Work from the displayed page, including virtual rows not yet mounted.
  const adjacent = (row: T, column: DataGridColumn<T>, step: 1 | -1) => {
    const order = cards ? cardEditOrder(columns) : columns;
    const start = rows.indexOf(row) * order.length + order.indexOf(column);
    for (let i = start + step; i >= 0 && i < rows.length * order.length; i += step) {
      const item = rows[Math.floor(i / order.length)], field = order[i % order.length];
      if (canEdit(item, field) && !pending.current.has(cellKey(getRowId(item), field.id)))
        return {rowId:getRowId(item), columnId:field.id, cards};
    }
  };
  /** The editor in place of the cell value, or undefined while the cell is not edited. */
  const renderEditor = (row: T, column: DataGridColumn<T>): React.ReactNode => {
    if (editing?.columnId !== column.id || editing.rowId !== getRowId(row) || !canEdit(row, column)) return undefined;
    const key = cellKey(editing.rowId, column.id), cell = unsaved.get(key), {editor: type, editorOptions: options = column.filterOptions, valueParser} = column;
    return <CellEditor key={key} handle={editor} label={column.header} value={String(column.accessor(row) ?? '')} startText={editorText(column, row)} draft={cell?.draft} type={typeof type === 'function' ? props => type(props, row) : type} options={typeof options === 'function' ? options(row) : options}
      number={cellNumberProps(column)} parse={valueParser && (value => valueParser(value, row))} validate={value => column.validate?.(value, row)} saving={!!cell && !cell.failure} failure={cell?.failure} notice={refusal?.editing === editing ? text.unsavedEdit : ''}
      tabCommit={editOnTab ? step => {
        const next = adjacent(row, column, step);
        return next && ((value, changed, draft) => commit(row, column, value, changed, draft, next));
      } : undefined}
      onCommit={(value, changed, draft) => commit(row, column, value, changed, draft)}
      onCancel={() => { if (!pending.current.has(key)) keepUnsaved(key); finish(key); }} />;
  };
  const renderEditButton = (row: T, column: DataGridColumn<T>): React.ReactNode => {
    if (!canEdit(row, column)) return false;
    const rowId = getRowId(row), key = cellKey(rowId, column.id), cell = unsaved.get(key), failure = cell?.failure;
    const label = (failure ? text.cellSaveFailed : cell ? text.cellSaving : text.editCell)(rowLabel(row), column.header);
    const start = () => { if (!keepsDraft()) setEditing({rowId,columnId:column.id,cards}); };
    return <IconButton type="button" className="idsDataGrid-editButton" aria-keyshortcuts="F2"
      onKeyDown={event => {
        if (event.key === 'F2' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          start();
        }
      }} data-grid-edit={key} color={failure ? 'danger' : undefined} label={label} title={failure?.message} onClick={start}>{failure ? <WarningIcon /> : cell ? <DecorativeRing size="sm" /> : <EditIcon />}</IconButton>;
  };

  return {
    /** The edited cell, or null. */
    editing,
    cards,
    keepsDraft,
    /** Remounts filters whose own state must drop a refused choice. */
    refusalCount: refusal?.count,
    renderEditor,
    renderEditButton,
    /** The last answer to a saved cell, for assistive technology. */
    saveMessage: onCellSave && message,
  };
}
