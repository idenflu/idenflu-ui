import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import type { MovePlace, MoveRefusal, TaskMover } from "./gantt-move";
import type { AxisView } from "./use-gantt-drag";

/** Pointer travel that turns a press on the handle into a move instead of a click. */
const threshold = 4;
/** Sideways travel for one level. More than the indent, so a hand that drifts keeps the level. */
const levelStep = 24;
/** Distance from the edges of the rows where a move keeps scrolling, and the travel of one frame. */
const edge = 32;
const speed = 8;

export interface RowMove {
  key: string;
  place: MovePlace;
  refusal?: MoveRefusal;
}

interface Session {
  key: string;
  mover: TaskMover;
  /** What the mover was made from. */
  source: unknown;
  byKeys: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  /** Gap and level the user asked for. The place is the nearest one there is. */
  gap: number;
  wanted: number;
  events: AbortController | null;
  move: RowMove | null;
}

interface Options {
  view: () => AxisView | null;
  /** Another value whenever the rows or tasks changed. */
  source: unknown;
  /** The task while it may move, otherwise null. */
  find: (key: string) => TaskMover | null;
  /** Whether new data still has the tasks and rows the move began with. */
  unchanged: () => boolean;
  began: (key: string, byKeys: boolean) => void;
  /** The row under a height of the window, as the gap above or below it. */
  gapRow: (clientY: number) => number;
  /** Another place by the keyboard, which scrolls to it and reads it out. */
  reached: (move: RowMove, mover: TaskMover) => void;
  commit: (move: RowMove, mover: TaskMover) => void;
  cancelled: (key: string, refocus: boolean, refusal?: MoveRefusal) => void;
}

/**
 * Moves a row by its handle, with a pointer or, once Enter or Space took it, with the arrow keys.
 * Only the line between the rows changes until the release.
 */
export function useGanttMove(options: Options) {
  const [move, setMove] = React.useState<RowMove | null>(null);
  const session = React.useRef<Session | null>(null);
  const ignoreClick = React.useRef(false);
  const latest = React.useRef(options);
  latest.current = options;

  const end = () => {
    session.current?.events?.abort();
    session.current = null;
  };
  useClientLayoutEffect(() => end, []);

  const cancel = (refocus = true, refusal?: MoveRefusal) => {
    const moved = session.current?.move;
    end();
    setMove(null);
    if (moved) latest.current.cancelled(moved.key, refocus, refusal);
  };

  const refusalOf = (mover: TaskMover, place: MovePlace) => (mover.isHome(place) ? undefined : mover.refusal(place));

  /** The mover for the latest data, or null once the task cannot go on. */
  const current = (at: Session) => {
    if (at.source !== latest.current.source) {
      const mover = latest.current.unchanged() ? latest.current.find(at.key) : null;
      if (!mover) return null;
      at.mover = mover;
      at.source = latest.current.source;
      // The same tasks may have other links now, or a parent that became read-only.
      if (at.move) at.move = { ...at.move, refusal: refusalOf(mover, at.move.place) };
    }
    return at.mover;
  };

  const update = () => {
    const at = session.current, mover = at && current(at);
    if (!at) return;
    if (!mover) {
      cancel();
      return;
    }
    const place = mover.place(at.gap, at.wanted), last = at.move;
    if (last && last.place.parent === place.parent && last.place.index === place.index && last.place.line === place.line) return;
    // A release can arrive before React has rendered the last pointer move.
    at.move = { key: at.key, place, refusal: refusalOf(mover, place) };
    setMove(at.move);
    if (at.byKeys && last) latest.current.reached(at.move, mover);
  };

  const follow = () => {
    const at = session.current, view = latest.current.view(), mover = at && current(at);
    if (at && view && mover) {
      at.gap = mover.gapAt(latest.current.gapRow(at.y));
      at.wanted = mover.level + Math.trunc((view.sign * (at.x - at.startX)) / levelStep);
    }
    update();
  };

  const drop = () => {
    const at = session.current, mover = at && current(at);
    // Read after the mover, which looks at the latest data.
    const moved = at?.move;
    if (!mover || !moved || moved.refusal || mover.isHome(moved.place)) {
      cancel(true, moved?.refusal);
      return;
    }
    end();
    setMove(null);
    latest.current.commit(moved, mover);
  };

  const key = (event: KeyboardEvent) => {
    const at = session.current;
    if (!at) return;
    const { key: name } = event;
    if (["Shift", "Control", "Alt", "Meta"].includes(name)) return;
    // Nothing else of the chart, or of a dialog around it, reacts during a move.
    event.stopPropagation();
    if (name === "Tab") {
      cancel(false);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (name === "Escape") {
      if (!at.byKeys) skipClick();
      cancel();
      return;
    }
    const mover = at.byKeys ? current(at) : null;
    if (!mover) return;
    if (name === "Enter" || name === " ") {
      if (!event.repeat) drop();
      return;
    }
    const { sign = 1 } = latest.current.view() ?? {};
    if (name === "ArrowUp" || name === "ArrowDown") at.gap = Math.max(0, Math.min(mover.last, at.gap + (name === "ArrowDown" ? 1 : -1)));
    else if (name === "ArrowLeft" || name === "ArrowRight")
      at.wanted = Math.max(1, (at.move?.place.level ?? mover.level) + ((name === "ArrowRight") === (sign > 0) ? 1 : -1));
    else return;
    update();
  };

  /** The click after the release belongs to the move, also when Escape ended it before. */
  const skipClick = () => {
    const doc = latest.current.view()?.box.ownerDocument;
    if (!doc) return;
    const events = new (doc.defaultView?.AbortController ?? AbortController)();
    ignoreClick.current = true;
    for (const type of ["pointerup", "pointercancel"]) {
      doc.addEventListener(type, () => {
        events.abort();
        setTimeout(() => { ignoreClick.current = false; });
      }, { capture: true, signal: events.signal });
    }
  };

  const handlers = React.useRef({ follow, cancel, drop, key });
  handlers.current = { follow, cancel, drop, key };
  const { source } = options;
  useClientLayoutEffect(() => {
    const at = session.current;
    if (!at?.move) return;
    const { refusal } = at.move, mover = current(at);
    if (mover) {
      if (at.move.refusal === refusal) return;
      setMove(at.move);
      if (at.byKeys) latest.current.reached(at.move, mover);
      return;
    }
    if (!at.byKeys) skipClick();
    cancel();
  }, [source]);

  const moving = move !== null;
  React.useEffect(() => {
    const box = latest.current.view()?.box, view = box?.ownerDocument.defaultView;
    if (!moving || !box || !view) return;
    const events = new view.AbortController(), listeners = { capture: true, signal: events.signal };
    view.addEventListener("keydown", (event) => handlers.current.key(event), listeners);
    if (session.current?.byKeys) {
      // A press or another focus is the user going on elsewhere.
      box.ownerDocument.addEventListener("pointerdown", () => handlers.current.cancel(false), listeners);
      view.addEventListener("blur", (event) => { if (event.target === view) handlers.current.cancel(false); }, listeners);
      return () => events.abort();
    }
    let frame = 0, last = "";
    const step = () => {
      const at = session.current, axis = latest.current.view();
      if (at && axis) {
        const area = box.getBoundingClientRect();
        const low = Math.max(area.top + axis.headHeight, 0), high = Math.min(area.bottom, view.innerHeight);
        const by = at.y < low + edge && at.y < at.startY ? -speed : at.y > high - edge && at.y > at.startY ? speed : 0;
        if (by) {
          const before = box.scrollTop;
          box.scrollTop += by;
          // Without a height of its own, the page scrolls the chart.
          if (box.scrollTop === before) view.scrollBy(0, by);
        }
        // The wheel scrolls during a move too.
        const now = `${box.scrollTop} ${box.getBoundingClientRect().top}`;
        if (last && now !== last) handlers.current.follow();
        last = now;
      }
      frame = view.requestAnimationFrame(step);
    };
    frame = view.requestAnimationFrame(step);
    return () => {
      view.cancelAnimationFrame(frame);
      events.abort();
    };
  }, [moving]);

  const start = (name: string, byKeys: boolean, x = 0, y = 0): Session | null => {
    const mover = session.current ? null : latest.current.find(name);
    if (!mover) return null;
    session.current = {
      key: name, mover, source: latest.current.source, byKeys, startX: x, startY: y, x, y,
      gap: mover.first, wanted: mover.level, events: null, move: null,
    };
    return session.current;
  };

  return {
    move,
    /** Takes the row with the keyboard. */
    grab(name: string) {
      if (!start(name, true)) return;
      latest.current.began(name, true);
      update();
    },
    press(event: React.PointerEvent<HTMLElement>, name: string) {
      ignoreClick.current = false;
      const box = latest.current.view()?.box;
      if (event.button !== 0 || !box) return;
      const at = start(name, false, event.clientX, event.clientY);
      if (!at) return;
      const { pointerId } = event, doc = box.ownerDocument;
      at.events = new (doc.defaultView?.AbortController ?? AbortController)();
      const { signal } = at.events, listeners = { capture: true, signal };
      const interrupt = () => (at.move ? handlers.current.cancel() : end());
      doc.addEventListener("pointermove", (next) => {
        if (next.pointerId !== pointerId) return;
        if (next.pointerType === "mouse" && next.buttons === 0) {
          interrupt();
          return;
        }
        at.x = next.clientX;
        at.y = next.clientY;
        if (!at.move) {
          if (Math.hypot(at.x - at.startX, at.y - at.startY) < threshold) return;
          // The row may leave a virtual chart, the scroll area stays.
          box.setPointerCapture?.(pointerId);
          latest.current.began(name, false);
        }
        handlers.current.follow();
      }, listeners);
      doc.addEventListener("pointerup", (next) => {
        if (next.pointerId !== pointerId) return;
        if (!at.move) {
          end();
          return;
        }
        ignoreClick.current = true;
        handlers.current.drop();
        setTimeout(() => { ignoreClick.current = false; });
      }, listeners);
      doc.addEventListener("pointercancel", (next) => {
        if (next.pointerId === pointerId) interrupt();
      }, listeners);
      doc.defaultView?.addEventListener("blur", interrupt, { signal });
    },
    /** True for the click that ends a move, which must neither select the row nor open the menu. */
    endsMove: () => ignoreClick.current,
  };
}
