import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { scrollTowardPointer } from "./drag-scroll";
import type { KanbanBoardCard } from "./kanban-cards";
import type { KanbanBoardMessages } from "../locale/kanban-board-messages";

/** Pointer travel that turns a press on a card into a move instead of a click. */
const dragThreshold = 6;
/** Distance outside the board that still counts, so a finger can stop at the screen edge. */
const reach = 24;
/** Controls inside a card keep their own press. The handle is the exception. */
const controls =
  'a[href],button,input,select,textarea,label,summary,dialog,[popover],[contenteditable],[role="menu"]';

export interface Place {
  columnId: string;
  /** Position among the other cards of the column. */
  index: number;
}

interface Move {
  cardId: string;
  from: Place;
  /** Null while the pointer is outside the board. */
  to: Place | null;
  keyboard: boolean;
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
  move: Move | null;
}

export const cardElement = (root: Element | null, id: string) =>
  [...(root?.querySelectorAll<HTMLElement>("[data-kanban-card]") ?? [])].find(
    (element) => element.dataset.kanbanCard === id
  );

interface Options {
  board: React.RefObject<HTMLDivElement | null>;
  preview: React.RefObject<HTMLDivElement | null>;
  columns: readonly { id: string; title: string }[];
  groups: ReadonlyMap<string, readonly KanbanBoardCard[]>;
  text: KanbanBoardMessages;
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
  groups,
  text,
  canMove,
  blocked,
  commit,
  announce,
}: Options) {
  const [move, setMove] = React.useState<Move | null>(null);
  const press = React.useRef<Press | null>(null);
  const ignoreClick = React.useRef(false);

  const locate = (id: string) => {
    for (const [columnId, cards] of groups) {
      const index = cards.findIndex((card) => card.id === id);
      if (index >= 0) return { card: cards[index], place: { columnId, index } };
    }
    return undefined;
  };
  const same = (a: Place | null, b: Place | null) =>
    a?.columnId === b?.columnId && a?.index === b?.index;
  /** Cards of a column without the one that moves. */
  const others = (columnId: string, cardId: string) =>
    (groups.get(columnId) ?? []).filter((card) => card.id !== cardId);

  const found = move ? locate(move.cardId) : undefined;
  const reason =
    found && move?.to && !same(move.to, move.from) ? blocked(found.card, move.to) : undefined;

  const endPress = () => {
    press.current?.events.abort();
    press.current = null;
  };
  useClientLayoutEffect(() => endPress, []);

  const cancel = () => {
    endPress();
    if (found) announce(text.kept(found.card.title));
    setMove(null);
  };
  const drop = (target = move) => {
    const item = target && locate(target.cardId);
    if (
      !target || !item || !canMove(item.card) || !same(item.place, target.from) ||
      !target.to || !groups.has(target.to.columnId) || same(target.to, target.from)
    ) {
      cancel();
      return;
    }
    endPress();
    const refusal = target === move ? reason : blocked(item.card, target.to);
    if (refusal) {
      announce(refusal);
      // The keyboard user keeps the card and can choose another place.
      if (!target.keyboard) setMove(null);
      return;
    }
    setMove(null);
    commit(item.card, target.to, target.keyboard);
  };

  /** Marks a place chosen with the keyboard and reads it out. */
  const point = (card: KanbanBoardCard, from: Place, to: Place) => {
    setMove({ cardId: card.id, from, to, keyboard: true });
    const column = columns.find(({ id }) => id === to.columnId)!;
    const position = text.position(
      column.title,
      to.index + 1,
      others(to.columnId, card.id).length + 1
    );
    const refusal = same(to, from) ? undefined : blocked(card, to);
    announce(refusal ? `${position}. ${refusal}` : position);
  };

  /** Marks the place under the pointer: after every card whose center it has passed. */
  const follow = () => {
    const start = press.current;
    const element = board.current;
    const current = start && locate(start.cardId);
    if (!start || !element || !current) return;
    const { x, y } = start;
    const area = element.getBoundingClientRect();
    let to: Place | null = null;
    if (
      x >= area.left - reach &&
      x <= area.right + reach &&
      y >= area.top - reach &&
      y <= area.bottom + reach
    ) {
      const distance = (column: Element) => {
        const box = column.getBoundingClientRect();
        return Math.max(box.left - x, x - box.right, 0);
      };
      // Between two columns the nearer one takes the card.
      const elements = [...element.children];
      const index = elements.reduce(
        (best, column, at) => (distance(column) < distance(elements[best]) ? at : best),
        0
      );
      const cards = [
        ...elements[index].querySelectorAll<HTMLElement>("[data-kanban-card]"),
      ].filter((card) => card.dataset.kanbanCard !== start.cardId);
      to = {
        columnId: columns[index].id,
        index: cards.filter((card) => {
          const box = card.getBoundingClientRect();
          return y > box.top + box.height / 2;
        }).length,
      };
    }
    // A release can arrive before React has rendered the last pointer move.
    if (start.move && same(start.move.to, to)) return;
    start.move = {
      cardId: start.cardId, from: start.move?.from ?? current.place, to, keyboard: false,
    };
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

  // A card that leaves its column or stops being movable can no longer end its move.
  const lost =
    !!move &&
    (!found ||
      !canMove(found.card) ||
      !same(found.place, move.from) ||
      (!!move.to && !groups.has(move.to.columnId)));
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
        const under = [...element.children].find((column) => {
          const box = column.getBoundingClientRect();
          return start.x >= box.left && start.x <= box.right;
        });
        const list = under?.querySelector("ul");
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
    board.current
      ?.querySelector("[data-kanban-marker]")
      ?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [move]);

  const holds = (card: KanbanBoardCard) => !!move?.keyboard && move.cardId === card.id;

  return {
    move: lost ? null : move,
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
      if (!handle && control && element.contains(control)) return;
      // A finger on the card scrolls the page, so touch moves cards by the handle only.
      if (event.pointerType === "touch" && !handle) return;
      // The first move can already be over an empty column or outside the board.
      // Keep a plain click on the handle, and don't let text selection take the drag.
      if (!handle) event.preventDefault();
      const owner = handle ?? element;
      const { pointerId } = event;
      owner.setPointerCapture?.(pointerId);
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
      if (!holds(card) || !move?.to) return;
      const { columnId, index } = move.to;
      const last = others(columnId, card.id).length;
      const rtl =
        event.currentTarget.ownerDocument.defaultView?.getComputedStyle(event.currentTarget)
          .direction === "rtl";
      const beside = (step: number): Place => {
        const at = columns.findIndex(({ id }) => id === columnId) + (rtl ? -step : step);
        const column = columns[Math.max(0, Math.min(columns.length - 1, at))];
        return { columnId: column.id, index: Math.min(index, others(column.id, card.id).length) };
      };
      const to: Place | null | undefined =
        key === "ArrowUp"
          ? { columnId, index: Math.max(0, index - 1) }
          : key === "ArrowDown"
          ? { columnId, index: Math.min(last, index + 1) }
          : key === "Home"
          ? { columnId, index: 0 }
          : key === "End"
          ? { columnId, index: last }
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
      if (to) point(card, move.from, to);
      else cancel();
    },
  };
}
