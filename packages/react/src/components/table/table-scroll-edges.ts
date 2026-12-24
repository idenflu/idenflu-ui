import { setDataFlag } from "../../shared/data-flag";
import * as React from 'react';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';

/** Subpixel offsets and rounded extents may leave up to 1px; that still counts as the edge. */
export const SCROLL_EDGE_TOLERANCE = 1;

export type ScrollAxis = 'top' | 'left';

/** Pixels left to scroll toward the end. RTL viewports report a negative scrollLeft. */
export function scrollRemaining(element: Element, axis: ScrollAxis) {
  return axis === 'top'
    ? element.scrollHeight - element.clientHeight - element.scrollTop
    : element.scrollWidth - element.clientWidth - Math.abs(element.scrollLeft);
}

/** Logical inline edges that still hide columns. Neither is set when nothing overflows. */
function inlineScrollEdges(element: Element) {
  return {
    start: Math.abs(element.scrollLeft) > SCROLL_EDGE_TOLERANCE,
    end: scrollRemaining(element, 'left') > SCROLL_EDGE_TOLERANCE,
  };
}

const START = 'data-scroll-start';
const END = 'data-scroll-end';
const HEIGHT = '--_ids-table-scroll-height';

/**
 * Writes the viewport height that sizes the shades. A shade left at an earlier,
 * taller height overflows a viewport that has since shrunk and inflates its
 * scrollHeight, so callers that measure the scroll extent sync this first. The
 * stored value is compared, not a cached number, so no stale write is skipped.
 */
export function syncTableScrollHeight(element: HTMLElement) {
  const height = `${element.clientHeight}px`;
  if (element.style.getPropertyValue(HEIGHT) !== height) element.style.setProperty(HEIGHT, height);
}

/**
 * Marks the edges of a table viewport that still have columns to scroll to.
 * CSS draws the shades from data-scroll-start and data-scroll-end and sizes
 * them from the viewport size written here. Returns the cleanup.
 */
function trackScrollEdges(element: HTMLElement) {
  const win = element.ownerDocument.defaultView;
  if (!win) return () => {};
  const update = () => {
    // The shades are sized before they appear so they never paint at a stale size.
    syncTableScrollHeight(element);
    const edges = inlineScrollEdges(element);
    setDataFlag(element, START, edges.start);
    setDataFlag(element, END, edges.end);
  };
  element.addEventListener('scroll', update, {passive: true});
  // The viewport changes with the panel; the table changes with column widths and content.
  const resize = win.ResizeObserver ? new win.ResizeObserver(update) : null;
  const observeChildren = () => {
    if (!resize) return;
    resize.disconnect();
    resize.observe(element);
    for (const child of Array.from(element.children)) resize.observe(child);
  };
  observeChildren();
  const children = new win.MutationObserver(() => {
    observeChildren();
    update();
  });
  children.observe(element, {childList: true});
  update();
  return () => {
    children.disconnect();
    resize?.disconnect();
    element.removeEventListener('scroll', update);
    element.removeAttribute(START);
    element.removeAttribute(END);
    element.style.removeProperty(HEIGHT);
  };
}

/** Reconnect if Table switches between a standalone, nested or capped viewport. */
export function useTableScrollEdges(ref: React.RefObject<HTMLElement | null>, mode?: string) {
  useClientLayoutEffect(() => {
    if (ref.current) return trackScrollEdges(ref.current);
  }, [ref, mode]);
}
