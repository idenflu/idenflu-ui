import * as React from "react";
import { defaultRangeExtractor, measureElement, useVirtualizer, type Range, type Virtualizer } from "@tanstack/react-virtual";
import type { GanttChartVirtualizationOptions } from "./gantt-types";

/** Height of a virtual chart that no maxHeight limits. */
export const defaultVirtualHeight = 480;

const within = (value: number | undefined, low: number, high: number, fallback: number) =>
  value !== undefined && Number.isFinite(value) && value >= 0 ? Math.min(high, Math.max(low, value)) : fallback;

export interface RowPosition { top: number; height: number }

/**
 * Rows to draw. A virtual chart draws the visible ones and those around the row with the
 * focus, and knows the estimated place of all others for the connectors.
 */
export function useGanttRows({ keys, options, compact, scroller, headHeight, maxHeight, active }: {
  keys: readonly string[];
  options: boolean | GanttChartVirtualizationOptions;
  compact: boolean;
  scroller: React.RefObject<HTMLDivElement | null>;
  headHeight: number;
  maxHeight?: number | string;
  /** Row that keeps its element while it is scrolled away, or -1. */
  active: number;
}) {
  const enabled = !!options, given = typeof options === "object" ? options : {};
  const estimate = within(given.estimateRowHeight, 16, 1000, compact ? 36 : 64);
  const overscan = Math.floor(within(given.overscan, 0, 100, 8));
  const height = typeof maxHeight === "number" && maxHeight > 0 ? maxHeight : defaultVirtualHeight;
  const count = keys.length;
  const rangeExtractor = React.useCallback((range: Range) => {
    // The rows beside it let the arrow keys continue without waiting for a scroll.
    const kept = active < 0 ? [] : [active - 1, active, active + 1].filter((index) => index >= 0 && index < range.count);
    return [...new Set([...defaultRangeExtractor(range), ...kept])].sort((a, b) => a - b);
  }, [active]);
  const measureRow = React.useCallback((element: HTMLElement, entry: ResizeObserverEntry | undefined, instance: Virtualizer<HTMLDivElement, HTMLElement>) => {
    const measured = measureElement(element, entry, instance);
    // A hidden tab reports zero. The estimate keeps the rows bounded until it is shown.
    return measured > 0 ? measured : estimate;
  }, [estimate]);
  const virtualizer = useVirtualizer<HTMLDivElement, HTMLElement>({
    count: enabled ? count : 0,
    enabled,
    getScrollElement: () => scroller.current,
    getItemKey: React.useCallback((index: number) => keys[index], [keys]),
    estimateSize: () => estimate,
    measureElement: measureRow,
    overscan,
    rangeExtractor,
    // Rows drawn while others report their size would raise the ResizeObserver loop error of the window.
    useAnimationFrameWithResizeObserver: true,
    scrollMargin: headHeight,
    scrollPaddingStart: headHeight,
    initialRect: React.useMemo(() => ({ width: 0, height }), [height]),
  });
  React.useEffect(() => {
    if (enabled) virtualizer.measure();
  }, [enabled, estimate, virtualizer]);

  if (!enabled) return { enabled, rows: keys.map((_, index) => ({ index, space: 0 })), space: 0, visible: [0, count - 1] as const, sizes: undefined };
  let offset = 0;
  const rows = virtualizer.getVirtualItems().map(({ index, start, end }) => {
    const top = start - headHeight, space = Math.max(0, top - offset);
    offset = Math.max(offset, end - headHeight);
    return { index, space };
  });
  const { startIndex = 0, endIndex = 0 } = virtualizer.range ?? {};
  return {
    enabled,
    /** First and last row in view, without the kept ones that are drawn far away. */
    visible: [startIndex, endIndex] as const,
    /** Rows with the empty space before each of them. */
    rows,
    space: Math.max(0, virtualizer.getTotalSize() - offset),
    measure: virtualizer.measureElement,
    /** Another object whenever a row changed its place. */
    sizes: virtualizer.measurementsCache as unknown,
    position: (index: number): RowPosition => {
      const item = virtualizer.measurementsCache[index];
      return item ? { top: item.start - headHeight, height: item.size } : { top: index * estimate, height: estimate };
    },
  };
}
