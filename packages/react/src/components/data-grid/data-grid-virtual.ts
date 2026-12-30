import { setDataFlag } from "../../shared/data-flag";
import * as React from 'react';
import { defaultRangeExtractor, measureElement, observeElementOffset, useVirtualizer, type Range, type Virtualizer } from '@tanstack/react-virtual';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';
import { TableBody } from '../table/Table';
import type { PrepareTableScrollRef } from '../table/TableScrollbars';

export interface DataGridVirtualizationOptions {
  /**
   * 아직 렌더링하지 않은 행의 예상 높이(px)입니다. 16~1000 안에서 적용하며, 렌더링한 행은 실제
   * 높이를 사용합니다. 실제 높이에 가까울수록 스크롤 위치를 적게 보정합니다. 카드에는 적용하지
   * 않습니다.
   * @defaultValue 56, compact에서는 40
   */
  estimateRowHeight?: number;
  /**
   * 보이는 영역의 앞뒤로 미리 렌더링할 행 수입니다. 0~100 안에서 적용합니다.
   * @defaultValue 8
   */
  overscan?: number;
}

interface Options<T> {
  enabled: boolean;
  rows: readonly T[];
  /** Must keep its identity while the rows stay the same. */
  getRowId: (row: T) => string;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  headerRef: React.RefObject<HTMLTableSectionElement | null>;
  keepRowIds: readonly string[];
  options?: DataGridVirtualizationOptions;
  density: 'default' | 'compact';
  headerRows: number;
  /** Header rows of column groups, above the row of the columns. */
  groupRows?: number;
  maxHeight?: number | string;
  resetKey: string;
  measureKey: string;
  prepareScrollRef: PrepareTableScrollRef;
  /** Set to a function that reads the rendered rows again after other columns were rendered. */
  remeasureRef?: React.RefObject<(() => void) | null>;
  /** Rows are measured with only some of their columns, so their heights change while scrolling sideways. */
  partialColumns?: boolean;
  /** Rows are cards in a list, without a header above them. */
  cards?: boolean;
}

/** Viewport height of a virtual grid that no maxHeight or parent limits. */
export const defaultVirtualHeight = 480;

/** Height assumed for a row that has not been rendered yet. */
export function virtualRowEstimate(options: DataGridVirtualizationOptions | undefined, density: 'default' | 'compact', cards = false) {
  // An app gives the height of a table row, which says little about its card.
  if (cards) return density === 'compact' ? 128 : 160;
  const requested = options?.estimateRowHeight;
  return requested !== undefined && Number.isFinite(requested) && requested > 0
    ? Math.min(1000, Math.max(16, requested)) : density === 'compact' ? 40 : 56;
}

export function useDataGridVirtualization<T>({enabled, rows, getRowId, scrollRef, headerRef, keepRowIds, options, density, headerRows, groupRows = 0, maxHeight, resetKey, measureKey, prepareScrollRef, remeasureRef, partialColumns = false, cards = false}: Options<T>) {
  const estimate = virtualRowEstimate(options, density, cards);
  const requestedOverscan = options?.overscan;
  const overscan = requestedOverscan !== undefined && Number.isFinite(requestedOverscan) && requestedOverscan >= 0
    ? Math.min(100, Math.floor(requestedOverscan)) : 8;
  const initialHeight = typeof maxHeight === 'number' && Number.isFinite(maxHeight) && maxHeight > 0 ? maxHeight : defaultVirtualHeight;
  const initialRect = React.useMemo(() => ({width:0, height:initialHeight}), [initialHeight]);
  const [measuredHeader, setHeaderHeight] = React.useState((density === 'compact' ? 40 : 48) * (groupRows + 1) + (headerRows > groupRows + 1 ? 56 : 0));
  const headerHeight = cards ? 0 : measuredHeader;
  const rowIds = React.useMemo(() => rows.map(getRowId), [rows, getRowId]);
  const indexes = React.useMemo(() => new Map(rowIds.map((key, index) => [key, index])), [rowIds]);
  const keptIndexes = React.useMemo(() => keepRowIds.flatMap(key => {
    const index = indexes.get(key);
    // Adjacent controls let native Tab/Shift+Tab continue to the next logical
    // record even with overscan=0. They do not bridge the unrendered gap.
    return index === undefined ? [] : [index - 1, index, index + 1].filter(value => value >= 0 && value < rows.length);
  }), [keepRowIds, indexes, rows.length]);
  const getItemKey = React.useCallback((index:number) => rowIds[index], [rowIds]);
  const estimateSize = React.useCallback(() => estimate, [estimate]);
  const getScrollElement = React.useCallback(() => scrollRef.current, [scrollRef]);
  const offsetObserver = React.useRef<((offset:number, scrolling:boolean) => void) | null>(null);
  const observeOffset = React.useCallback((instance:Virtualizer<HTMLDivElement, HTMLElement>, callback:(offset:number, scrolling:boolean) => void) => {
    offsetObserver.current = callback;
    const cleanup = observeElementOffset(instance, callback);
    return () => {if (offsetObserver.current === callback) offsetObserver.current = null;cleanup?.();};
  }, []);
  const rangeExtractor = React.useMemo(() => {
    let window: {start:number; end:number; count:number} | undefined;
    let indexes: number[] = [];
    return (range:Range) => {
      const margin = Math.floor(range.overscan / 2);
      // Keep the same DOM window until the viewport approaches its buffer.
      // Recycling a row on every boundary crossing otherwise repeatedly
      // changes native table layout and triggers fresh height measurements.
      if (!window || window.count !== range.count ||
        range.startIndex < window.start + (window.start > 0 ? margin : 0) ||
        range.endIndex > window.end - (window.end < range.count - 1 ? margin : 0)) {
        const visible = defaultRangeExtractor(range);
        window = {start:visible[0], end:visible[visible.length - 1], count:range.count};
        indexes = [...new Set([...visible, ...keptIndexes])].sort((a,b) => a-b);
      }
      return indexes;
    };
  }, [keptIndexes, overscan, enabled, resetKey, measureKey]);
  const measureRow = React.useCallback((element:HTMLElement, entry:ResizeObserverEntry | undefined, instance:Virtualizer<HTMLDivElement, HTMLElement>) => {
    const measured = measureElement(element, entry, instance);
    // A hidden tab and non-layout environments can report zero. Retaining the
    // estimate keeps the range bounded until real geometry becomes available.
    return Number.isFinite(measured) && measured > 0 ? measured : estimate;
  }, [estimate]);
  const virtualizer = useVirtualizer<HTMLDivElement, HTMLElement>({
    count: enabled ? rows.length : 0,
    enabled,
    getScrollElement,
    observeElementOffset:observeOffset,
    getItemKey,
    estimateSize,
    measureElement:measureRow,
    overscan,
    rangeExtractor,
    scrollMargin:headerHeight,
    scrollPaddingStart:headerHeight,
    initialRect,
    onChange:instance => {
      // This visual-only flag does not need to re-render the grid's toolbar,
      // header filters and pagination on every scroll event.
      setDataFlag(scrollRef.current, 'data-scrolling', enabled && instance.isScrolling);
    },
  });
  const remeasuring = React.useRef(false);
  virtualizer.shouldAdjustScrollPositionOnItemSizeChange = (item, _delta, instance) => {
    // The caller holds the visible row in place itself.
    if (remeasuring.current) return false;
    const offset = instance.scrollOffset ?? 0;
    const footer = scrollRef.current?.querySelector('table')?.tFoot?.offsetHeight ?? 0;
    const end = Math.max(0, instance.getTotalSize() + instance.options.scrollMargin + footer - (instance.scrollRect?.height ?? initialHeight));
    // When a newly measured tail row grows beyond its estimate, retain a
    // scrollbar already at the end. Otherwise follow the virtualizer's
    // ordinary above-viewport anchoring without pulling a backward scroll.
    if (instance.scrollDirection !== 'backward' && offset >= end - 2) return true;
    return !instance.itemSizeCache.has(item.key) ? item.start < offset : item.end <= offset && (partialColumns || instance.scrollDirection !== 'backward');
  };

  React.useEffect(() => {
    const header = headerRef.current;
    const win = header?.ownerDocument.defaultView;
    if (!header || !win || !enabled) return;
    const update = () => {
      const height = header.getBoundingClientRect().height;
      if (height > 0) setHeaderHeight(height);
    };
    update();
    const Observer = (win as Window & {ResizeObserver?: typeof ResizeObserver}).ResizeObserver;
    const observer = Observer ? new Observer(update) : null;
    observer?.observe(header);
    win.addEventListener('resize', update);
    return () => { observer?.disconnect(); win.removeEventListener('resize', update); };
  }, [enabled, headerRef, headerRows, density]);

  // Read before the commit mounts rows and compensates their measured heights.
  const renderedOffset = virtualizer.scrollOffset;
  const previousRows = React.useRef({enabled, resetKey, rowIds});
  useClientLayoutEffect(() => {
    const previous = previousRows.current;
    previousRows.current = {enabled, resetKey, rowIds};
    if (!enabled || !previous.enabled || previous.resetKey !== resetKey || previous.rowIds === rowIds) return;
    const element = scrollRef.current;
    if (!element) return;
    // Deleting rows above the viewport moves the ones below up by their height. Scroll
    // by the same distance, so the rows being read stay in place until none is left.
    const offset = renderedOffset ?? element.scrollTop;
    let start = 0, removed = 0, kept = false;
    for (const key of previous.rowIds) {
      const size = virtualizer.itemSizeCache.get(key) ?? estimate;
      kept = indexes.has(key);
      if (kept && start + size > offset) break;
      if (!kept) removed += Math.max(0, Math.min(size, offset - start));
      start += size;
    }
    if (kept && removed) element.scrollTop = offset - removed;
    // The browser has already clamped the offset to a shorter table. Render those rows
    // before paint instead of waiting for its scroll event.
    if (element.scrollTop !== virtualizer.scrollOffset) offsetObserver.current?.(element.scrollTop, false);
  }, [enabled, resetKey, rowIds, indexes, estimate, renderedOffset, scrollRef, virtualizer]);

  const previousWindow = React.useRef({enabled, resetKey});
  React.useEffect(() => {
    const previous = previousWindow.current;
    previousWindow.current = {enabled, resetKey};
    if (previous.enabled === enabled && previous.resetKey === resetKey) return;
    const element = scrollRef.current;
    if (!element) return;
    // Ordinary tables start another page or result at its first row as well. Only the
    // vertical axis is reset; pinned columns and horizontal position remain stable.
    element.scrollTop = 0;
    if (enabled) virtualizer.scrollToOffset(0, {behavior:'auto'});
  }, [enabled, resetKey, scrollRef, virtualizer]);

  React.useEffect(() => {
    if (!enabled) return;
    virtualizer.measure();
    for (const row of scrollRef.current?.querySelectorAll<HTMLElement>('[data-index]') || []) virtualizer.measureElement(row);
  }, [enabled, measureKey, estimate, scrollRef, virtualizer]);

  useClientLayoutEffect(() => {
    if (!remeasureRef) return;
    remeasureRef.current = enabled ? () => {
      remeasuring.current = true;
      for (const row of scrollRef.current?.querySelectorAll<HTMLElement>(':scope > table > tbody > [data-index]') || []) {
        const height = row.offsetHeight;
        if (height > 0) virtualizer.resizeItem(Number(row.dataset.index), height);
      }
      remeasuring.current = false;
    } : null;
    return () => { remeasureRef.current = null; };
  }, [enabled, remeasureRef, scrollRef, virtualizer]);

  React.useEffect(() => {
    const element = scrollRef.current;
    if (!enabled) element?.removeAttribute('data-scrolling');
    return () => element?.removeAttribute('data-scrolling');
  }, [enabled, scrollRef]);

  React.useEffect(() => {
    prepareScrollRef.current = enabled ? offset => offsetObserver.current?.(offset, true) : null;
    return () => {prepareScrollRef.current = null;};
  }, [enabled, prepareScrollRef]);

  /** Reads the offset now, for a change that comes between a scroll and its event. */
  const syncOffset = () => {
    const element = scrollRef.current;
    if (enabled && element && element.scrollTop !== virtualizer.scrollOffset) offsetObserver.current?.(element.scrollTop, false);
  };

  return {syncOffset, items:virtualizer.getVirtualItems(), totalSize:virtualizer.getTotalSize(), headerHeight, measureElement:virtualizer.measureElement};
}

interface BodyProps<T> extends Options<T> {
  columnCount: number;
  /** Accessible name of the list of cards. */
  label?: string;
  emptyContent?: React.ReactNode;
  /** `block` holds the first and last row that are rendered together with this one. */
  renderRow: (row:T, index:number, block: {start:number; end:number}, measure?: (element:HTMLElement | null) => void) => React.ReactNode;
  onFocusCapture: React.FocusEventHandler<HTMLElement>;
  onBlurCapture: React.FocusEventHandler<HTMLElement>;
}

/** Keep scroll-driven updates local to the rows, apart from the grid controls. */
export function DataGridBody<T>({columnCount, label, emptyContent, renderRow, onFocusCapture: onFocus, onBlurCapture, ...options}: BodyProps<T>) {
  const virtual = useDataGridVirtualization(options);
  // The browser can scroll to a control right before it gets focus. Rows that are rendered for the
  // focused one would otherwise be measured from the old offset and pull the viewport back to it.
  const onFocusCapture: React.FocusEventHandler<HTMLElement> = event => {
    virtual.syncOffset();
    onFocus(event);
  };
  const rendered: React.ReactNode[] = [];
  const spacer = (height:number, key:string) => {
    const props = {key, className:'idsDataGrid-virtualSpacer', 'aria-hidden':true, role:'presentation'}, style = {height};
    return options.cards ? React.createElement('li', {...props, style}) : React.createElement('tr', props, React.createElement('td', {colSpan:columnCount, style}));
  };
  if (emptyContent) rendered.push(emptyContent);
  else if (options.enabled) {
    let offset = 0, block = {start:0, end:-1};
    for (const [position, item] of virtual.items.entries()) {
      if (item.index > block.end) {
        let last = position;
        while (virtual.items[last + 1]?.index === virtual.items[last].index + 1) last += 1;
        block = {start:item.index, end:virtual.items[last].index};
      }
      const start = Math.max(0, item.start - virtual.headerHeight);
      if (start > offset) rendered.push(spacer(start - offset, `spacer-${item.index}`));
      rendered.push(renderRow(options.rows[item.index], item.index, block, virtual.measureElement));
      offset = Math.max(offset, item.end - virtual.headerHeight);
    }
    if (virtual.totalSize > offset) rendered.push(spacer(virtual.totalSize - offset, 'spacer-end'));
  } else options.rows.forEach((row,index) => rendered.push(renderRow(row, index, {start:0, end:options.rows.length - 1})));
  // Safari drops the list role from lists without markers unless it is written out.
  if (options.cards) return React.createElement('ul', {className:'idsDataGrid-cards', role:'list', 'aria-label':label, onFocusCapture, onBlurCapture}, rendered);
  return React.createElement(TableBody, {onFocusCapture, onBlurCapture}, rendered);
}
