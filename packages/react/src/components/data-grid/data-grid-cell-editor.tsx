import * as React from 'react';
import { CheckIcon, XIcon } from '../../icons';
import { dateKey, parseDate } from '../date-picker/date-utils';
import { DatePicker } from '../date-picker/DatePicker';
import { IconButton } from '../icon-button/IconButton';
import { useLocale } from '../locale/LocaleProvider';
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
  onCancel: () => void;
  /** The app has not answered yet. */
  saving?: boolean;
  /** The last answer that refused the draft. A new object is a new refusal. */
  failure?: {message: string};
  /** The grid refused to leave the unsaved draft. */
  notice?: string;
  handle?: React.Ref<CellEditorHandle>;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement> & React.RefAttributes<HTMLInputElement>;
}

/** One draft with its checks, save, cancel and focus, whatever control edits the value. */
export function CellEditor({label, value, draft: unsaved = value, type = 'text', options = [], validate, onCommit, onCancel, saving = false, failure, notice, handle, inputProps}: CellEditorProps) {
  const text = useLocale().messages.dataGrid;
  const [draft, setDraft] = React.useState(unsaved);
  // A row that changes underneath does not turn an untouched editor into a draft.
  const [start] = React.useState(value);
  const [error, setError] = React.useState<{message: string; refused?: boolean} | null>(null);
  const group = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  // The control comes before the buttons of the editor. Fields also hold inputs for forms only.
  const control = () => group.current!.querySelector<HTMLInputElement>(':is(input, button, select, textarea, [tabindex]):not([tabindex="-1"], [aria-hidden="true"])')!;
  /** A date picker only reports readable dates, and its text must stay fixable. */
  const current = () => type === 'date' ? control().value : draft;
  const dirty = () => current() !== start || (type === 'number' && control().validity.badInput);
  React.useImperativeHandle(handle, () => ({dirty, focus:onGroup => (onGroup ? group.current : control())?.focus()}));
  React.useEffect(() => {
    const element = control();
    element.focus();
    if (type === 'text' || type === 'number') element.select();
  }, []);
  React.useEffect(() => { if (failure) setError({...failure, refused:true}); }, [failure]);

  const change = (next: string) => { setDraft(next); setError(null); };
  const commit = (next = current()) => {
    if (saving) return;
    const date = type === 'date' && next !== start ? parseDate(next) : undefined;
    // The date picker explains an unreadable date itself.
    if (date === null && next.trim()) { control().focus(); return; }
    if (date !== undefined) next = date ? dateKey(date) : '';
    const issue = type === 'number' && (control().validity.badInput || (next.trim() !== '' && !Number.isFinite(Number(next)))) ? text.invalidNumber : validate?.(next);
    // The buttons wait for the answer, so focus continues in the control.
    if (issue || group.current!.contains(group.current!.ownerDocument.activeElement)) control().focus();
    setError(issue ? {message:issue} : null);
    if (!issue) onCommit(next, next !== start && next !== value);
  };
  const descriptionId = `data-grid-editor-${id}-message`;
  const described = {'aria-invalid':error && !error.refused ? true : undefined, 'aria-describedby':error || saving || notice ? descriptionId : undefined} as const;
  const field = {...described, className:'idsDataGrid-editorField', hideLabel:true, label, readOnly:saving} as const;
  const empty = options.find(option => !option.value);
  return <div ref={group} className="idsControl idsDataGrid-editor" data-size="md" role="group" tabIndex={-1} aria-label={text.editor(label)} aria-busy={saving || undefined} onKeyDown={event => {
    const {key, nativeEvent, target} = event;
    // An open list or calendar takes its keys first.
    if (nativeEvent.isComposing || nativeEvent.keyCode === 229 || event.currentTarget.querySelector('[aria-expanded="true"]')) return;
    // Enter opens a list, and saves once another option was chosen.
    if (key === 'Enter' ? !(target as Element).matches('input') && !(dirty() && (target as Element).matches('[role="combobox"]')) : key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    if (key === 'Enter') commit(); else onCancel();
  }}>
    {typeof type === 'function' ? <div className="idsDataGrid-editorField">{type({label, value:draft, onValueChange:change, commit, cancel:onCancel, readOnly:saving, inputProps:described})}</div>
      : type === 'select' ? <Select {...field} size="md" value={draft} onValueChange={change} emptyOptionLabel={empty?.label} options={empty ? options.filter(option => option.value) : options} />
      : type === 'date' ? <DatePicker {...field} size="md" defaultValue={unsaved} onValueChange={next => change(next ?? '')} />
      : <input {...inputProps} {...described} className="idsField-input" aria-label={label} type={type} step={type === 'number' ? 'any' : undefined} readOnly={saving} value={draft} onChange={event => change(event.target.value)} />}
    <div className="idsDataGrid-editorControls">
      <IconButton className="idsDataGrid-editorButton" type="button" size="md" label={text.save(label)} loading={saving} onClick={() => commit()}><CheckIcon /></IconButton>
      <IconButton className="idsDataGrid-editorButton" type="button" size="md" label={text.cancel(label)} disabled={saving} onClick={onCancel}><XIcon /></IconButton>
    </div>
    {error ? <p className="idsDataGrid-editorError" id={descriptionId} role="alert">{error.message}</p>
      : (saving || notice) && <p className="idsDataGrid-editorNotice" id={descriptionId} role={saving ? 'status' : 'alert'}>{saving ? text.saving : notice}</p>}
  </div>;
}
