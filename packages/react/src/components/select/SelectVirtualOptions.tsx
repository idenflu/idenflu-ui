import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { revealOption } from "./use-select-dom";

/** Rows rendered before and after the ones in view. */
const overscan = 8;
/** Height of the view until the list is on the screen, a little more than its max-height. */
const assumedView = 280;

interface SelectVirtualOptionsProps {
  /** The scrolling listbox, which contains only these rows and what follows them. */
  listRef: React.RefObject<HTMLUListElement | null>;
  /** The value of each option in order. */
  values: readonly string[];
  activeIndex: number;
  /** Prefix of the ids of the options, followed by their index. */
  idPrefix: string;
  renderRow: (index: number) => React.ReactNode;
}

/**
 * The options in view, a few on either side and the active one, so aria-activedescendant always
 * names an element. Empty items hold the place of the rest. Heights are read from the rendered
 * options, which may have a description, several lines or content of the app.
 *
 * The scroll position stays here: scrolling renders these rows and not the whole field.
 */
export function SelectVirtualOptions({
  listRef,
  values,
  activeIndex,
  idPrefix,
  renderRow,
}: SelectVirtualOptionsProps) {
  const [, refresh] = React.useReducer((count: number) => count + 1, 0);
  const heights = React.useRef(new Map<string, number>());
  // The average of the first rendered options stands for those not seen yet.
  const estimate = React.useRef(0);
  const view = React.useRef<{ top: number; height: number } | null>(null);
  /**
   * Whether the list still follows the active option while heights around it become known. A new
   * active option starts it, any scrolling not done here ends it.
   */
  const following = React.useRef(true);
  const followed = React.useRef(activeIndex);
  const placed = React.useRef(0);
  const count = values.length;

  const tops = new Array<number>(count + 1);
  tops[0] = 0;
  for (let index = 0; index < count; index++)
    tops[index + 1] = tops[index] + (heights.current.get(values[index]) ?? (estimate.current || 36));
  /** The last row that starts at or above a position. */
  const rowAt = (position: number) => {
    let low = 0,
      high = count - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (tops[middle] <= position) low = middle;
      else high = middle - 1;
    }
    return Math.max(0, low);
  };
  // A list that opens on a selection far down starts there.
  const top = view.current?.top ?? Math.max(0, (tops[Math.max(0, activeIndex)] ?? 0) - assumedView / 2);
  const height = view.current?.height ?? assumedView;
  const start = Math.max(0, rowAt(top) - overscan),
    end = Math.min(count - 1, rowAt(top + height) + overscan);
  const shown: number[] = [];
  for (let index = start; index <= end; index++) shown.push(index);
  if (activeIndex >= 0 && activeIndex < start) shown.unshift(activeIndex);
  else if (activeIndex > end) shown.push(activeIndex);

  /** Reads the scroll position. Renders again only when rows are about to be missing. */
  const follow = () => {
    const list = listRef.current;
    if (!list?.clientHeight) return;
    view.current = { top: list.scrollTop, height: list.clientHeight };
    const first = rowAt(list.scrollTop),
      last = rowAt(list.scrollTop + list.clientHeight);
    const spare = overscan / 2;
    if ((start > 0 && first < start + spare) || (end < count - 1 && last > end - spare)) refresh();
  };
  const latestFollow = React.useRef(follow);
  const measure = () => {
    const list = listRef.current;
    if (!list?.clientHeight) return;
    let above = 0,
      changed = false;
    const measured: number[] = [];
    for (const index of shown) {
      const height = list.ownerDocument.getElementById(`${idPrefix}${index}`)?.getBoundingClientRect().height;
      if (!height) continue;
      measured.push(height);
      const before = tops[index + 1] - tops[index];
      heights.current.set(values[index], height);
      if (Math.abs(height - before) < 0.1) continue;
      changed = true;
      if (tops[index + 1] <= list.scrollTop) above += height - before;
    }
    if (!estimate.current && measured.length) {
      estimate.current = measured.reduce((sum, height) => sum + height, 0) / measured.length;
      changed = true;
    }
    // Options that turn out taller above the view would push the ones being read away.
    if (above && !following.current) list.scrollTop += above;
    if (changed) refresh();
    else latestFollow.current();
  };
  /** A scrollbar, a wheel or a script moved the list. The browser itself only moves it back to a nearer end. */
  const noticeScroll = () => {
    const list = listRef.current;
    // Browsers restore the position of the last visit when the list shows again. Nobody moved it then.
    if (!list || !view.current) return;
    const moved = list.scrollTop - placed.current;
    const atEnd = list.scrollTop + list.clientHeight > list.scrollHeight - 2;
    if (Math.abs(moved) > 1 && !(moved < 0 && atEnd)) following.current = false;
  };
  const settle = () => {
    if (followed.current !== activeIndex) {
      followed.current = activeIndex;
      following.current = true;
    } else noticeScroll();
    if (following.current && activeIndex >= 0) revealOption(listRef.current, `${idPrefix}${activeIndex}`);
    measure();
    placed.current = listRef.current?.scrollTop ?? 0;
  };
  const latestSettle = React.useRef(settle);
  useClientLayoutEffect(() => {
    latestFollow.current = follow;
    latestSettle.current = settle;
    settle();
  });
  React.useEffect(() => {
    const list = listRef.current,
      win = list?.ownerDocument.defaultView;
    if (!list || !win) return;
    const scroll = () => {
      noticeScroll();
      if (view.current) latestFollow.current();
    };
    list.addEventListener("scroll", scroll, { passive: true });
    // The first size arrives when the popup is on the screen, others when it or its text changes.
    const Observer = (win as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    const observer = Observer ? new Observer(() => latestSettle.current()) : null;
    observer?.observe(list);
    return () => {
      list.removeEventListener("scroll", scroll);
      observer?.disconnect();
    };
  }, [listRef]);

  const rows: React.ReactNode[] = [];
  let next = 0;
  const space = (to: number) => {
    if (to > next)
      rows.push(
        <li key={`space-${to}`} role="presentation" aria-hidden="true" style={{ height: tops[to] - tops[next] }} />
      );
  };
  for (const index of shown) {
    space(index);
    rows.push(renderRow(index));
    next = index + 1;
  }
  space(count);
  return <>{rows}</>;
}
