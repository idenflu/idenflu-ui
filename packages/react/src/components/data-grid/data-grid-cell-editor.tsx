import * as React from 'react';
import { CheckIcon, XIcon } from '../../icons';
import { setDataFlag } from '../../shared/data-flag';
import { clampPopupPosition, popupViewport, useAnchoredPopup } from '../../shared/popup-position';
import { dateKey, parseDate } from '../date-picker/date-utils';
import { DatePicker } from '../date-picker/DatePicker';
import { IconButton } from '../icon-button/IconButton';
import { useLocale } from '../locale/LocaleProvider';
import { NumberFieldControl, cellDecimal } from '../number-field/NumberField';
import { Select } from '../select/Select';
import type { DataGridEditorOption, DataGridEditorProps } from './data-grid-types';

/** What the grid asks of the open editor. */
export interface CellEditorHandle {
  /** The value differs from the row, so leaving would lose it. */
  dirty: () => boolean;
  /** The group takes focus instead of its control while the user types in a search or filter. */
  focus: (group?: boolean) => void;
}

export interface CellEditorProps {
  label: string;
  /** The value of the row. */
  value: string;
  /** An unsaved value to continue from. */
  draft?: string;
  type?: 'text' | 'number' | 'select' | 'date' | ((editor: DataGridEditorProps) => React.ReactNode);
  options?: readonly DataGridEditorOption[];
  validate?: (value: string) => string | undefined;
  /** Every value that passed the checks, and whether it differs from the row. */
  onCommit: (value: string, changed: boolean) => void;
  /** Undefined at a boundary, where Tab stays in the native focus order. */
  tabCommit?: (step: 1 | -1) => CellEditorProps['onCommit'] | undefined;
  onCancel: () => void;
  /** The app has not answered yet. */
  saving?: boolean;
  /** The last answer that refused the draft. A new object is a new refusal. */
  failure?: {message: string};
  /** The grid refused to leave the unsaved draft. */
  notice?: string;
  handle?: React.Ref<CellEditorHandle>;
  inputProps?: { id?: string } & React.RefAttributes<HTMLInputElement>;
}

/** Float above a clipped table without moving the buttons out of the editor's focus order. */
function placeActions(anchor: HTMLElement, actions: HTMLElement, view: Window) {
  const rect = anchor.getBoundingClientRect();
  const box = actions.getBoundingClientRect();
  const viewport = popupViewport(actions, view);
  const scroll = anchor.closest('.idsDataGrid-scroll');
  const area = scroll?.getBoundingClientRect() ?? viewport;
  const left = Math.max(viewport.left, area.left), right = Math.min(viewport.right, area.right);
  const bottom = Math.min(viewport.bottom, area.bottom);
  const top = Math.max(viewport.top, area.top, scroll?.querySelector('thead')?.getBoundingClientRect().bottom ?? 0);
  const hidden = rect.right <= left || rect.left >= right || rect.bottom <= top || rect.top >= bottom;
  setDataFlag(actions, 'data-offscreen', hidden);
  if (hidden) return;
  const start = view.getComputedStyle(anchor).direction === 'rtl' ? rect.right - box.width : rect.left;
  const gap = 6;
  const above = rect.top - gap - box.height;
  const below = rect.bottom + gap;
  // Prefer staying inside the grid. Very short grids can use the surrounding page.
  const flip = below + box.height > bottom && (above >= top ||
    (below + box.height > viewport.bottom && above >= viewport.top));
  actions.style.left = clampPopupPosition(start, left, right, box.width) + 'px';
  actions.style.top = clampPopupPosition(flip ? above : below, viewport.top, viewport.bottom, box.height) + 'px';
}

/** One draft with its checks, save, cancel and focus, whatever control edits the value. */
export function CellEditor({label, value, draft: unsaved = value, type = 'text', options = [], validate, onCommit, tabCommit, onCancel, saving = false, failure, notice, handle, inputProps}: CellEditorProps) {
  const text = useLocale().messages.dataGrid;
  const [draft, setDraft] = React.useState(unsaved);
  // A row that changes underneath does not turn an untouched editor into a draft.
  const [start] = React.useState(value);
  const [error, setError] = React.useState<{message: string; refused?: boolean} | null>(null);
  const group = React.useRef<HTMLDivElement>(null);
  const actions = React.useRef<HTMLDivElement>(null);
  // The standalone DataGridCellEditor has no grid viewport and keeps its inline actions.
  useAnchoredPopup(!!handle, group, actions, placeActions);
  const id = React.useId();
  // The control comes before the buttons of the editor. Fields also hold inputs for forms only.
  const control = () => group.current!.querySelector<HTMLInputElement>(':is(input, button, select, textarea, [tabindex]):not([tabindex="-1"], [aria-hidden="true"])')!;
  // The field may hold an incomplete date or decimal that has not been published.
  const current = () => type === 'date' || type === 'number' ? control().value : draft;
  const dirty = () => current() !== start;
  React.useImperativeHandle(handle, () => ({dirty, focus:onGroup => (onGroup ? group.current : control())?.focus()}));
  React.useEffect(() => {
    const element = control();
    element.focus();
    if (type === 'text' || type === 'number') element.select();
    // Reveal the entire field, including its stepper and calendar button.
    if (handle) group.current?.scrollIntoView?.({block:'nearest', inline:'nearest'});
  }, []);
  React.useEffect(() => { if (failure) setError({...failure, refused:true}); }, [failure]);

  const change = (next: string) => { setDraft(next); setError(null); };
  const commit = (next = current(), save = onCommit) => {
    if (saving) return;
    const date = type === 'date' && next !== start ? parseDate(next) : undefined;
    // The date picker explains an unreadable date itself.
    if (date === null && next.trim()) { control().focus(); return; }
    if (date !== undefined) next = date ? dateKey(date) : '';
    const normalized = type === 'number' ? cellDecimal(next) : next;
    const issue = normalized === undefined ? text.invalidNumber : validate?.(normalized);
    // The buttons wait for the answer, so focus continues in the control.
    if (issue || group.current!.contains(group.current!.ownerDocument.activeElement)) control().focus();
    setError(issue ? {message:issue} : null);
    if (!issue && normalized !== undefined) save(normalized, normalized !== start && normalized !== value);
  };
  const descriptionId = `data-grid-editor-${id}-message`;
  const described = {'aria-invalid':error && !error.refused ? true : undefined, 'aria-describedby':error || saving || notice ? descriptionId : undefined} as const;
  const field = {...described, className:'idsDataGrid-editorField', hideLabel:true, label, readOnly:saving} as const;
  const empty = options.find(option => !option.value);
  return <div ref={group} className="idsControl idsDataGrid-editor" data-editor={typeof type === 'string' ? type : 'custom'} data-size="sm" role="group" tabIndex={-1} aria-label={text.editor(label)} aria-busy={saving || undefined}
    onInput={type === 'number' || type === 'date' ? () => setError(null) : undefined}
    onKeyDown={event => {
    const {key, nativeEvent, target} = event;
    // An open list or calendar takes its keys first.
    if (nativeEvent.isComposing || nativeEvent.keyCode === 229 || event.currentTarget.querySelector('[aria-expanded="true"]')) return;
    if (key === 'Tab' && tabCommit && !saving && !event.defaultPrevented &&
        !event.ctrlKey && !event.altKey && !event.metaKey && target === control()) {
      const save = tabCommit(event.shiftKey ? -1 : 1);
      if (!save) return;
      event.preventDefault();
      event.stopPropagation();
      commit(current(), save);
      return;
    }
    // Enter opens a list, and saves once another option was chosen.
    if (key === 'Enter' ? !(target as Element).matches('input') && !(dirty() && (target as Element).matches('[role="combobox"]')) : key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    if (key === 'Enter') commit(); else onCancel();
  }}>
    {typeof type === 'function' ? <div className="idsDataGrid-editorField">{type({label, value:draft, onValueChange:change, commit, cancel:onCancel, readOnly:saving, inputProps:described})}</div>
      : type === 'select' ? <Select {...field} size="sm" value={draft} onValueChange={change} emptyOptionLabel={empty?.label} options={empty ? options.filter(option => option.value) : options} />
      : type === 'date' ? <DatePicker {...field} size="sm" defaultValue={unsaved} onValueChange={next => change(next ?? '')} />
      : type === 'number' ? <NumberFieldControl {...inputProps} {...field} cellEditor size="sm" hideStepper={!handle} decimals="any" defaultValue={unsaved} onValueChange={() => setError(null)} />
      : <input {...inputProps} {...described} className="idsField-input" aria-label={label} type={type} readOnly={saving} value={draft} onChange={event => change(event.target.value)} />}
    <div ref={actions} className="idsDataGrid-editorControls" data-overlay={handle ? true : undefined} data-grid-ignore-row-click="true">
      <IconButton className="idsDataGrid-editorButton" type="button" size="sm" variant="soft" color="primary" label={text.save(label)} loading={saving} onClick={() => commit()}><CheckIcon /></IconButton>
      <IconButton className="idsDataGrid-editorButton" type="button" size="sm" label={text.cancel(label)} disabled={saving} onClick={onCancel}><XIcon /></IconButton>
    </div>
    {error ? <p className="idsDataGrid-editorError" id={descriptionId} role="alert">{error.message}</p>
      : (saving || notice) && <p className="idsDataGrid-editorNotice" id={descriptionId} role={saving ? 'status' : 'alert'}>{saving ? text.saving : notice}</p>}
  </div>;
}
