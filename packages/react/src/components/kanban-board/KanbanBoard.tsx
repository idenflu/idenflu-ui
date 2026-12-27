import * as React from "react";
import { cva } from "class-variance-authority";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { useLocale } from "../locale/LocaleProvider";
import { KanbanCard, type CardActions } from "./KanbanCard";
import {
  cardsByColumn,
  moveKanbanBoardCard,
  type KanbanBoardCard,
  type KanbanBoardMove,
} from "./kanban-cards";
import { cardElement, useKanbanMove, type Place } from "./use-kanban-move";

export { moveKanbanBoardCard, type KanbanBoardCard, type KanbanBoardMove };

/** 상태 하나를 나타내는 열입니다. */
export interface KanbanBoardColumn {
  /** 보드 안에서 겹치지 않는 값입니다. 카드의 columnId와 연결합니다. */
  id: string;
  /** 열의 제목입니다. 이동 메뉴와 안내에도 사용합니다. */
  title: string;
  /**
   * 열에 둘 수 있는 최대 카드 수입니다. 가득 차면 다른 열에서 옮길 수 없고, 열 안의
   * 순서는 바꿀 수 있습니다.
   * @defaultValue undefined
   */
  limit?: number;
}

/** 카드에 지정할 수 있는 담당자입니다. */
export interface KanbanBoardAssignee {
  /** 카드의 assigneeId와 연결하는 값입니다. */
  id: string;
  /** 목록과 카드에 표시하는 이름입니다. */
  name: string;
  /**
   * 새로 지정할 수 없게 합니다. 이미 지정한 카드에는 이름을 계속 표시합니다.
   * @defaultValue false
   */
  disabled?: boolean;
}

/** 카드 한 장의 담당자 변경입니다. 담당자가 없으면 null입니다. */
export interface KanbanBoardAssigneeChange<
  Card extends KanbanBoardCard = KanbanBoardCard
> {
  type: "assignee";
  /** 바꾸기 전의 카드입니다. */
  card: Card;
  fromAssigneeId: string | null;
  toAssigneeId: string | null;
}

/** 사용자가 바꾼 내용입니다. type으로 이동과 담당자 변경을 구분합니다. */
export type KanbanBoardChange<Card extends KanbanBoardCard = KanbanBoardCard> =
  | KanbanBoardMove<Card>
  | KanbanBoardAssigneeChange<Card>;

/** KanbanBoard 내부 요소에 추가할 클래스입니다. */
export interface KanbanBoardClassNames {
  /** 제목과 카드 목록을 포함한 열입니다. */
  column?: string;
  /** 카드입니다. */
  card?: string;
}

export interface KanbanBoardProps<Card extends KanbanBoardCard = KanbanBoardCard>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "aria-label" | "role"> {
  /** 보드의 접근 가능한 이름입니다. */
  label: string;
  /** 왼쪽부터 표시할 열입니다. */
  columns: readonly KanbanBoardColumn[];
  /**
   * 앱에서 관리하는 카드 목록입니다. 배열의 순서가 열 안의 순서입니다.
   * @defaultValue undefined
   */
  cards?: readonly Card[];
  /**
   * cards를 생략했을 때 처음 표시할 카드 목록입니다.
   * @defaultValue []
   */
  defaultCards?: readonly Card[];
  /**
   * 카드를 옮기거나 담당자를 바꾸면 새 목록과 바뀐 내용을 전달합니다. 끄는 동안에는
   * 호출하지 않고 놓을 때 한 번 호출합니다.
   * @defaultValue undefined
   */
  onCardsChange?: (cards: Card[], change: KanbanBoardChange<Card>) => void;
  /**
   * 담당자 목록입니다. 지정하면 카드마다 담당자를 고르는 필드를 표시합니다.
   * @defaultValue undefined
   */
  assignees?: readonly KanbanBoardAssignee[];
  /**
   * 옮길 수 없는 이유를 반환하면 이동을 막고 그 문구를 안내합니다. 옮길 수 있으면
   * undefined나 null을 반환합니다. 끄는 동안 여러 번 호출하므로 계산만 합니다.
   * @defaultValue undefined
   */
  validateMove?: (move: KanbanBoardMove<Card>) => string | null | undefined;
  /**
   * 카드의 제목과 담당자 사이에 표시할 내용입니다. 버튼과 링크도 넣을 수 있습니다.
   * @defaultValue undefined
   */
  renderCard?: (card: Card) => React.ReactNode;
  /**
   * 모든 카드의 이동과 담당자 변경을 막습니다.
   * @defaultValue false
   */
  readOnly?: boolean;
  /**
   * 내부 요소에 클래스를 추가합니다. column, card 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: KanbanBoardClassNames;
}

const boardClasses = cva("idsKanbanBoard-root");
const columnClasses = cva("idsKanbanBoard-column");
const noCards: readonly never[] = [];

/** Focus that keeps the ring hidden after a drag. The DOM types do not list focusVisible yet. */
const quietly: FocusOptions & { focusVisible: boolean } = {
  preventScroll: true,
  focusVisible: false,
};

export const KanbanBoard = React.forwardRef<HTMLDivElement, KanbanBoardProps>(
  function KanbanBoard(
    {
      label,
      columns,
      cards: cardsProp,
      defaultCards = noCards,
      onCardsChange,
      assignees,
      validateMove,
      renderCard,
      readOnly = false,
      className,
      classNames,
      ...props
    },
    ref
  ) {
    const text = useLocale().messages.kanbanBoard;
    const id = React.useId();
    const board = React.useRef<HTMLDivElement>(null);
    const preview = React.useRef<HTMLDivElement>(null);
    const [cards, setCards] = useValue(cardsProp, defaultCards);
    const [message, setMessage] = React.useState("");
    const groups = React.useMemo(
      () => cardsByColumn(cards, columns.map((column) => column.id)),
      [cards, columns]
    );
    const options = React.useMemo(
      () =>
        assignees?.map(({ id: value, name, disabled }) => ({ value, label: name, disabled })),
      [assignees]
    );

    const describe = (card: KanbanBoardCard, to: Place): KanbanBoardMove => ({
      type: "move",
      card,
      fromColumnId: card.columnId,
      fromIndex: groups.get(card.columnId)!.indexOf(card),
      toColumnId: to.columnId,
      toIndex: to.index,
    });
    const blocked = (card: KanbanBoardCard, to: Place) => {
      const limit = columns.find((column) => column.id === to.columnId)?.limit;
      if (
        limit !== undefined &&
        card.columnId !== to.columnId &&
        groups.get(to.columnId)!.length >= limit
      )
        return text.limitReached(limit);
      return validateMove?.(describe(card, to)) || undefined;
    };
    const change = (next: KanbanBoardCard[], detail: KanbanBoardChange) => {
      setCards(next);
      onCardsChange?.(next, detail);
    };

    // The app may refuse or reorder the move, so its result is read from the cards it kept.
    const [result, setResult] = React.useState<{ move: KanbanBoardMove; quiet: boolean }>();
    const commit = (card: KanbanBoardCard, to: Place, quiet: boolean) => {
      setResult({ move: describe(card, to), quiet });
      change(
        moveKanbanBoardCard(cards, { cardId: card.id, toColumnId: to.columnId, toIndex: to.index }),
        describe(card, to)
      );
    };
    const mover = useKanbanMove({
      board,
      preview,
      columns,
      groups,
      text,
      canMove: (card) => !readOnly && !card.disabled && !card.busy,
      blocked,
      commit: (card, to, keyboard) => commit(card, to, !keyboard),
      announce: setMessage,
    });

    // A card that changes columns is a new element, so the focus inside it is given back by
    // name. This also covers a move that the app takes back later.
    const focused = React.useRef<{ cardId: string; columnId: string; part: string } | null>(null);
    const focusCard = (options?: FocusOptions) => {
      const last = focused.current;
      if (!last) return;
      const element = cardElement(board.current, last.cardId);
      const target =
        element?.querySelector<HTMLElement>(`[data-kanban-part="${last.part}"]`) ??
        element?.querySelector<HTMLElement>("[data-kanban-part]") ??
        [...(board.current?.children ?? [])][
          Math.max(
            0,
            columns.findIndex((column) => column.id === last.columnId)
          )
        ];
      (target as HTMLElement | undefined)?.focus(options);
    };
    useClientLayoutEffect(() => {
      const owner = board.current?.ownerDocument;
      const active = owner?.activeElement;
      if (!focused.current || (active && active !== owner?.body)) return;
      focusCard();
      // The focus brings only its button into view. The user looks for the whole card.
      cardElement(board.current, focused.current?.cardId ?? "")?.scrollIntoView?.({
        block: "nearest",
        inline: "nearest",
      });
    });
    useClientLayoutEffect(() => {
      if (!result) return;
      const { card, fromColumnId, fromIndex } = result.move;
      const place = mover.locate(card.id)?.place;
      const column = columns.find((item) => item.id === place?.columnId);
      if (!place || !column) return;
      setMessage(
        place.columnId === fromColumnId && place.index === fromIndex
          ? text.kept(card.title)
          : text.moved(
              card.title,
              column.title,
              place.index + 1,
              groups.get(column.id)!.length
            )
      );
      if (!result.quiet) return;
      // After a drag the next key press continues from the card.
      focused.current = { cardId: card.id, columnId: column.id, part: "handle" };
      focusCard(quietly);
    }, [result]);

    const latest = React.useRef<CardActions>(null!);
    latest.current = {
      press: mover.press,
      drag: mover.drag,
      release: mover.release,
      interrupt: mover.interrupt,
      click: mover.click,
      toggle: mover.toggle,
      leave: mover.leave,
      key: mover.key,
      targets: (card) => {
        const place = mover.locate(card.id)?.place;
        if (!place) return { within: [], columns: [] };
        const last = mover.others(place.columnId, card.id).length;
        const target = (key: string, name: string, to: Place) => {
          const unavailable = to.index < 0 || to.index > last;
          const still = to.columnId === place.columnId && to.index === place.index;
          const reason = unavailable || still ? undefined : blocked(card, to);
          return { key, label: name, reason, disabled: unavailable || still || !!reason };
        };
        const inside = (key: string, name: string, index: number) =>
          target(key, name, { columnId: place.columnId, index });
        return {
          within: [
            inside("top", text.moveToTop, 0),
            inside("up", text.moveUp, place.index - 1),
            inside("down", text.moveDown, place.index + 1),
            inside("bottom", text.moveToBottom, last),
          ],
          columns: columns
            .filter((column) => column.id !== place.columnId)
            .map((column) => {
              const to = { columnId: column.id, index: groups.get(column.id)!.length };
              const reason = blocked(card, to);
              return {
                key: `column:${column.id}`,
                label: text.moveToColumn(column.title),
                reason,
                disabled: !!reason,
              };
            }),
        };
      },
      choose: (card, key) => {
        const place = mover.locate(card.id)?.place;
        if (!place) return;
        const columnId = key.startsWith("column:") ? key.slice(7) : place.columnId;
        const index = {
          top: 0,
          up: place.index - 1,
          down: place.index + 1,
        }[key];
        commit(
          card,
          { columnId, index: index ?? mover.others(columnId, card.id).length },
          false
        );
      },
      assign: (card, assigneeId) => {
        const next = assigneeId || null;
        change(
          cards.map((other) => (other === card ? { ...card, assigneeId: next } : other)),
          {
            type: "assignee",
            card,
            fromAssigneeId: card.assigneeId ?? null,
            toAssigneeId: next,
          }
        );
      },
    };
    const actions = React.useMemo<CardActions>(
      () => ({
        press: (event, card) => latest.current.press(event, card),
        drag: (event) => latest.current.drag(event),
        release: (event) => latest.current.release(event),
        interrupt: (event) => latest.current.interrupt(event),
        click: (event) => latest.current.click(event),
        toggle: (card) => latest.current.toggle(card),
        leave: (card) => latest.current.leave(card),
        key: (event, card) => latest.current.key(event, card),
        targets: (card) => latest.current.targets(card),
        choose: (card, key) => latest.current.choose(card, key),
        assign: (card, assigneeId) => latest.current.assign(card, assigneeId),
      }),
      []
    );

    const { move, reason } = mover;
    const moving = move ? mover.locate(move.cardId)?.card : undefined;
    const marker = (
      <li key="marker" className="idsKanbanBoard-marker" aria-hidden="true" data-kanban-marker="" />
    );
    return (
      <div
        {...props}
        ref={ref}
        role="group"
        aria-label={label}
        className={boardClasses({ className })}
        data-moving={move ? true : undefined}
      >
        <div
          ref={board}
          className="idsKanbanBoard-columns"
          // Without a control inside, the keyboard needs a stop to scroll the columns.
          tabIndex={(readOnly && !assignees) || !cards.length ? 0 : undefined}
          role={(readOnly && !assignees) || !cards.length ? "group" : undefined}
          aria-label={(readOnly && !assignees) || !cards.length ? label : undefined}
          onFocus={(event) => {
            const element = event.target.closest<HTMLElement>("[data-kanban-card]");
            const card = cards.find((item) => item.id === element?.dataset.kanbanCard);
            focused.current = card
              ? {
                  cardId: card.id,
                  columnId: card.columnId,
                  part:
                    event.target.closest<HTMLElement>("[data-kanban-part]")?.dataset
                      .kanbanPart ?? "handle",
                }
              : null;
          }}
          onBlur={(event) => {
            // Leaving the window keeps the active element, and the focus returns to it.
            if (event.target.ownerDocument.activeElement !== event.target)
              focused.current = null;
          }}
        >
          {columns.map((column, index) => {
            const own = groups.get(column.id)!;
            const over = move?.to?.columnId === column.id;
            const shown = over && !reason ? move!.to!.index : -1;
            let position = 0;
            return (
              <div
                key={column.id}
                role="group"
                aria-labelledby={`${id}-${index}-title ${id}-${index}-count`}
                className={columnClasses({ className: classNames?.column })}
                data-over={over || undefined}
                data-blocked={(over && !!reason) || undefined}
                tabIndex={-1}
              >
                <div className="idsKanbanBoard-columnHeader">
                  <span id={`${id}-${index}-title`} className="idsKanbanBoard-columnTitle">
                    {column.title}
                  </span>
                  <span
                    id={`${id}-${index}-count`}
                    className="idsKanbanBoard-count"
                    data-exceeded={
                      (column.limit !== undefined && own.length > column.limit) || undefined
                    }
                  >
                    {text.count(own.length, column.limit)}
                  </span>
                </div>
                {over && reason && <p className="idsKanbanBoard-reason">{reason}</p>}
                {!own.length && <p className="idsKanbanBoard-empty">{text.empty}</p>}
                <ul
                  className="idsKanbanBoard-list"
                  aria-labelledby={`${id}-${index}-title`}
                >
                  {own.map((card) => {
                    const held = card.id === move?.cardId;
                    const mark = !held && position++ === shown;
                    return (
                      <React.Fragment key={card.id}>
                        {mark && marker}
                        <KanbanCard
                          card={card}
                          moving={held ? (move!.keyboard ? "hold" : "drag") : undefined}
                          readOnly={readOnly}
                          assignees={options}
                          content={renderCard}
                          className={classNames?.card}
                          helpId={`${id}-help`}
                          text={text}
                          actions={actions}
                        />
                      </React.Fragment>
                    );
                  })}
                  {shown >= position && marker}
                </ul>
              </div>
            );
          })}
        </div>
        <p id={`${id}-help`} hidden>
          {text.moveHelp}
        </p>
        <p className="idsKanbanBoard-status" role="status">
          {message}
        </p>
        {move && !move.keyboard && moving && (
          <div
            ref={preview}
            className="idsKanbanBoard-preview"
            data-blocked={!!reason || undefined}
            aria-hidden="true"
          >
            {moving.title}
          </div>
        )}
      </div>
    );
  }
) as <Card extends KanbanBoardCard = KanbanBoardCard>(
  props: KanbanBoardProps<Card> & React.RefAttributes<HTMLDivElement>
) => React.ReactElement | null;
