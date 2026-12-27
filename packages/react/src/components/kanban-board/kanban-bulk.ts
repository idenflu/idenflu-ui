import {
  moveKanbanBoardCard,
  type KanbanBoardCard,
  type KanbanBoardChange,
  type KanbanBoardMove,
} from "./kanban-cards";

/** 일괄 변경에서 제외한 카드와 이유입니다. */
export interface KanbanBoardRefusal<Card extends KanbanBoardCard = KanbanBoardCard> {
  card: Card;
  /** locked는 disabled나 busy인 카드, limit은 가득 찬 열, rule은 validateMove의 거절입니다. */
  reason: "locked" | "limit" | "rule";
  /** validateMove가 반환한 문구입니다. reason이 rule일 때만 있습니다. */
  message?: string;
}

/** 일괄 변경의 결과입니다. 바꾸지 못한 카드가 있어도 나머지는 바꿉니다. */
export interface KanbanBoardBulkResult<Card extends KanbanBoardCard = KanbanBoardCard> {
  /** 변경을 적용한 새 목록입니다. */
  cards: Card[];
  /** 실제로 바꾼 내용입니다. undoKanbanBoardChanges에 전달하면 한 번에 되돌립니다. */
  changes: KanbanBoardChange<Card>[];
  /** 바꾸지 못한 카드입니다. */
  refused: KanbanBoardRefusal<Card>[];
}

/**
 * 여러 카드를 한 열의 끝으로 옮깁니다. cards 순서대로 한 장씩 확인하므로 열의 limit이 차면
 * 나머지 카드는 옮기지 않고 refused로 알려 줍니다. 이미 그 열에 있는 카드는 건너뜁니다.
 */
export function moveKanbanBoardCards<Card extends KanbanBoardCard>(
  cards: readonly Card[],
  target: { cardIds: readonly string[]; toColumnId: string },
  rules: {
    columns?: readonly { id: string; limit?: number }[];
    validateMove?: (move: KanbanBoardMove<Card>) => string | null | undefined;
  } = {}
): KanbanBoardBulkResult<Card> {
  const { toColumnId } = target;
  const chosen = new Set(target.cardIds);
  const limit = rules.columns?.find(({ id }) => id === toColumnId)?.limit;
  const changes: KanbanBoardMove<Card>[] = [];
  const refused: KanbanBoardRefusal<Card>[] = [];
  const before = cards.filter(({ columnId }) => columnId === toColumnId).length;
  // One pass gives the same result as moving the cards one after another: a card leaves behind
  // the cards of its column that stayed so far, and lands after the ones that already moved.
  const stayed: Card[] = [];
  const counts = new Map<string, number>();
  let end = -1;
  const stay = (card: Card) => {
    stayed.push(card);
    counts.set(card.columnId, (counts.get(card.columnId) ?? 0) + 1);
    if (card.columnId === toColumnId) end = stayed.length;
  };
  for (const card of cards) {
    if (!chosen.has(card.id) || card.columnId === toColumnId) {
      stay(card);
      continue;
    }
    const inside = before + changes.length;
    const move: KanbanBoardMove<Card> = {
      type: "move",
      card,
      fromColumnId: card.columnId,
      fromIndex: counts.get(card.columnId) ?? 0,
      toColumnId,
      toIndex: inside,
    };
    const reason =
      card.disabled || card.busy
        ? "locked"
        : limit !== undefined && inside >= limit
        ? "limit"
        : undefined;
    const message = reason ? undefined : rules.validateMove?.(move);
    if (reason || message) {
      refused.push(message ? { card, reason: "rule", message } : { card, reason: reason! });
      stay(card);
    } else changes.push(move);
  }
  const moved = changes.map(({ card }) => ({ ...card, columnId: toColumnId }));
  const at = end < 0 ? stayed.length : end;
  return {
    cards: [...stayed.slice(0, at), ...moved, ...stayed.slice(at)],
    changes,
    refused,
  };
}

/** 여러 카드의 담당자를 바꿉니다. disabled나 busy인 카드는 바꾸지 않고 refused로 알려 줍니다. */
export function assignKanbanBoardCards<Card extends KanbanBoardCard>(
  cards: readonly Card[],
  target: { cardIds: readonly string[]; assigneeId: string | null }
): KanbanBoardBulkResult<Card> {
  const chosen = new Set(target.cardIds);
  const { assigneeId } = target;
  const result: KanbanBoardBulkResult<Card> = { cards: [], changes: [], refused: [] };
  for (const card of cards) {
    const from = card.assigneeId ?? null;
    const same = !chosen.has(card.id) || from === assigneeId;
    const locked = !same && !!(card.disabled || card.busy);
    if (locked) result.refused.push({ card, reason: "locked" });
    if (same || locked) {
      result.cards.push(card);
      continue;
    }
    result.cards.push({ ...card, assigneeId });
    result.changes.push({
      type: "assignee",
      card,
      fromAssigneeId: from,
      toAssigneeId: assigneeId,
    });
  }
  return result;
}

// A bulk move always goes to one column, in board order. Each fromIndex counts the
// cards that stayed before this one, so we can insert a whole group at each gap.
// Fall back to the general undo if moves overlap or their original gap no longer exists.
function undoBulkMove<Card extends KanbanBoardCard>(
  cards: readonly Card[],
  moves: readonly KanbanBoardMove<Card>[]
): Card[] | undefined {
  const target = moves[0].toColumnId;
  const moved = new Set(moves.map(({ card }) => card.id));
  if (moved.size !== moves.length) return;
  const current = new Map<string, Card>();
  const columns = new Map<string, Card[]>();
  for (const card of cards) {
    if (moved.has(card.id)) {
      if (card.columnId !== target) return;
      current.set(card.id, card);
    } else {
      if (!columns.has(card.columnId)) columns.set(card.columnId, []);
      columns.get(card.columnId)!.push(card);
    }
  }

  const before = new Map<Card, Card[]>(), after = new Map<Card, Card[]>();
  const empty = new Map<string, Card[]>(), last = new Map<string, number>();
  // Reverse order also determines where columns that became empty reappear.
  for (const move of [...moves].reverse()) {
    const { fromColumnId: columnId, fromIndex: index } = move;
    if (move.laneCard || move.toColumnId !== target || columnId === target) return;
    const card = current.get(move.card.id);
    if (!card) continue;
    const column = columns.get(columnId) ?? [];
    if (index < 0 || index > (last.get(columnId) ?? column.length)) return;
    last.set(columnId, index);
    const restored = { ...card, columnId };
    if (!column.length) {
      if (!empty.has(columnId)) empty.set(columnId, []);
      empty.get(columnId)!.push(restored);
    } else {
      const group = index < column.length ? before : after;
      const anchor = column[index] ?? column[column.length - 1];
      if (!group.has(anchor)) group.set(anchor, []);
      group.get(anchor)!.push(restored);
    }
  }
  const result: Card[] = [];
  for (const card of cards) {
    if (moved.has(card.id)) continue;
    for (const item of before.get(card)?.reverse() ?? []) result.push(item);
    result.push(card);
    for (const item of after.get(card)?.reverse() ?? []) result.push(item);
  }
  for (const group of empty.values()) for (const card of group.reverse()) result.push(card);
  return result;
}

/**
 * 이동과 담당자 변경을 되돌린 새 목록을 반환합니다. 뒤에 바꾼 것부터 되돌리고, 그사이 바뀐
 * 다른 카드와 다른 필드는 유지합니다. 목록에서 지워진 카드는 건너뜁니다.
 */
export function undoKanbanBoardChanges<Card extends KanbanBoardCard>(
  cards: readonly Card[],
  changes: readonly KanbanBoardChange<Card>[]
): Card[] {
  if (changes.length > 1 && changes.every((change) => change.type === "assignee")) {
    const original = new Map<string, string | null>();
    for (const { card, fromAssigneeId } of changes) {
      if (!original.has(card.id)) original.set(card.id, fromAssigneeId);
    }
    return cards.map((card) =>
      original.has(card.id) ? { ...card, assigneeId: original.get(card.id)! } : card
    );
  }
  if (changes.length > 1 && changes.every((change) => change.type === "move")) {
    const restored = undoBulkMove(cards, changes);
    if (restored) return restored;
  }
  let next = [...cards];
  for (const change of [...changes].reverse()) {
    const { card } = change;
    if (change.type === "assignee") {
      next = next.map((other) =>
        other.id === card.id ? { ...other, assigneeId: change.fromAssigneeId } : other
      );
      continue;
    }
    const { laneCard } = change;
    if (laneCard) {
      // Only the fields that the lane set go back, so a later edit of the card stays.
      const keys = Object.keys({ ...card, ...laneCard }) as (keyof Card)[];
      const fields = keys.filter((key) => key !== "columnId" && card[key] !== laneCard[key]);
      next = next.map((other) => {
        if (other.id !== card.id) return other;
        const restored = { ...other };
        for (const key of fields) restored[key] = card[key];
        return restored;
      });
    }
    next = moveKanbanBoardCard(next, {
      cardId: card.id,
      toColumnId: change.fromColumnId,
      toIndex: change.fromIndex,
    });
  }
  return next;
}
