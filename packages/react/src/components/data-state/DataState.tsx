import * as React from 'react';
import { Button } from '../button/Button';
import { List, ListItem } from '../list/List';
import { TextField } from '../text-field/TextField';
import { useLocale } from '../locale/LocaleProvider';
import type { DataStateMessages } from '../locale/messages';
import { dataAttributes, focusWithin, type FocusWithinProps } from '../../shared/forwarded-props';

export type DataStatus = 'loading' | 'error' | 'empty' | 'no-results' | 'success';
export interface DataStateOptions<T> {
  /**
   * 목록을 조회하는 함수입니다. 새 요청을 시작하거나 화면에서 제거되면 전달한 signal로 이전
   * 요청을 취소합니다.
   */
  load: (signal: AbortSignal) => Promise<readonly T[]>;
  /**
   * 항목이 검색어와 맞는지 판단합니다. 앞뒤 공백을 제거한 검색어를 전달하며, 검색어가 비어
   * 있으면 호출하지 않습니다.
   */
  matches: (item: T, query: string) => boolean;
  /**
   * 첫 조회 전에 표시할 목록입니다.
   * @defaultValue []
   */
  initialItems?: readonly T[];
  /**
   * 앱이 관리하는 검색어입니다. URL처럼 앱 상태에 검색어를 저장할 때 onQueryChange와 함께
   * 사용합니다.
   * @defaultValue undefined
   */
  query?: string;
  /**
   * query를 생략했을 때의 처음 검색어입니다.
   * @defaultValue ''
   */
  defaultQuery?: string;
  /**
   * 검색 필드를 수정하거나 검색을 초기화하면 새 검색어를 전달합니다.
   * @defaultValue undefined
   */
  onQueryChange?: (query: string) => void;
}

/** 조회, 재시도와 검색 상태를 관리합니다. 이전 요청의 늦은 응답은 반영하지 않습니다. */
export function useDataState<T>({ load, matches, initialItems = [], query: queryProp, defaultQuery = '', onQueryChange }: DataStateOptions<T>) {
  const [items, setItems] = React.useState<readonly T[]>(initialItems);
  const [internalQuery, setInternalQuery] = React.useState(defaultQuery);
  const query = queryProp ?? internalQuery;
  const latest = React.useRef({ controlled: queryProp !== undefined, onQueryChange });
  latest.current = { controlled: queryProp !== undefined, onQueryChange };
  // Stable like a state setter, so effects and memoized callbacks can depend on it.
  const setQuery = React.useCallback((next: string) => {
    if (!latest.current.controlled) setInternalQuery(next);
    latest.current.onQueryChange?.(next);
  }, []);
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

export interface DataStateProps<T> extends DataStateOptions<T>, FocusWithinProps {
  /** 결과 목록의 항목 하나를 표시합니다. */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** 항목의 React key를 반환합니다. */
  getKey: (item: T, index: number) => React.Key;
  /**
   * 검색 필드의 라벨입니다.
   * @defaultValue LocaleProvider의 dataState.search 문구
   */
  searchLabel?: string;
  /**
   * 바깥 section의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
}
const statusMessage = (text: DataStateMessages, status: Exclude<DataStatus, 'success'>) => ({
  loading: text.loading,
  error: text.loadFailed,
  empty: text.empty,
  'no-results': text.noResults,
})[status];
const actionLabel = (text: DataStateMessages, status: DataStatus) => ({
  loading: text.loadingAction,
  error: text.retry,
  empty: text.load,
  'no-results': text.clearSearch,
  success: text.refresh,
})[status];

// forwardRef drops type parameters, so the cast keeps DataState generic over its items.
export const DataState = React.forwardRef(function DataState<T>({ load, matches, initialItems, query, defaultQuery, onQueryChange, renderItem, getKey, searchLabel, id, onFocus, onBlur, ...rest }: DataStateProps<T>, ref: React.ForwardedRef<HTMLElement>) {
  const text = useLocale().messages.dataState;
  const state = useDataState({ load, matches, initialItems, query, defaultQuery, onQueryChange });
  const visit = focusWithin({ onFocus, onBlur });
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
  return <section {...dataAttributes(rest)} ref={ref} id={id} className="idsDataState-root" data-state={status} aria-busy={status === 'loading'} {...visit}>
    <TextField ref={search} type="search" label={searchLabel ?? text.search} value={state.query} onChange={event => state.setQuery(event.target.value)} />
    <p role="status" className="idsDataState-status">{status === 'success' ? text.showing(state.visibleItems.length) : statusMessage(text, status)}</p>
    <Button ref={action} className="idsDataState-action" variant={status === 'no-results' ? 'ghost' : 'outline'} loading={status === 'loading'} onClick={runAction}>{actionLabel(text, status)}</Button>
    {status === 'success' && <List>{state.visibleItems.map((item, index) => <ListItem key={getKey(item, index)}>{renderItem(item, index)}</ListItem>)}</List>}
  </section>;
}) as <T>(
  props: DataStateProps<T> & React.RefAttributes<HTMLElement>
) => React.ReactElement | null;
