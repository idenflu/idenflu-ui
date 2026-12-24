import * as React from 'react';
import { Alert, AlertDescription, AlertTitle, Button, Segmented } from '@idenflu/idf-ui-react';
import { previewFormData, textValue, type FormIssues } from './shared';

export type ServerOutcome = 'success' | 'failure';
/** A server answer: messages for the fields it rejected, or one message for the whole form. */
export type SubmitResult = { fieldErrors?: FormIssues; formError?: string };
export type SummaryItem = { name: string; id: string; label: string; message: string };

const serverOutcomes = [
  { value: 'success', label: '정상 처리' },
  { value: 'failure', label: '저장 실패' },
] as const;

/** Resolves after the delay, or rejects when the request is cancelled. */
export function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Error('요청 취소'));
    const cancel = () => { clearTimeout(timer); reject(new Error('요청 취소')); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', cancel); resolve(); }, ms);
    signal.addEventListener('abort', cancel, { once: true });
  });
}

/** Field names in document order, the order in which people meet the fields on screen. */
const fieldOrder = (form: HTMLFormElement) =>
  [...new Set(Array.from(form.elements, element => element.getAttribute('name') ?? ''))].filter(Boolean);

/** The control that takes focus for a field. Radios share a name: the checked one, or else the first, is the group's active item. */
function activeControl(form: HTMLFormElement, name: string) {
  const controls = Array.from(form.elements).filter(
    (element): element is HTMLElement =>
      element instanceof HTMLElement && element.getAttribute('name') === name && element.matches(':enabled:not([type="hidden"])'),
  );
  return controls.find(control => control instanceof HTMLInputElement && control.checked) ?? controls[0];
}

function moveFocus(control: HTMLElement | undefined) {
  // Centering keeps the control clear of a sticky header at desktop and narrow widths.
  control?.scrollIntoView({ block: 'center' });
  control?.focus({ preventScroll: true });
}

/**
 * Checks the form, sends it to the server and keeps client and server errors per field.
 * A value the server rejected keeps its message until the field holds another value.
 */
export function useServerForm({ labels, validate, submit, success }: {
  /** Field names with the labels that the summary links show. */
  labels: Readonly<Record<string, string>>;
  validate: (data: FormData) => FormIssues;
  submit: (data: FormData, signal: AbortSignal) => Promise<SubmitResult>;
  success: string;
}) {
  const ref = React.useRef<HTMLFormElement>(null);
  const [errors, setErrors] = React.useState<FormIssues>({});
  const [fields, setFields] = React.useState<readonly { name: string; id: string }[]>([]);
  const [formError, setFormError] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [result, setResult] = React.useState('');
  const [values, setValues] = React.useState<Record<string, unknown> | null>(null);
  const formErrorId = React.useId();
  const attempted = React.useRef(false), focusFirst = React.useRef(false);
  const request = React.useRef<AbortController | null>(null);
  const rejected = React.useRef<Record<string, { value: string; message: string }>>({});
  // Leaving the page cancels the request, so its response cannot change the next screen.
  React.useEffect(() => () => request.current?.abort(), []);
  React.useLayoutEffect(() => {
    const form = ref.current;
    if (!focusFirst.current || !form) return;
    focusFirst.current = false;
    const first = fieldOrder(form).find(name => errors[name]);
    if (first) moveFocus(activeControl(form, first));
  }, [errors]);

  const check = (data: FormData) => {
    const next: FormIssues = {};
    for (const [name, message] of Object.entries(validate(data))) if (message) next[name] = message;
    for (const [name, issue] of Object.entries(rejected.current))
      if (!next[name] && textValue(data, name) === issue.value) next[name] = issue.message;
    return next;
  };
  const clearResult = () => { setResult(''); setValues(null); };
  const recheck = () => { if (attempted.current && ref.current) setErrors(check(new FormData(ref.current))); };
  const edited = () => { clearResult(); recheck(); };
  // NumberField and DatePicker report their committed value after the input event.
  const afterChange = () => { clearResult(); requestAnimationFrame(recheck); };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // One request at a time: a second click or Enter during the request is ignored.
    if (request.current) return;
    const form = event.currentTarget, data = new FormData(form);
    attempted.current = true;
    setFields(fieldOrder(form).map(name => ({ name, id: activeControl(form, name)?.id ?? '' })));
    setFormError(''); clearResult();
    const issues = check(data);
    setErrors(issues);
    if (Object.keys(issues).length) { focusFirst.current = true; return; }
    const controller = new AbortController();
    request.current = controller;
    setSubmitting(true);
    try {
      const response = await submit(data, controller.signal);
      if (controller.signal.aborted) return;
      if (response.fieldErrors) {
        for (const [name, message] of Object.entries(response.fieldErrors))
          rejected.current[name] = { value: textValue(data, name), message };
        // Fields edited while the request ran are checked with their current values.
        setErrors(check(new FormData(form)));
        focusFirst.current = true;
      } else if (response.formError) {
        setFormError(response.formError);
      } else {
        rejected.current = {};
        setResult(success); setValues(previewFormData(data));
      }
    } catch {
      if (!controller.signal.aborted) setFormError('서버에 연결하지 못했습니다. 입력한 내용은 그대로 두었으니 다시 제출해주세요.');
    } finally {
      if (request.current === controller) { request.current = null; setSubmitting(false); }
    }
  };
  const onReset = () => {
    request.current?.abort(); request.current = null;
    attempted.current = false; focusFirst.current = false; rejected.current = {};
    setErrors({}); setFormError(''); setSubmitting(false); clearResult();
  };
  const focusField = (name: string) => { if (ref.current) moveFocus(activeControl(ref.current, name)); };
  const summary: SummaryItem[] = fields
    .filter(field => errors[field.name])
    .map(field => ({ ...field, label: labels[field.name] ?? field.name, message: errors[field.name] }));
  return {
    props: { ref, noValidate: true, className: 'react-pattern-form', 'aria-busy': submitting || undefined, onSubmit, onInput: edited, onChange: edited, onReset },
    errors, summary, formError, formErrorId, submitting, result, values, clearResult, afterChange, focusField,
  };
}

/** Lists the fields to fix in screen order. A link moves focus to its field, or to a group's active item. */
export function ErrorSummary({ items, onSelect }: { items: readonly SummaryItem[]; onSelect: (name: string) => void }) {
  const titleId = React.useId();
  if (!items.length) return null;
  return (
    <Alert severity="danger" role="region" aria-labelledby={titleId}>
      <AlertTitle id={titleId}>{items.length}개 항목을 확인해주세요</AlertTitle>
      <ul style={{ margin: 'var(--ids-space-01) 0 0', paddingInlineStart: 'var(--ids-space-05)' }}>
        {items.map(item => (
          <li key={item.name}>
            <a href={`#${item.id}`} onClick={event => { event.preventDefault(); onSelect(item.name); }}>{item.label}</a> · {item.message}
          </li>
        ))}
      </ul>
    </Alert>
  );
}

/** An error that belongs to no field, such as a failed save. The fields keep their values for the next attempt. */
export function FormFailure({ id, message }: { id: string; message: string }) {
  if (!message) return null;
  return (
    <Alert id={id} severity="danger" role="alert">
      <AlertTitle>저장하지 못했습니다</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

export function SubmitActions({ submitting, describedBy }: { submitting: boolean; describedBy?: string }) {
  return (
    <div className="form-pattern-actions">
      <Button type="submit" loading={submitting} aria-describedby={describedBy}>입력 확인</Button>
      <Button type="reset" variant="outline">초기화</Button>
    </div>
  );
}

/** Chooses how the mock server answers the next submission. It sits outside the form, so a form reset keeps it. */
export function ServerResponseChoice({ value, onValueChange, children }: {
  value: ServerOutcome;
  onValueChange: (value: ServerOutcome) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="react-pattern-stack">
      <Segmented label="다음 서버 응답" value={value} onValueChange={next => onValueChange(next as ServerOutcome)} options={serverOutcomes} />
      <p className="site-caption">{children}</p>
    </div>
  );
}
