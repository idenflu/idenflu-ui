import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import type { LinkRefusal } from "./gantt-dependencies";
import type { BarSide, Point } from "./gantt-links";
import type { TaskLink } from "./gantt-model";
import type { AxisView } from "./use-gantt-drag";

/** Pointer travel that turns a press on an end into a new link. */
const threshold = 4;
/** Time in ms after the release of a tap in which a click still belongs to it. */
const clickDelay = 1000;
/** Distance from the edges of the chart where a pull keeps scrolling, and the travel of one frame. */
const edge = 32;
const speed = 8;

/** Side of a task. The key survives new data, the position does not. */
export interface LinkEnd { key: string; side: BarSide }
export interface HitEnd { at: number; side: BarSide }

export interface LinkPull {
  /** The end that stays. */
  fixed: LinkEnd;
  /** Which end of the link follows the pointer. */
  moves: "from" | "to";
  /** The link that gets another end, or null for a new one. */
  old: { from: string; to: string; type: TaskLink["type"] } | null;
  target: LinkEnd | null;
  /** The result of a release, without a target null. */
  link: TaskLink | null;
  refusal: LinkRefusal | null;
}

interface Options {
  view: () => AxisView | null;
  /** Position of a task by its key, or -1. */
  find: (key: string) => number;
  keyOf: (at: number) => string;
  /** Where a side stands and where the pointer is, in px of the axis and the rows. */
  joint: (end: HitEnd) => Point | null;
  point: (clientX: number, clientY: number) => Point | null;
  /** The bar under the pointer and its nearer side. */
  hit: (clientX: number, clientY: number, except: number) => HitEnd | null;
  /** The existing link by the keys of its tasks, or null once the data no longer has it. */
  existing: (old: NonNullable<LinkPull["old"]>) => TaskLink | null;
  check: (link: TaskLink, moves: LinkPull["moves"], old: TaskLink | null) => LinkRefusal | null;
  commit: (old: TaskLink | null, link: TaskLink) => void;
  cancelled: (refusal: LinkRefusal | null) => void;
  /** An end was pressed and released without a pull. */
  tapped: (key: string) => void;
}

interface Press extends Pick<LinkPull, "fixed" | "moves" | "old"> {
  startX: number;
  startY: number;
  x: number;
  y: number;
  events: AbortController;
  pull: LinkPull | null;
}

/**
 * Pulls a new link out of the end of a bar, or one end of an existing link to another bar. The
 * line follows the pointer without a render. Only another target renders the chart.
 */
export function useGanttLinkPull(options: Options) {
  const [pull, setPull] = React.useState<LinkPull | null>(null);
  const press = React.useRef<Press | null>(null);
  const line = React.useRef<SVGPathElement>(null);
  const ignoreClick = React.useRef(false);
  const tap = React.useRef<AbortController | null>(null);
  const latest = React.useRef(options);
  latest.current = options;

  const end = () => {
    press.current?.events.abort();
    press.current = null;
  };
  useClientLayoutEffect(() => () => {
    end();
    tap.current?.abort();
  }, []);

  /**
   * A tap acts on its release, because touch browsers may send no click after it. One that does
   * come would press what has opened under the finger, so it is dropped wherever it lands.
   */
  const dropClick = (release: PointerEvent, doc: Document) => {
    const events = new (doc.defaultView?.AbortController ?? AbortController)();
    const listeners = { capture: true, signal: events.signal };
    tap.current?.abort();
    tap.current = events;
    doc.addEventListener("pointerdown", () => events.abort(), listeners);
    doc.addEventListener("click", (next) => {
      // Keys and scripts click without a pointer.
      if (next.detail === 0) return;
      events.abort();
      next.preventDefault();
      next.stopImmediatePropagation();
    }, listeners);
    // Keeps the mouse events of a touch from moving the focus out of the dialog.
    if (release.pointerType === "touch") doc.addEventListener("touchend", (next) => {
      if (next.cancelable) next.preventDefault();
    }, { ...listeners, once: true, passive: false });
    setTimeout(() => events.abort(), clickDelay);
  };

  const cancel = () => {
    const pulled = press.current?.pull;
    end();
    setPull(null);
    if (pulled) latest.current.cancelled(pulled.refusal);
  };

  const draw = () => {
    const start = press.current, { find, joint, point } = latest.current;
    if (!start?.pull || !line.current) return;
    const { fixed, target } = start.pull;
    const from = joint({ at: find(fixed.key), side: fixed.side });
    const to = target ? joint({ at: find(target.key), side: target.side }) : point(start.x, start.y);
    line.current.setAttribute("d", from && to ? `M${from.x} ${from.y}L${to.x} ${to.y}` : "");
  };

  const follow = () => {
    const start = press.current;
    if (!start) return;
    const { find, keyOf, hit, existing, check } = latest.current, { fixed, moves } = start;
    const at = find(fixed.key), old = start.old && existing(start.old);
    if (at < 0 || (start.old && !old)) {
      cancel();
      return;
    }
    const found = hit(start.x, start.y, at), target = found && { key: keyOf(found.at), side: found.side };
    const link: TaskLink | null = found && (moves === "to"
      ? { from: at, to: found.at, type: `${fixed.side}${found.side}` }
      : { from: found.at, to: at, type: `${found.side}${fixed.side}` });
    const last = start.pull;
    if (!last || last.target?.key !== target?.key || last.target?.side !== target?.side) {
      // A release can arrive before React has rendered the last pointer move.
      start.pull = { fixed, moves, old: start.old, target, link, refusal: link && check(link, moves, old) };
      setPull(start.pull);
    }
    draw();
  };

  const drop = () => {
    // The data may have changed since the last move.
    if (press.current?.pull) press.current.pull = { ...press.current.pull, target: null };
    follow();
    const start = press.current, pulled = start?.pull;
    if (!start || !pulled) return;
    if (!pulled.link || pulled.refusal) {
      cancel();
      return;
    }
    const old = start.old && latest.current.existing(start.old);
    end();
    setPull(null);
    latest.current.commit(old, pulled.link);
  };

  const handlers = React.useRef({ follow, cancel, drop });
  handlers.current = { follow, cancel, drop };
  const pulling = pull !== null;
  const lost = pulling && (options.find(pull.fixed.key) < 0 || (pull.old !== null && !options.existing(pull.old)));
  useClientLayoutEffect(() => {
    if (lost) handlers.current.cancel();
    else draw();
  });

  React.useEffect(() => {
    const box = latest.current.view()?.box, view = box?.ownerDocument.defaultView;
    if (!pulling || !box || !view) return;
    let frame = 0, { scrollLeft, scrollTop } = box;
    const step = () => {
      const start = press.current, axis = latest.current.view();
      if (start && axis) {
        const area = box.getBoundingClientRect();
        const low = area.left + (axis.sign > 0 ? axis.nameWidth : 0), high = area.right - (axis.sign < 0 ? axis.nameWidth : 0);
        if (start.x < low + edge && start.x < start.startX) box.scrollLeft -= speed;
        else if (start.x > high - edge && start.x > start.startX) box.scrollLeft += speed;
        if (start.y < area.top + axis.headHeight + edge && start.y < start.startY) box.scrollTop -= speed;
        else if (start.y > area.bottom - edge && start.y > start.startY) box.scrollTop += speed;
        // The wheel scrolls during a pull too.
        if (box.scrollLeft !== scrollLeft || box.scrollTop !== scrollTop) {
          ({ scrollLeft, scrollTop } = box);
          handlers.current.follow();
        }
      }
      frame = view.requestAnimationFrame(step);
    };
    frame = view.requestAnimationFrame(step);
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // A dialog around the chart stays open.
      event.preventDefault();
      event.stopPropagation();
      handlers.current.cancel();
    };
    view.addEventListener("keydown", escape, true);
    return () => {
      view.cancelAnimationFrame(frame);
      view.removeEventListener("keydown", escape, true);
    };
  }, [pulling]);

  return {
    pull: lost ? null : pull,
    line,
    begin(event: React.PointerEvent<Element>, start: Pick<LinkPull, "fixed" | "moves" | "old">) {
      ignoreClick.current = false;
      const { view } = latest.current, box = view()?.box;
      if (event.button !== 0 || press.current || !box) return;
      const { pointerId, clientX, clientY } = event, doc = box.ownerDocument;
      const events = new (doc.defaultView?.AbortController ?? AbortController)();
      const current: Press = { ...start, startX: clientX, startY: clientY, x: clientX, y: clientY, events, pull: null };
      press.current = current;
      const listeners = { capture: true, signal: events.signal };
      const interrupt = () => (current.pull ? handlers.current.cancel() : end());
      doc.addEventListener("pointermove", (next) => {
        if (next.pointerId !== pointerId) return;
        if (next.pointerType === "mouse" && next.buttons === 0) {
          interrupt();
          return;
        }
        current.x = next.clientX;
        current.y = next.clientY;
        if (!current.pull) {
          if (Math.hypot(current.x - current.startX, current.y - current.startY) < threshold) return;
          // The row that was pressed may leave a virtual chart, the scroll area stays. Captured any
          // earlier, it would also get the click of a press that pulls nothing.
          box.setPointerCapture?.(pointerId);
        }
        ignoreClick.current = true;
        handlers.current.follow();
      }, listeners);
      doc.addEventListener("pointerup", (next) => {
        if (next.pointerId !== pointerId) return;
        if (current.pull) {
          handlers.current.drop();
          return;
        }
        end();
        // The end of an existing link is only pulled.
        if (current.old || latest.current.find(current.fixed.key) < 0) return;
        dropClick(next, doc);
        latest.current.tapped(current.fixed.key);
      }, listeners);
      doc.addEventListener("pointercancel", (next) => {
        if (next.pointerId === pointerId) interrupt();
      }, listeners);
      doc.defaultView?.addEventListener("blur", interrupt, { signal: events.signal });
      // The click of this press follows its release at once, also after Escape. A later one is new.
      const released = new (doc.defaultView?.AbortController ?? AbortController)();
      for (const type of ["pointerup", "pointercancel"]) {
        doc.addEventListener(type, (next) => {
          if ((next as PointerEvent).pointerId !== pointerId) return;
          released.abort();
          setTimeout(() => { ignoreClick.current = false; });
        }, { capture: true, signal: released.signal });
      }
    },
    /** True for the click that ends a pull, which must neither select the row nor open anything. */
    endsPull: () => ignoreClick.current,
  };
}
