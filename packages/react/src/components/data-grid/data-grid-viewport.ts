import * as React from 'react';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';
import { useFocusAfterReset } from '../../shared/use-focus-after-reset';

/** At this width the toolbar offers several export formats in one menu. The styles of narrow screens start here too. */
const compactWidth = 600;

/** Measures the grid for column widths, cards and the export menu, and scrolls back when the app asks to. */
export function useDataGridViewport(
  rootRef: React.RefObject<HTMLDivElement | null>, scrollRef: React.RefObject<HTMLDivElement | null>,
  cardBreakpoint?: number, scrollResetKey?: string | number,
) {
  const [viewportWidth, setViewportWidth] = React.useState<number>();
  const [narrow, setNarrow] = React.useState(false);
  const [compact, setCompact] = React.useState(false);
  const measureViewport = React.useCallback(() => {
    const width = scrollRef.current?.clientWidth;
    if (width && width > 0) setViewportWidth(width);
    // The whole grid is compared: a scrollbar that only one of the layouts needs changes the
    // viewport width and would switch between them forever.
    const gridWidth = rootRef.current?.offsetWidth;
    if (!gridWidth) return;
    setNarrow(cardBreakpoint !== undefined && gridWidth < cardBreakpoint);
    setCompact(gridWidth <= compactWidth);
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
  return [viewportWidth, narrow, compact] as const;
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
  }, React.useCallback(() => setFocusedRowId(null), [])] as const;
}

/**
 * Keeps keyboard users in the grid when the retry button leaves with the error. Focus waits on the
 * scroll area while the request runs and stays there with the new rows. If the request fails again,
 * it moves to the new retry button. Focus the user moved in the meantime is never taken back.
 */
export function useDataGridRetryFocus(
  rootRef: React.RefObject<HTMLDivElement | null>, scrollRef: React.RefObject<HTMLDivElement | null>,
  loading: boolean, hasError: boolean,
) {
  const waiting = React.useRef(false);
  const focusAfterRetry = useFocusAfterReset(() => {
    waiting.current = true;
    return scrollRef.current;
  });
  React.useEffect(() => {
    if (loading || !waiting.current) return;
    waiting.current = false;
    const scroll = scrollRef.current;
    if (hasError && scroll && scroll.ownerDocument.activeElement === scroll) rootRef.current?.querySelector<HTMLElement>('[data-ids-retry]')?.focus({preventScroll:true});
  }, [loading, hasError, rootRef, scrollRef]);
  return focusAfterRetry;
}
