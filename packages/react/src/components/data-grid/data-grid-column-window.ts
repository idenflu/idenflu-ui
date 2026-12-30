import * as React from 'react';
import { flushSync } from 'react-dom';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';
import { resolveDataGridColumnRange, type DataGridColumnPlace, type DataGridColumnRange } from './data-grid-column-coordinates';

export interface DataGridColumnVirtualizationOptions {
  /**
   * 보이는 영역의 앞뒤로 미리 렌더링할 열 수입니다. 0~20 안에서 적용합니다.
   * @defaultValue 3
   */
  overscan?: number;
}

/** Width assumed before the grid is measured, as on a server. */
const initialWidth = 1280;

/** The part of the table where a focused control can be followed by the next one. */
export type DataGridFocusArea = 'header' | 'filter' | 'body';

export interface DataGridRenderedColumns {
  /** Indexes of the rendered columns, or null while every column is rendered. */
  rendered: ReadonlySet<number> | null;
  onFocus?: React.FocusEventHandler<HTMLElement>;
  onBlur?: React.FocusEventHandler<HTMLElement>;
}

interface WindowProps {
  enabled: boolean;
  places: readonly DataGridColumnPlace[];
  options?: DataGridColumnVirtualizationOptions;
  viewportWidth: number | undefined;
  /** Columns that stay rendered outside the viewport, such as the edited one. */
  keepColumnIds: readonly (string | null | undefined)[];
  /** Whether a column can hold a Tab stop in this part of the table. */
  hasStop: (index: number, area: DataGridFocusArea) => boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  /** Moves the window before a scrollbar shows the new position. */
  prepareRef: React.RefObject<((offset: number) => void) | null>;
  /** Reads the heights of the rendered rows again without moving the viewport. */
  remeasureRef: React.RefObject<(() => void) | null>;
  children: (columns: DataGridRenderedColumns) => React.ReactNode;
}

/** The first row that is visible below the header, and its place in the viewport. */
function readRowAnchor(scroll: HTMLElement) {
  if (scroll.scrollTop <= 0) return undefined;
  const table = scroll.querySelector('table'), edge = table?.tHead?.getBoundingClientRect().bottom;
  const rows = table?.tBodies[0]?.rows;
  if (!rows || edge === undefined) return undefined;
  let low = 0, high = rows.length;
  while (low < high) {
    const middle = low + high >> 1;
    if (rows[middle].getBoundingClientRect().bottom > edge) high = middle; else low = middle + 1;
  }
  const row = rows[low]?.getAttribute('aria-hidden') ? rows[low + 1] : rows[low];
  return row && {row, top:row.getBoundingClientRect().top};
}

/** The column of a control in this table, not in a table inside one of its cells. */
function focusedIndex(target: Element, table: Element) {
  let cell = target.closest('[aria-colindex]');
  while (cell && cell.closest('table') !== table) cell = cell.parentElement?.closest('[aria-colindex]') ?? null;
  return cell && {
    index:Number(cell.getAttribute('aria-colindex')),
    area:(cell.closest('tbody, tfoot') ? 'body' : cell.closest('[data-ids-header-split]') ? 'filter' : 'header') as DataGridFocusArea,
  };
}

/**
 * Renders the table with the columns around the viewport. The state lives here, so scrolling sideways
 * renders the table but not the toolbar and the page controls around it.
 */
export function DataGridColumnWindow({enabled, places, options, viewportWidth = initialWidth, keepColumnIds, hasStop, scrollRef, prepareRef, remeasureRef, children}: WindowProps) {
  const requested = options?.overscan;
  const overscan = requested !== undefined && Number.isFinite(requested) && requested >= 0 ? Math.min(20, Math.floor(requested)) : 3;
  const offset = React.useRef(0);
  const [state, setState] = React.useState(() => ({places, viewportWidth, overscan, range:resolveDataGridColumnRange(places, 0, viewportWidth, overscan)}));
  let {range} = state;
  if (enabled && (state.places !== places || state.viewportWidth !== viewportWidth || state.overscan !== overscan)) {
    range = resolveDataGridColumnRange(places, offset.current, viewportWidth, overscan);
    setState({places, viewportWidth, overscan, range});
  }
  const [focus, setFocus] = React.useState<{id: string; area: DataGridFocusArea} | null>(null);

  const current = React.useRef(range);
  /** The range at a scroll offset, when it is not the rendered one. */
  const moved = (left: number): DataGridColumnRange | null => {
    offset.current = Math.abs(left);
    const next = resolveDataGridColumnRange(places, offset.current, viewportWidth, overscan, current.current);
    return next === current.current || (next?.first === current.current?.first && next?.last === current.current?.last) ? null : next;
  };
  const latest = React.useRef(moved);
  useClientLayoutEffect(() => {
    current.current = range;
    latest.current = moved;
    // Fewer or narrower columns can pull the viewport back without a scroll event before the next paint.
    const next = enabled && scrollRef.current ? moved(scrollRef.current.scrollLeft) : null;
    if (next) setState(previous => ({...previous, range:next}));
  });
  // The scroll container is a parent of this component, so its ref is attached after the layout effects here.
  React.useEffect(() => {
    const scroll = scrollRef.current;
    if (!enabled || !scroll) return;
    const update = (left: number) => {
      const next = latest.current(left);
      if (!next) return;
      // Text of the new columns can wrap and change the height of rows above the ones being read.
      const anchor = readRowAnchor(scroll);
      flushSync(() => setState(previous => ({...previous, range:next})));
      remeasureRef.current?.();
      if (!anchor?.row.isConnected) return;
      const shift = anchor.row.getBoundingClientRect().top - anchor.top;
      if (Math.abs(shift) >= 0.5) scroll.scrollTop += shift;
    };
    const onScroll = () => update(scroll.scrollLeft);
    prepareRef.current = update;
    scroll.addEventListener('scroll', onScroll, {passive:true});
    // The viewport can have moved before the listener, as in a server-rendered page.
    const missed = latest.current(scroll.scrollLeft);
    if (missed) setState(previous => ({...previous, range:missed}));
    return () => {
      prepareRef.current = null;
      scroll.removeEventListener('scroll', onScroll);
    };
  }, [enabled, prepareRef, remeasureRef, scrollRef]);

  const rendered = React.useMemo(() => {
    if (!enabled) return null;
    const columns = new Set<number>();
    places.forEach((place, index) => { if (place.region !== 1 || (range && index >= range.first && index <= range.last)) columns.add(index); });
    for (const id of keepColumnIds) {
      const index = id == null ? -1 : places.findIndex(place => place.id === id);
      if (index >= 0) columns.add(index);
    }
    const focused = focus ? places.findIndex(place => place.id === focus.id) : -1;
    if (focused >= 0) {
      // Tab goes to the next control in the document, so the nearest ones on both sides must exist,
      // and at the end of a row the first one of the next row.
      const stops = places.flatMap((_, index) => hasStop(index, focus!.area) ? [index] : []);
      for (const index of [focused - 1, focused, focused + 1, stops.filter(index => index < focused).pop(), stops.find(index => index > focused), stops[0], stops[stops.length - 1]]) {
        if (index !== undefined && index >= 0 && index < places.length) columns.add(index);
      }
    }
    return columns;
  }, [enabled, places, range, focus, hasStop, ...keepColumnIds]);

  return children({
    rendered,
    onFocus:enabled ? event => {
      const place = focusedIndex(event.target, event.currentTarget);
      const next = place && places[place.index - (Number(event.currentTarget.getAttribute('aria-colcount')) - places.length) - 1];
      setFocus(previous => !next ? null : previous?.id === next.id && previous.area === place.area ? previous : {id:next.id, area:place.area});
    } : undefined,
    onBlur:enabled ? event => { if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget)) setFocus(null); } : undefined,
  }) as React.ReactElement;
}
