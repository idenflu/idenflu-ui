import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import type { DayRange } from "./gantt-model";
import type { RowPosition } from "./use-gantt-rows";

/** Measured sizes in px. The rows are only measured without virtual scrolling. */
export interface Layout {
  width: number;
  /** Visible height and width of the scroll area. */
  viewHeight: number;
  viewWidth: number;
  headHeight: number;
  nameWidth: number;
  /** The names with the columns beside them, up to the axis. */
  paneWidth: number;
  rows: readonly RowPosition[];
}
const noLayout: Layout = { width: 0, viewHeight: 0, viewWidth: 0, headHeight: 0, nameWidth: 0, paneWidth: 0, rows: [] };
const same = (a: Layout, b: Layout) =>
  a.width === b.width && a.viewHeight === b.viewHeight && a.viewWidth === b.viewWidth &&
  a.headHeight === b.headHeight && a.nameWidth === b.nameWidth && a.paneWidth === b.paneWidth && a.rows.length === b.rows.length &&
  a.rows.every(({ top, height }, index) => top === b.rows[index].top && height === b.rows[index].height);

/** The names stand before the axis, on the right in right-to-left pages. */
export const nameColumnWidth = (axis: HTMLElement) => axis.parentElement!.querySelector<HTMLElement>(".idsGanttChart-corner")!.offsetWidth;
/** Everything that stays beside the axis while it scrolls. */
export function paneWidth(axis: HTMLElement) {
  let width = 0;
  for (let part = axis.previousElementSibling as HTMLElement | null; part; part = part.previousElementSibling as HTMLElement | null) width += part.offsetWidth;
  return width;
}

/** Sizes of the chart and the day in the middle, which stays there while the scale or the period changes. */
export function useGanttView({ ready, range, scale, today, beside, virtual, refs }: {
  /** Whether the first view can be chosen: there are rows and the day of the reader is known. */
  ready: boolean;
  range: DayRange | null;
  scale: string;
  /** Today while it is on the axis. */
  today: number | null;
  /** Number of columns beside the names, which take their room from the axis. */
  beside: number;
  virtual: boolean;
  refs: {
    scroller: React.RefObject<HTMLDivElement | null>;
    axis: React.RefObject<HTMLDivElement | null>;
    body: React.RefObject<HTMLDivElement | null>;
  };
}) {
  const { scroller, axis, body } = refs;
  const [layout, setLayout] = React.useState(noLayout);
  const first = range?.start ?? 0, days = range ? range.end - range.start + 1 : 1;
  const center = React.useRef<number | null>(null);
  const written = React.useRef<number | null>(null);
  // The drawn part of the axis in px. It moves in steps, because most scrolling stays inside.
  const [span, setSpan] = React.useState<readonly [number, number]>([0, 0]);
  const spanRef = React.useRef(span);

  const view = () => {
    const box = scroller.current!, width = axis.current!.offsetWidth;
    const { direction } = box.ownerDocument.defaultView?.getComputedStyle(box) ?? {};
    return { box, width, visible: Math.max(0, box.clientWidth - (box.scrollWidth - width)), sign: direction === "rtl" ? -1 : 1 };
  };
  const look = () => {
    if (!virtual || !scroller.current || !axis.current) return;
    const { box, visible, sign } = view(), at = Math.max(0, sign * box.scrollLeft), [left, right] = spanRef.current;
    if (at >= left && at + visible <= right && right - left <= visible * 4) return;
    spanRef.current = [at - visible, at + visible * 2];
    setSpan(spanRef.current);
  };
  const scrollToCenter = () => {
    if (!scroller.current || !axis.current || !range) return;
    const { box, width, visible, sign } = view();
    if (!width || !visible) return;
    if (center.current === null) {
      // The first view starts a little before today, or at the first day without it.
      if (today === null) center.current = first + visible / 2 / (width / days);
      else center.current = today + 0.5 + visible / 4 / (width / days);
    }
    box.scrollLeft = sign * Math.max(0, ((center.current - first) / days) * width - visible / 2);
    written.current = box.scrollLeft;
    look();
  };
  const measure = () => {
    if (!scroller.current || !axis.current || !body.current) return;
    const rows = virtual ? [] : [...body.current.querySelectorAll<HTMLElement>(":scope > [role=row]")]
      .map(({ offsetTop: top, offsetHeight: height }) => ({ top, height }));
    const next: Layout = {
      width: axis.current.offsetWidth, nameWidth: nameColumnWidth(axis.current), paneWidth: paneWidth(axis.current), headHeight: body.current.offsetTop,
      viewHeight: scroller.current.clientHeight, viewWidth: scroller.current.clientWidth, rows,
    };
    setLayout((current) => (same(current, next) ? current : next));
    look();
  };
  const latest = React.useRef({ measure, scrollToCenter });
  useClientLayoutEffect(() => {
    latest.current = { measure, scrollToCenter };
    measure();
  });
  useClientLayoutEffect(() => {
    if (ready) scrollToCenter();
  }, [ready, scale, first, days, beside]);
  useClientLayoutEffect(() => {
    const box = scroller.current, Observer = box?.ownerDocument.defaultView?.ResizeObserver;
    if (!ready || !box || !Observer) return;
    let width = box.clientWidth;
    const observer = new Observer(() => {
      latest.current.measure();
      if (box.clientWidth !== width) latest.current.scrollToCenter();
      width = box.clientWidth;
    });
    observer.observe(box);
    // Late fonts and wrapping names move the rows. A virtual chart measures its own rows.
    if (body.current && !virtual) observer.observe(body.current);
    return () => observer.disconnect();
  }, [ready, virtual]);

  return {
    layout,
    view,
    /** Part of the axis around the one in view, in px from its first day. Without virtual scrolling everything is drawn. */
    span: virtual ? span : null,
    /** Scrolls the time axis by whole px. */
    scrollBy(pixels: number) {
      const { box, sign } = view();
      box.scrollLeft += sign * pixels;
    },
    showDay(day: number) {
      center.current = day + 0.5;
      scrollToCenter();
    },
    onScroll() {
      look();
      const { box, width, visible, sign } = view();
      // Its own scrolling may stop at an edge and must not move the kept day.
      if (box.scrollLeft === written.current || !width) return;
      written.current = null;
      center.current = first + ((sign * box.scrollLeft + visible / 2) / width) * days;
    },
  };
}
