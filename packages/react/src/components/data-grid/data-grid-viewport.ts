import * as React from 'react';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';

/** Measures the grid for column widths and cards, and scrolls back when the app asks to. */
export function useDataGridViewport(
  rootRef: React.RefObject<HTMLDivElement | null>, scrollRef: React.RefObject<HTMLDivElement | null>,
  cardBreakpoint?: number, scrollResetKey?: string | number,
) {
  const [viewportWidth, setViewportWidth] = React.useState<number>();
  const [narrow, setNarrow] = React.useState(false);
  const measureViewport = React.useCallback(() => {
    const width = scrollRef.current?.clientWidth;
    if (width && width > 0) setViewportWidth(width);
    // The whole grid is compared: a scrollbar that only one of the layouts needs changes the
    // viewport width and would switch between them forever.
    const gridWidth = rootRef.current?.offsetWidth;
    if (gridWidth) setNarrow(cardBreakpoint !== undefined && gridWidth < cardBreakpoint);
  }, [cardBreakpoint, rootRef, scrollRef]);
  // Also measure React commits: a previously hidden tab can be revealed at a
  // different width before ResizeObserver delivers its next notification.
  useClientLayoutEffect(measureViewport);
  useClientLayoutEffect(() => {
    const element = scrollRef.current;
    const win = element?.ownerDocument.defaultView;
    if (!element || !win) return;
    const Observer = (win as Window & {ResizeObserver?: typeof ResizeObserver}).ResizeObserver;
    const observer = Observer ? new Observer(measureViewport) : null;
    observer?.observe(element);
    if (rootRef.current) observer?.observe(rootRef.current);
    win.addEventListener('resize', measureViewport);
    return () => { observer?.disconnect(); win.removeEventListener('resize', measureViewport); };
  }, [measureViewport, rootRef, scrollRef]);

  const previousScrollResetKey = React.useRef(scrollResetKey);
  React.useEffect(() => {
    if (Object.is(previousScrollResetKey.current, scrollResetKey)) return;
    previousScrollResetKey.current = scrollResetKey;
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = 0;
    element.scrollLeft = 0;
  }, [scrollResetKey, scrollRef]);
  return [viewportWidth, narrow] as const;
}

/**
 * The row that holds focus, so virtual scrolling keeps it rendered. When its page or result
 * leaves the grid, focus moves to the scroll area instead of the document body.
 */
export function useDataGridFocusedRow(
  rootRef: React.RefObject<HTMLDivElement | null>, scrollRef: React.RefObject<HTMLDivElement | null>,
  shownIds: ReadonlySet<string>, blocked: boolean,
) {
  const [focusedRowId, setFocusedRowId] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!focusedRowId || (!blocked && shownIds.has(focusedRowId))) return;
    const active = rootRef.current?.ownerDocument.activeElement;
    if (!active || active.tagName === 'BODY') scrollRef.current?.focus();
    setFocusedRowId(null);
  }, [focusedRowId, shownIds, blocked, rootRef, scrollRef]);
  return [focusedRowId, {
    onFocusCapture: (event: React.FocusEvent<HTMLElement>) => {
      const row = (event.target as HTMLElement).closest<HTMLElement>('[data-grid-row-id]');
      if (row?.dataset.gridRowId) setFocusedRowId(row.dataset.gridRowId);
    },
    onBlurCapture: (event: React.FocusEvent<HTMLElement>) => {
      if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget as Node)) setFocusedRowId(null);
    },
  }] as const;
}
