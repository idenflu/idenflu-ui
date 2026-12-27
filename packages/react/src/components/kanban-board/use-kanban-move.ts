import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { followIntoView, measureFrames, scrollTowardPointer } from "./drag-scroll";
import type { KanbanBoardCard } from "./kanban-cards";
import type { KanbanView, Place } from "./kanban-view";
import type { KanbanBoardMessages } from "../locale/kanban-board-messages";

/** Pointer travel that turns a press on a card into a move instead of a click. */
const dragThreshold = 6;
/** Distance outside the board that still counts, so a finger can stop at the screen edge. */
const reach = 24;
/** Controls inside a card keep their own press. The handle is the exception. */
const controls =
  'a[href],button,input,select,textarea,label,summary,dialog,[popover],[contenteditable],[role="menu"]';

interface Move {
  cardId: string;
  from: Place;
  /** Null while the pointer is outside the board. */
  to: Place | null;
  /** Cards of the cell at the start, with the card that moves. */
  order: readonly string[];
  /** The marked place is the one of the card, wherever other cards push it. */
  home: boolean;
  /** Cards around the marked place. They keep its meaning while others come and go. */
  after?: string;
  before?: string;
  keyboard: boolean;
  /** Height of the card, which the marked place takes too. */
  height: number;
}

interface Press {
  cardId: string;
  events: AbortController;
  startX: number;
  startY: number;
  x: number;
  y: number;
  /** Pointer position inside the card, kept by the preview. */
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  /** Height of the board at the press. The marked place makes a column longer. */
  boardHeight: number;
  move: Move | null;
}

export const cardElement = (root: Element | null, id: string) =>
  [...(root?.querySelectorAll<HTMLElement>("[data-kanban-card]") ?? [])].find(
    (element) => element.dataset.kanbanCard === id
  );
export const columnElements = (root: Element | null) => [
  ...(root?.querySelectorAll<HTMLElement>(":scope > [data-kanban-column]") ?? []),
];
const laneElements = (column: Element) => [
  ...column.querySelectorAll<HTMLElement>("[data-kanban-lane]"),
];
/** Distance from a position to a range, 0 inside it. */
const outside = (at: number, low: number, high: number) => Math.max(low - at, at - high, 0);
const nearest = (elements: readonly Element[], distance: (element: Element) => number) =>
  elements.reduce<Element | undefined>(
    (best, element) => (!best || distance(element) < distance(best) ? element : best),
    undefined
  );

interface Options {
  board: React.RefObject<HTMLDivElement | null>;
  preview: React.RefObject<HTMLDivElement | null>;
  columns: readonly { id: string; title: string }[];
  view: KanbanView;
  /** Whether cards can change lanes at all. */
  /** Cards outside the view are not in the document and have no height yet. */
  virtualized: boolean;
  crossLanes: boolean;
  text: Required<KanbanBoardMessages>;
  canMove: (card: KanbanBoardCard) => boolean;
  /** Why a card cannot take a place. */
  blocked: (card: KanbanBoardCard, to: Place) => string | undefined;
  commit: (card: KanbanBoardCard, to: Place, keyboard: boolean) => void;
  announce: (message: string) => void;
}

/**
 * Moving a card with a pointer or with its handle and the arrow keys. The board keeps its
 * order and marks the new place until the drop, so a cancelled move changes nothing.
 */
export function useKanbanMove({
  board,
  preview,
  columns,
  view,
  virtualized,
  crossLanes,
  text,
  canMove,
  blocked,
  commit,
  announce,
}: Options) {
  const [move, setMove] = React.useState<Move | null>(null);
  const press = React.useRef<Press | null>(null);
  const ignoreClick = React.useRef(false);

  const has = (columnId: string) => columns.some((column) => column.id === columnId);
  const locate = (id: string): { card: KanbanBoardCard; place: Place } | undefined => {
    for (const { id: columnId } of columns)
      for (const { id: laneId } of view.lanes) {
        const cell = view.cell(columnId, laneId);
        const index = cell.findIndex((card) => card.id === id);
        if (index >= 0) return { card: cell[index], place: { columnId, laneId, index } };
      }
    return undefined;
  };
  const sameCell = (a: Place | null, b: Place | null) =>
    a?.columnId === b?.columnId && a?.laneId === b?.laneId;
  const same = (a: Place | null, b: Place | null) => sameCell(a, b) && a?.index === b?.index;
  /** Cards of a cell without the one that moves. */
  const others = (columnId: string, laneId: string, cardId: string) =>
    view.cell(columnId, laneId).filter((card) => card.id !== cardId);
  /** A sorted cell decides the place itself, and the card keeps its own in the same cell. */
  const settle = (card: KanbanBoardCard, from: Place, to: Place): Place =>
    !view.sorted
      ? to
      : sameCell(from, to)
      ? from
      : {
          ...to,
          index: view.sortedIndex(card, others(to.columnId, to.laneId, card.id)),
        };

  const mark = (
    card: KanbanBoardCard, from: Place, to: Place | null, keyboard: boolean, height: number
  ): Move => {
    const rest = to ? others(to.columnId, to.laneId, card.id) : [];
    return {
      cardId: card.id, from, to, keyboard, height,
      order: view.cell(from.columnId, from.laneId).map(({ id }) => id),
      home: same(to, from),
      after: to ? rest[to.index - 1]?.id : undefined,
      before: to ? rest[to.index]?.id : undefined,
    };
  };
  /**
   * The move in the latest cards, or undefined when it no longer means what the user sees: the card
   * is gone, locked or was moved by someone else, or both cards around the marked place left it.
   */
  const settled = (held: Move): { card: KanbanBoardCard; from: Place; to: Place | null } | undefined => {
    const found = locate(held.cardId);
    if (!found || !canMove(found.card) || !sameCell(found.place, held.from)) return undefined;
    const { card, place: from } = found;
    if (!view.sorted) {
      const now = view.cell(from.columnId, from.laneId).map(({ id }) => id);
      const known = new Set(held.order), present = new Set(now);
      const left = held.order.filter((id) => present.has(id));
      const stayed = now.filter((id) => known.has(id));
      const rest = (list: string[]) => JSON.stringify(list.filter((id) => id !== card.id));
      // The others kept their order and this card did not, so it was the one that moved.
      if (rest(left) === rest(stayed) && left.indexOf(card.id) !== stayed.indexOf(card.id)) return undefined;
    }
    const { to } = held;
    if (!to) return { card, from, to };
    if (!has(to.columnId) || !view.lanes.some(({ id }) => id === to.laneId)) return undefined;
    if (held.home) return { card, from, to: from };
    const rest = others(to.columnId, to.laneId, card.id);
    if (view.sorted) return { card, from, to: settle(card, from, to) };
    const at = (id?: string) => (id === undefined ? -1 : rest.findIndex((item) => item.id === id));
    const after = at(held.after), before = at(held.before);
    if (after >= 0 && before >= 0 && after > before) return undefined;
    if (after < 0 && before < 0 && rest.length && (held.after ?? held.before) !== undefined) return undefined;
    return { card, from, to: { ...to, index: after >= 0 ? after + 1 : Math.max(0, before) } };
  };

  const live = move ? settled(move) : undefined;
  const reason =
    live?.to && !same(live.to, live.from) ? blocked(live.card, live.to) : undefined;

  const endPress = () => {
    press.current?.events.abort();
    press.current = null;
  };
  useClientLayoutEffect(() => endPress, []);

  const cancel = () => {
    endPress();
    const held = move && locate(move.cardId);
    if (held) announce(text.kept(held.card.title));
    setMove(null);
  };
  const drop = (target = move) => {
    const item = target && settled(target);
    if (!target || !item?.to || same(item.to, item.from)) {
      cancel();
      return;
    }
    endPress();
    const refusal = target === move ? reason : blocked(item.card, item.to);
    if (refusal) {
      announce(refusal);
      // The keyboard user keeps the card and can choose another place.
      if (!target.keyboard) setMove(null);
      return;
    }
    setMove(null);
    commit(item.card, item.to, target.keyboard);
  };

  /** Marks a place chosen with the keyboard and reads it out. */
  const point = (card: KanbanBoardCard, from: Place, chosen: Place, note?: string) => {
    const to = settle(card, from, chosen);
    const height = cardElement(board.current, card.id)?.offsetHeight ?? 0;
    setMove(mark(card, from, to, true, height));
    const column = columns.find(({ id }) => id === to.columnId)!;
    const lane = view.lanes.find(({ id }) => id === to.laneId);
    const position = text.position(
      column.title,
      to.index + 1,
      others(to.columnId, to.laneId, card.id).length + 1
    );
    const read = view.lanes.length > 1 && lane ? text.inLane(lane.title, position) : position;
    const refusal = same(to, from) ? note : blocked(card, to);
    announce(refusal ? `${read}. ${refusal}` : read);
  };

  /** Marks the place under the pointer: after every card whose center it has passed. */
  const follow = () => {
    const start = press.current;
    const element = board.current;
    const current = start && locate(start.cardId);
    const held = start?.move && settled(start.move);
    // Another change took the card. The render that follows ends the move.
    if (!start || !element || !current || (start.move && !held)) return;
    const { x, y } = start;
    const area = element.getBoundingClientRect();
    let to: Place | null = null;
    if (
      x >= area.left - reach &&
      x <= area.right + reach &&
      y >= area.top - reach &&
      y <= area.top + start.boardHeight + reach
    ) {
      // Between two columns the nearer one takes the card.
      const elements = columnElements(element);
      const column = nearest(elements, (item) => {
        const box = item.getBoundingClientRect();
        return outside(x, box.left, box.right);
      });
      const columnId = columns[column ? elements.indexOf(column as HTMLElement) : -1]?.id;
      if (column && columnId !== undefined) {
        const list = nearest(laneElements(column), (item) => {
          const box = item.getBoundingClientRect();
          return outside(y, box.top, box.bottom);
        });
        // A collapsed column shows no list and takes the card at its end.
        const laneId =
          (list as HTMLElement | undefined)?.dataset.kanbanLane ?? view.laneOf(current.card);
        const rest = others(columnId, laneId, start.cardId);
        // Only some cards of a long column are in the document, so the last one that the
        // pointer has passed gives the position.
        const passed = [...(list?.querySelectorAll<HTMLElement>("[data-kanban-card]") ?? [])]
          .filter((card) => {
            const box = card.getBoundingClientRect();
            return card.dataset.kanbanCard !== start.cardId && y > box.top + box.height / 2;
          })
          .pop();
        to = settle(current.card, current.place, {
          columnId,
          laneId,
          index: list
            ? rest.findIndex((card) => card.id === passed?.dataset.kanbanCard) + 1
            : rest.length,
        });
      }
    }
    // A release can arrive before React has rendered the last pointer move.
    if (held && same(held.to, to)) return;
    start.move = mark(current.card, current.place, to, false, start.height);
    setMove(start.move);
  };

  /** A transformed ancestor moves a fixed element, so its own origin is measured first. */
  const origin = React.useRef({ x: 0, y: 0 });
  const placePreview = () => {
    const element = preview.current;
    const start = press.current;
    if (!element || !start) return;
    element.style.transform = `translate(${start.x - start.offsetX - origin.current.x}px, ${
      start.y - start.offsetY - origin.current.y
    }px)`;
  };

  // Other cards of the board may change. A move that lost its card or its place ends.
  const lost = !!move && !live;
  // Handlers of the document and of animation frames see the latest render.
  const latest = React.useRef({ follow, cancel, drop });
  latest.current = { follow, cancel, drop };
  React.useEffect(() => {
    if (lost) latest.current.cancel();
  }, [lost]);

  const dragging = !!move && !move.keyboard;
  useClientLayoutEffect(() => {
    const element = board.current;
    const view = element?.ownerDocument.defaultView;
    if (!dragging || !element || !view) return;
    const floating = preview.current;
    if (floating && press.current) {
      floating.style.width = `${press.current.width}px`;
      floating.style.transform = "none";
      const box = floating.getBoundingClientRect();
      origin.current = { x: box.left, y: box.top };
      placePreview();
    }
    let frame = 0;
    const step = () => {
      const start = press.current;
      if (start) {
        const under = columnElements(element).find((column) => {
          const box = column.getBoundingClientRect();
          return start.x >= box.left && start.x <= box.right;
        });
        const list =
          under &&
          nearest(laneElements(under), (item) => {
            const box = item.getBoundingClientRect();
            return outside(start.y, box.top, box.bottom);
          });
        if (scrollTowardPointer(list ?? element, start)) latest.current.follow();
      }
      frame = view.requestAnimationFrame(step);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // A dialog around the board stays open.
      event.preventDefault();
      event.stopPropagation();
      ignoreClick.current = true;
      latest.current.cancel();
    };
    frame = view.requestAnimationFrame(step);
    view.addEventListener("keydown", escape, true);
    return () => {
      view.cancelAnimationFrame(frame);
      view.removeEventListener("keydown", escape, true);
    };
  }, [dragging]);

  // The place chosen with the keyboard may be outside the visible part of the board.
  useClientLayoutEffect(() => {
    if (!move?.keyboard) return;
    return followIntoView(
      () =>
        board.current?.querySelector("[data-kanban-marker]") ??
        cardElement(board.current, move.cardId),
      virtualized ? measureFrames : 0
    );
  }, [move]);

  const holds = (card: KanbanBoardCard) => !!move?.keyboard && move.cardId === card.id;

  return {
    move: move && live ? { ...move, from: live.from, to: live.to } : null,
    reason,
    locate,
    others,
    press(event: React.PointerEvent<HTMLElement>, card: KanbanBoardCard) {
      const target = event.target as Element;
      const element = event.currentTarget;
      ignoreClick.current = false;
      // React also delivers presses from a dialog that the card content opened elsewhere.
      if (event.button !== 0 || press.current || !element.contains(target)) return;
      const handle = target.closest('[data-kanban-part="handle"]');
      const control = target.closest(controls);
      // The title opens the card on a click, and still moves it like the rest of the card.
      const title = control?.matches('[data-kanban-part="title"]') && event.pointerType !== "touch";
      if (!handle && !title && control && element.contains(control)) return;
      // A finger on the card scrolls the page, so touch moves cards by the handle only.
      if (event.pointerType === "touch" && !handle) return;
      // The first move can already be over an empty column or outside the board.
      // Keep a plain click on the handle, and don't let text selection take the drag.
      if (!handle && !title) event.preventDefault();
      const owner = handle ?? element;
      const { pointerId } = event;
      // Capturing a press on the title would take its click away.
      if (!title) owner.setPointerCapture?.(pointerId);
      const doc = element.ownerDocument;
      const events = new (doc.defaultView?.AbortController ?? AbortController)();
      const box = element.getBoundingClientRect();
      const start: Press = {
        cardId: card.id,
        events,
        startX: event.clientX,
        startY: event.clientY,
        x: event.clientX,
        y: event.clientY,
        offsetX: event.clientX - box.left,
        offsetY: event.clientY - box.top,
        width: box.width,
        height: box.height,
        boardHeight: board.current?.getBoundingClientRect().height ?? 0,
        move: null,
      };
      press.current = start;

      // Capture is not always granted. Track the initiating pointer even over empty
      // columns or outside the board, and remove every listener when this press ends.
      const options = { capture: true, signal: events.signal };
      const interrupt = () => {
        if (start.move) latest.current.cancel();
        else endPress();
      };
      doc.addEventListener("pointermove", (next) => {
        if (next.pointerId !== pointerId) return;
        if (next.pointerType === "mouse" && next.buttons === 0) {
          interrupt();
          return;
        }
        start.x = next.clientX;
        start.y = next.clientY;
        const distance = Math.hypot(start.x - start.startX, start.y - start.startY);
        if (!start.move && distance < dragThreshold) return;
        placePreview();
        latest.current.follow();
      }, options);
      doc.addEventListener("pointerup", (next) => {
        if (next.pointerId !== pointerId) return;
        if (!start.move) {
          endPress();
          return;
        }
        ignoreClick.current = true;
        latest.current.drop(start.move);
        // The click of this press follows at once. A later one comes from the keyboard.
        setTimeout(() => { ignoreClick.current = false; });
      }, options);
      doc.addEventListener("pointercancel", (next) => {
        if (next.pointerId === pointerId) interrupt();
      }, options);
      doc.addEventListener("lostpointercapture", (next) => {
        if (next.pointerId === pointerId && next.target === owner) interrupt();
      }, options);
      doc.defaultView?.addEventListener("blur", interrupt, { signal: events.signal });
    },
    click(event: React.MouseEvent) {
      if (!ignoreClick.current || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
    },
    /** A press on the handle, so assistive technology can pick up and drop a card too. */
    toggle(card: KanbanBoardCard) {
      const current = locate(card.id);
      if (holds(card)) drop();
      else if (current) point(current.card, current.place, current.place);
    },
    leave(card: KanbanBoardCard) {
      if (holds(card)) cancel();
    },
    key(event: React.KeyboardEvent<HTMLElement>, card: KanbanBoardCard) {
      const { key } = event;
      // Holding Enter would pick up and drop again and again.
      if (key === "Enter" && event.repeat) {
        event.preventDefault();
        return;
      }
      if (!holds(card) || !live?.to) return;
      const { from, to: marked } = live;
      const { columnId, laneId, index } = marked;
      const last = others(columnId, laneId, card.id).length;
      const rtl =
        event.currentTarget.ownerDocument.defaultView?.getComputedStyle(event.currentTarget)
          .direction === "rtl";
      const beside = (step: number): Place => {
        const at = columns.findIndex(({ id }) => id === columnId) + (rtl ? -step : step);
        const column = columns[Math.max(0, Math.min(columns.length - 1, at))];
        return {
          columnId: column.id,
          laneId,
          index: Math.min(index, others(column.id, laneId, card.id).length),
        };
      };
      const within = (at: number): Place => ({ columnId, laneId, index: at });
      /** One step up or down, into the next lane from the end of this one. */
      const step = (by: 1 | -1): Place => {
        const next = index + by;
        if (!view.sorted && next >= 0 && next <= last) return within(next);
        const lanes = view.lanes.filter(
          ({ id }) => id === laneId || id === from.laneId || (crossLanes && id)
        );
        const lane = lanes[lanes.findIndex(({ id }) => id === laneId) + by];
        if (!lane) return marked;
        const count = others(columnId, lane.id, card.id).length;
        return { columnId, laneId: lane.id, index: by > 0 ? 0 : count };
      };
      const to: Place | null | undefined =
        key === "ArrowUp"
          ? step(-1)
          : key === "ArrowDown"
          ? step(1)
          : key === "Home"
          ? within(0)
          : key === "End"
          ? within(last)
          : key === "ArrowLeft"
          ? beside(-1)
          : key === "ArrowRight"
          ? beside(1)
          : key === "Escape"
          ? null
          : undefined;
      if (to === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      const vertical = !key.endsWith("Left") && !key.endsWith("Right");
      if (to) point(card, from, to, view.sorted && vertical ? text.sorted : undefined);
      else cancel();
    },
  };
}
