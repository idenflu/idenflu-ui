import * as React from "react";
import { useVirtualizer, defaultRangeExtractor, type Range } from "@tanstack/react-virtual";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import type { KanbanBoardCard } from "./kanban-cards";

/** What a card needs from a list that renders only the cards near the view. */
export interface VirtualCardProps {
  measure?: (element: HTMLElement | null) => void;
  index?: number;
  count?: number;
}

export interface KanbanListProps {
  laneId: string;
  labelledBy: string;
  cards: readonly KanbanBoardCard[];
  heldId?: string;
  /** Position of the marked place among the other cards, -1 without one. */
  markAt: number;
  marker: React.ReactNode;
  children: (card: KanbanBoardCard, virtual?: VirtualCardProps) => React.ReactNode;
}

export function KanbanList({
  laneId, labelledBy, cards, heldId, markAt, marker, children,
}: KanbanListProps) {
  let position = 0;
  return (
    <ul className="idsKanbanBoard-list" data-kanban-lane={laneId} aria-labelledby={labelledBy}>
      {cards.map((card) => (
        <React.Fragment key={card.id}>
          {card.id !== heldId && position++ === markAt && marker}
          {children(card)}
        </React.Fragment>
      ))}
      {markAt >= position && marker}
    </ul>
  );
}

/** Height of a card that was not measured yet. */
const estimate = 108;
const space = (height: number, key: string) => (
  <li key={key} className="idsKanbanBoard-space" style={{ height }} aria-hidden="true" />
);

/**
 * Renders the cards near the view and keeps the room of the others. The cards in `keep`, such
 * as the focused one and the one being dragged, stay in the document wherever they are.
 */
export function KanbanVirtualList({
  laneId, labelledBy, cards, heldId, markAt, marker, children, keep,
}: KanbanListProps & { keep: readonly (string | undefined)[] }) {
  const list = React.useRef<HTMLUListElement>(null);
  const [gap, setGap] = React.useState(8);
  useClientLayoutEffect(() => {
    const element = list.current;
    const read = element?.ownerDocument.defaultView?.getComputedStyle(element).rowGap;
    const size = Number.parseFloat(read ?? "");
    if (Number.isFinite(size) && size !== gap) setGap(size);
  });
  // The marked place counts without the held card. Its neighbours stay, so it has a position.
  let mark = markAt;
  const held = cards.findIndex((card) => card.id === heldId);
  if (mark >= 0 && held >= 0 && mark >= held) mark += 1;
  const kept = keep.flatMap((id) => {
    const index = id === undefined ? -1 : cards.findIndex((card) => card.id === id);
    // The neighbours let Tab continue from a focused card.
    return index < 0 ? [] : [index - 1, index, index + 1];
  });
  if (mark >= 0) kept.push(mark - 1, mark);
  const pinned = kept.filter((index) => index >= 0 && index < cards.length).join(" ");
  const rangeExtractor = React.useCallback(
    (range: Range) => {
      const indexes = new Set(defaultRangeExtractor(range));
      if (pinned) for (const index of pinned.split(" ")) indexes.add(Number(index));
      return [...indexes].filter((index) => index < range.count).sort((a, b) => a - b);
    },
    [pinned]
  );
  const virtualizer = useVirtualizer<HTMLUListElement, HTMLElement>({
    count: cards.length,
    getScrollElement: () => list.current,
    getItemKey: (index) => cards[index].id,
    estimateSize: () => estimate,
    // Measuring a newly visible card can resize a spacer. Defer that update until
    // ResizeObserver finishes delivering the current batch, including in WebKit.
    useAnimationFrameWithResizeObserver: true,
    overscan: 4,
    gap,
    rangeExtractor,
    initialRect: { width: 0, height: 640 },
  });
  // A card measured above the view moves the scroll by the difference. At the end of the list the
  // browser already does that, and both together would leave the end.
  virtualizer.shouldAdjustScrollPositionOnItemSizeChange = (item, delta, { scrollOffset }) => {
    const element = list.current;
    const atEnd =
      !!element && element.scrollTop + element.clientHeight >= element.scrollHeight - 1;
    return item.start < (scrollOffset ?? 0) && !(delta < 0 && atEnd);
  };
  const measure = virtualizer.measureElement;
  const items = virtualizer.getVirtualItems().filter(({ index }) => index < cards.length);
  const rows: React.ReactNode[] = [];
  let end = -gap;
  let next = 0;
  for (const item of items) {
    if (item.index > next) rows.push(space(Math.max(0, item.start - end - 2 * gap), `s${next}`));
    if (item.index === mark) rows.push(marker);
    rows.push(
      <React.Fragment key={item.key}>
        {children(cards[item.index], { measure, index: item.index, count: cards.length })}
      </React.Fragment>
    );
    end = item.end;
    next = item.index + 1;
  }
  if (next < cards.length)
    rows.push(space(Math.max(0, virtualizer.getTotalSize() - end - gap), `s${next}`));
  if (mark >= cards.length) rows.push(marker);
  return (
    <ul
      ref={list}
      className="idsKanbanBoard-list"
      data-kanban-lane={laneId}
      aria-labelledby={labelledBy}
    >
      {rows}
    </ul>
  );
}
