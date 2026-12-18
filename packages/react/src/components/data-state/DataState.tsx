import * as React from 'react';
import { Button } from '../button/Button';
import { List, ListItem } from '../list/List';
import { TextField } from '../text-field/TextField';

export type DataStatus = 'loading' | 'error' | 'empty' | 'no-results' | 'success';
export interface DataStateOptions<T> {
  load: (signal: AbortSignal) => Promise<readonly T[]>;
  matches: (item: T, query: string) => boolean;
  initialItems?: readonly T[];
}

/** Coordinates requests, retry and filtering without retaining obsolete results. */
export function useDataState<T>({ load, matches, initialItems = [] }: DataStateOptions<T>) {
  const [items, setItems] = React.useState<readonly T[]>(initialItems);
  const [query, setQuery] = React.useState('');
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);
  const request = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => request.current?.abort(), []);
  const reload = React.useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setPending(true); setError(null);
    try {
      const next = await load(controller.signal);
      if (!controller.signal.aborted) setItems([...next]);
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason ?? new Error('목록을 불러오지 못했습니다.'));
    } finally {
      if (!controller.signal.aborted) { setPending(false); request.current = null; }
    }
  }, [load]);
  const visible = React.useMemo(() => items.filter(item => !query.trim() || matches(item, query.trim())), [items, query, matches]);
  const status: DataStatus = pending ? 'loading' : error !== null ? 'error' : !items.length ? 'empty' : !visible.length ? 'no-results' : 'success';
  return { status, items, visibleItems: visible, query, setQuery, error, reload };
}

export interface DataStateProps<T> extends DataStateOptions<T> {
  renderItem: (item: T, index: number) => React.ReactNode;
  getKey: (item: T, index: number) => React.Key;
  searchLabel?: string;
}
const statusMessages: Record<Exclude<DataStatus, 'success'>, string> = {
  loading: '목록을 불러오는 중입니다.',
  error: '목록을 불러오지 못했습니다.',
  empty: '등록된 항목이 없습니다.',
  'no-results': '검색 결과가 없습니다.',
};
const actionLabels: Record<DataStatus, string> = {
  loading: '불러오는 중',
  error: '다시 시도',
  empty: '목록 불러오기',
  'no-results': '검색 초기화',
  success: '새로고침',
};

export function DataState<T>({ load, matches, initialItems, renderItem, getKey, searchLabel = '검색' }: DataStateProps<T>) {
  const state = useDataState({ load, matches, initialItems });
  const search = React.useRef<HTMLInputElement>(null);
  const action = React.useRef<HTMLButtonElement>(null);
  const restoreFocus = React.useRef(false);
  const { status } = state;
  // The action keeps one position in every state. Disabled loading buttons can drop
  // keyboard focus, so focus returns to the action when a request it started settles.
  React.useEffect(() => {
    if (status === 'loading' || !restoreFocus.current) return;
    restoreFocus.current = false;
    const active = action.current?.ownerDocument.activeElement;
    if (!active || active === action.current?.ownerDocument.body) action.current?.focus();
  }, [status]);
  const runAction = () => {
    if (status === 'no-results') {
      state.setQuery('');
      search.current?.focus();
      return;
    }
    restoreFocus.current = action.current === action.current?.ownerDocument.activeElement;
    void state.reload();
  };
  return <section className="data-state idsDataState-root" data-state={status} aria-busy={status === 'loading'}>
    <TextField ref={search} type="search" label={searchLabel} value={state.query} onChange={event => state.setQuery(event.target.value)} />
    <p role="status" className="idsDataState-status">{status === 'success' ? `${state.visibleItems.length}개 항목을 표시합니다.` : statusMessages[status]}</p>
    <Button ref={action} className="idsDataState-action" variant={status === 'no-results' ? 'ghost' : 'outline'} loading={status === 'loading'} onClick={runAction}>{actionLabels[status]}</Button>
    {status === 'success' && <List>{state.visibleItems.map((item, index) => <ListItem key={getKey(item, index)}>{renderItem(item, index)}</ListItem>)}</List>}
  </section>;
}
