import * as React from "react";
import { cva } from "class-variance-authority";
import { PlusIcon } from "../../icons";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { Avatar } from "../avatar/Avatar";
import { useGroupMessages } from "../locale/locale-context";
import { enMessages, koMessages } from "../locale/kanban-board-messages";
import { KanbanCard, type CardActions, type MenuTarget } from "./KanbanCard";
import { KanbanColumnHeader, limitState, type ColumnCommand } from "./KanbanColumnHeader";
import { KanbanComposer } from "./KanbanComposer";
import { KanbanList, KanbanVirtualList, type VirtualCardProps } from "./KanbanList";
import { KanbanNav } from "./KanbanNav";
import {
  moveKanbanBoardCard,
  type KanbanBoardAssigneeChange,
  type KanbanBoardCard,
  type KanbanBoardChange,
  type KanbanBoardMove,
} from "./kanban-cards";
import {
  assignKanbanBoardCards,
  moveKanbanBoardCards,
  undoKanbanBoardChanges,
  type KanbanBoardBulkResult,
  type KanbanBoardRefusal,
} from "./kanban-bulk";
import {
  columnIndex,
  kanbanView,
  type KanbanBoardColumnChange,
  type KanbanBoardLane,
  type KanbanBoardSwimlanes,
  type Place,
} from "./kanban-view";
import { followIntoView, measureFrames } from "./drag-scroll";
import { cardElement, columnElements, useKanbanMove } from "./use-kanban-move";

export {
  assignKanbanBoardCards,
  moveKanbanBoardCard,
  moveKanbanBoardCards,
  undoKanbanBoardChanges,
  type KanbanBoardAssigneeChange,
  type KanbanBoardBulkResult,
  type KanbanBoardCard,
  type KanbanBoardChange,
  type KanbanBoardColumnChange,
  type KanbanBoardLane,
  type KanbanBoardMove,
  type KanbanBoardRefusal,
  type KanbanBoardSwimlanes,
};

/** 상태 하나를 나타내는 열입니다. */
export interface KanbanBoardColumn {
  /** 보드 안에서 겹치지 않는 값입니다. 카드의 columnId와 연결합니다. */
  id: string;
  /** 열의 제목입니다. 이동 메뉴와 안내에도 사용합니다. */
  title: string;
  /**
   * 펼친 열의 제목과 건수 아래에 표시할 요약입니다. 열의 이름과 이동 메뉴에는 포함하지 않습니다.
   * @defaultValue undefined
   */
  headerSummary?: React.ReactNode;
  /**
   * 열에 둘 수 있는 최대 카드 수입니다. 필터로 숨긴 카드도 셉니다. 가득 차면 다른 열에서
   * 옮기거나 새로 추가할 수 없고, 열 안의 순서는 바꿀 수 있습니다.
   * @defaultValue undefined
   */
  limit?: number;
  /**
   * 제목 앞에 표시하는 점의 색입니다. 상태는 제목으로도 구별되게 적습니다.
   * @defaultValue undefined
   */
  color?: "neutral" | "info" | "primary" | "success" | "warning" | "danger";
  /**
   * 이름을 바꾸거나 삭제할 수 없게 합니다. 업무 규칙이 기대는 열에 사용합니다.
   * @defaultValue false
   */
  locked?: boolean;
  /**
   * 열 아래의 ‘카드 추가’를 숨깁니다. 완료처럼 새 카드를 만들지 않는 열에 사용합니다.
   * @defaultValue false
   */
  hideCardAdd?: boolean;
}

/** 카드에 지정할 수 있는 담당자입니다. */
export interface KanbanBoardAssignee {
  /** 카드의 assigneeId와 연결하는 값입니다. */
  id: string;
  /** 목록과 카드에 표시하는 이름입니다. */
  name: string;
  /**
   * 이름 앞의 원에 넣을 이미지입니다. 장식으로 처리하므로 img의 alt는 비워 둡니다. 생략하면
   * 이름의 첫 글자를 표시합니다.
   * @defaultValue undefined
   */
  avatar?: React.ReactNode;
  /**
   * 새로 지정할 수 없게 합니다. 이미 지정한 카드에는 이름을 계속 표시합니다.
   * @defaultValue false
   */
  disabled?: boolean;
}

/** 열 아래에서 입력한 새 카드입니다. 앱이 id를 붙여 cards에 넣습니다. */
export interface KanbanBoardCardDraft {
  /** 앞뒤 공백을 뺀 제목입니다. */
  title: string;
  /** 카드를 추가한 열입니다. */
  columnId: string;
  /**
   * 카드를 추가한 가로 묶음입니다. swimlanes를 지정했을 때만 있고, ‘기타’에서는 없습니다.
   * @defaultValue undefined
   */
  laneId?: string;
}

/** actionsRef로 받는 조작입니다. */
export interface KanbanBoardActions {
  /**
   * 카드를 보이는 곳으로 스크롤하고 포커스를 옮깁니다. 필터나 접은 열 때문에 보이지 않으면
   * 옮기지 않고 false를 반환합니다.
   */
  focusCard: (cardId: string) => boolean;
  /** 열을 보이는 곳으로 스크롤하고 포커스를 옮깁니다. 없는 열이면 false를 반환합니다. */
  focusColumn: (columnId: string) => boolean;
}

/** KanbanBoard 내부 요소에 추가할 클래스입니다. */
export interface KanbanBoardClassNames {
  /** 제목과 카드 목록을 포함한 열입니다. */
  column?: string;
  /** 카드입니다. */
  card?: string;
}

export interface KanbanBoardProps<
  Card extends KanbanBoardCard = KanbanBoardCard,
  Column extends KanbanBoardColumn = KanbanBoardColumn
> extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "aria-label" | "role"> {
  /** 보드의 접근 가능한 이름입니다. */
  label: string;
  /** 왼쪽부터 표시할 열입니다. */
  columns: readonly Column[];
  /**
   * 열 메뉴와 ‘열 추가’를 표시하고, 추가·이름 변경·순서 변경·삭제를 새 목록과 함께
   * 전달합니다. 카드가 있는 열은 필터로 숨긴 카드만 있어도 삭제할 수 없습니다.
   * @defaultValue undefined
   */
  onColumnsChange?: (
    columns: (Column | KanbanBoardColumn)[],
    change: KanbanBoardColumnChange<Column | KanbanBoardColumn>
  ) => void;
  /**
   * 열을 좁게 접는 버튼을 표시합니다. 접은 열에도 카드를 놓을 수 있습니다.
   * @defaultValue false
   */
  collapsible?: boolean;
  /**
   * 접은 열의 id를 앱에서 관리합니다. onCollapsedColumnIdsChange와 함께 사용합니다.
   * @defaultValue undefined
   */
  collapsedColumnIds?: readonly string[];
  /**
   * collapsedColumnIds를 생략했을 때 처음 접어 둘 열입니다.
   * @defaultValue []
   */
  defaultCollapsedColumnIds?: readonly string[];
  /**
   * 열을 접거나 펼치면 접은 열의 새 목록을 전달합니다.
   * @defaultValue undefined
   */
  onCollapsedColumnIdsChange?: (columnIds: string[]) => void;
  /**
   * 열이 옆으로 넘칠 때 보드 위에 열 바로가기를 표시합니다.
   * @defaultValue true
   */
  columnNavigation?: boolean;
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
   * 열 아래에 ‘카드 추가’를 표시하고, 제목을 입력하면 호출합니다. 앱이 id를 붙여 cards의
   * 끝에 넣습니다. 가득 찬 열에서는 누를 수 없습니다.
   * @defaultValue undefined
   */
  onCardAdd?: (draft: KanbanBoardCardDraft) => void;
  /**
   * 카드 제목을 버튼으로 바꾸고, 누르면 호출합니다. Drawer 같은 상세 화면을 엽니다.
   * @defaultValue undefined
   */
  onCardOpen?: (card: Card) => void;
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
   * 표시할 카드만 true를 반환합니다. 숨긴 카드도 열의 limit과 순서에 남습니다. cards를 직접
   * 걸러 전달하면 둘 다 잃으므로 이 속성을 사용합니다.
   * @defaultValue undefined
   */
  filterCard?: (card: Card) => boolean;
  /**
   * 열 안에서 카드를 정렬해 표시합니다. cards의 순서는 바꾸지 않습니다. 정렬하는 동안에는 열
   * 안의 순서를 바꿀 수 없고, 다른 열로 옮긴 카드는 정렬한 위치에 놓입니다.
   * @defaultValue undefined
   */
  compareCards?: (a: Card, b: Card) => number;
  /**
   * 담당자나 프로젝트처럼 카드의 필드로 보드를 가로로 묶습니다.
   * @defaultValue undefined
   */
  swimlanes?: KanbanBoardSwimlanes<Card>;
  /**
   * 카드마다 선택 체크박스를 표시합니다. disabled 카드는 선택할 수 없습니다.
   * @defaultValue false
   */
  selectable?: boolean;
  /**
   * 선택한 카드의 id를 앱에서 관리합니다. onSelectedCardIdsChange와 함께 사용합니다.
   * @defaultValue undefined
   */
  selectedCardIds?: readonly string[];
  /**
   * selectedCardIds를 생략했을 때 처음 선택할 카드입니다.
   * @defaultValue []
   */
  defaultSelectedCardIds?: readonly string[];
  /**
   * 선택을 바꾸면 cards에 있는 선택한 카드의 id를 전달합니다.
   * @defaultValue undefined
   */
  onSelectedCardIdsChange?: (cardIds: string[]) => void;
  /**
   * 카드의 제목과 담당자 사이에 표시할 내용입니다. 버튼과 링크도 넣을 수 있습니다.
   * @defaultValue undefined
   */
  renderCard?: (card: Card) => React.ReactNode;
  /**
   * 카드 아래에서 담당자와 같은 줄에 표시할 내용입니다. 마감일이나 진행 수처럼 짧은 정보에
   * 사용합니다.
   * @defaultValue undefined
   */
  renderCardFooter?: (card: Card) => React.ReactNode;
  /**
   * 열마다 보이는 카드만 렌더링합니다. 열이 따로 스크롤하도록 보드의 높이를 정하며, 앱이
   * className이나 style로 높이를 바꿀 수 있습니다.
   * @defaultValue false
   */
  virtualized?: boolean;
  /**
   * 카드의 이동, 추가와 담당자 변경, 열 추가와 편집을 막습니다. 입력 중이던 제목은 저장하지 않고 닫습니다.
   * 카드 열기와 선택, 열 접기와 바로가기는 계속 사용할 수 있습니다. renderCard에 넣은 버튼과 카드 상세
   * 화면의 수정은 앱에서 막습니다.
   * @defaultValue false
   */
  readOnly?: boolean;
  /**
   * 카드와 열로 포커스를 옮기는 함수를 받습니다. 상세 화면을 닫거나 카드를 지운 뒤에
   * 사용합니다.
   * @defaultValue undefined
   */
  actionsRef?: React.Ref<KanbanBoardActions>;
  /**
   * 내부 요소에 클래스를 추가합니다. column, card 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: KanbanBoardClassNames;
}

const boardClasses = cva("idsKanbanBoard-root");
const columnClasses = cva("idsKanbanBoard-column");
const noCards: readonly never[] = [];
/** How long a card stays marked after it moved. */
const landedTime = 1600;
/** At least four columns fit a page, and one with the edge of the next fits a phone. */
const columnWidth = "max(11.75rem, min((48rem - 100%) * 999, 17rem, 88%))";

/** Focus that keeps the ring hidden after a drag. The DOM types do not list focusVisible yet. */
const quietly: FocusOptions & { focusVisible: boolean } = {
  preventScroll: true,
  focusVisible: false,
};

interface Focused {
  cardId?: string;
  columnId: string;
  columnIndex: number;
  part?: string;
}

export const KanbanBoard = React.forwardRef<HTMLDivElement, KanbanBoardProps>(
  function KanbanBoard(
    {
      label,
      columns,
      onColumnsChange,
      collapsible = false,
      collapsedColumnIds,
      defaultCollapsedColumnIds = noCards,
      onCollapsedColumnIdsChange,
      columnNavigation = true,
      cards: cardsProp,
      defaultCards = noCards,
      onCardsChange,
      onCardAdd,
      onCardOpen,
      assignees,
      validateMove,
      filterCard,
      compareCards,
      swimlanes,
      selectable = false,
      selectedCardIds,
      defaultSelectedCardIds = noCards,
      onSelectedCardIdsChange,
      renderCard,
      renderCardFooter,
      virtualized = false,
      readOnly = false,
      actionsRef,
      className,
      classNames,
      ...props
    },
    ref
  ) {
    const text = useGroupMessages("kanbanBoard", koMessages, enMessages);
    const id = React.useId();
    const board = React.useRef<HTMLDivElement>(null);
    const preview = React.useRef<HTMLDivElement>(null);
    const [cards, setCards] = useValue(cardsProp, defaultCards);
    const [collapsedIds, setCollapsedIds] = useValue(
      collapsedColumnIds,
      defaultCollapsedColumnIds,
      onCollapsedColumnIdsChange as (ids: readonly string[]) => void
    );
    const [selectedIds, setSelectedIds] = useValue(
      selectedCardIds,
      defaultSelectedCardIds,
      onSelectedCardIdsChange as (ids: readonly string[]) => void
    );
    const addColumnFocus = React.useRef(false);
    const [message, setMessage] = React.useState("");
    /** The open title field: a column being renamed, a new column, or a new card in a cell. */
    const [editing, setEditing] = React.useState<string>();
    const view = React.useMemo(
      () =>
        kanbanView(
          cards,
          columns.map((column) => column.id),
          { filter: filterCard, compare: compareCards, swimlanes, otherLane: text.otherLane }
        ),
      [cards, columns, filterCard, compareCards, swimlanes, text]
    );
    const options = React.useMemo(
      () =>
        assignees?.map(({ id: value, name, avatar, disabled }) => ({
          value,
          label: name,
          disabled,
          icon: (
            <Avatar
              className="idsKanbanBoard-avatar"
              data-initial={avatar ? undefined : [...name.trim()][0]}
            >
              {avatar}
            </Avatar>
          ),
        })),
      [assignees]
    );
    const selected = React.useMemo(() => new Set(selectedIds), [selectedIds]);
    const collapsed = React.useMemo(
      () => new Set(collapsible ? collapsedIds : noCards),
      [collapsible, collapsedIds]
    );
    const editable = !!onColumnsChange && !readOnly;
    const laned = !!swimlanes?.lanes.length;

    const describe = (card: KanbanBoardCard, to: Place): KanbanBoardMove => ({
      type: "move",
      card,
      fromColumnId: card.columnId,
      fromIndex: view.all(card.columnId).indexOf(card),
      toColumnId: to.columnId,
      toIndex: columnIndex(view, card, to),
      ...(laned && { fromLaneId: view.laneOf(card), toLaneId: to.laneId }),
    });
    const full = (columnId: string) => {
      const limit = columns.find((column) => column.id === columnId)?.limit;
      return limit !== undefined && view.all(columnId).length >= limit
        ? text.limitReached(limit)
        : undefined;
    };
    const blocked = (card: KanbanBoardCard, to: Place) => {
      if (to.laneId !== view.laneOf(card) && !(to.laneId && swimlanes?.setLaneId))
        return text.laneFixed;
      return (
        (card.columnId !== to.columnId && full(to.columnId)) ||
        validateMove?.(describe(card, to)) ||
        undefined
      );
    };
    const change = (next: KanbanBoardCard[], detail: KanbanBoardChange) => {
      setCards(next);
      onCardsChange?.(next, detail);
    };

    // The app may refuse, reorder or store the move later, so its result is read from the cards.
    const [result, setResult] = React.useState<{
      card: KanbanBoardCard;
      from: Place;
      to: Place;
      /** Card that the move passes inside its own cell. */
      passed?: string;
      quiet: boolean;
      late: boolean;
    }>();
    const [landed, setLanded] = React.useState<string>();
    /** A card outside the rendered part of a long column that has to be in the document. */
    const [pin, setPin] = React.useState<string>();
    const commit = (card: KanbanBoardCard, to: Place, quiet: boolean) => {
      const from = mover.locate(card.id)!.place;
      const detail = describe(card, to);
      let list = cards;
      if (to.laneId !== from.laneId) {
        const laneCard = { ...swimlanes!.setLaneId!(card, to.laneId), columnId: card.columnId };
        detail.laneCard = laneCard;
        list = cards.map((other) => (other === card ? laneCard : other));
      }
      const inside = to.columnId === from.columnId && to.laneId === from.laneId;
      const rest = inside ? mover.others(to.columnId, to.laneId, card.id) : noCards;
      const passed = rest[to.index > from.index ? to.index - 1 : to.index]?.id;
      setResult({ card, from, to, passed, quiet, late: false });
      setPin(card.id);
      change(
        moveKanbanBoardCard(list, {
          cardId: card.id,
          toColumnId: to.columnId,
          toIndex: detail.toIndex,
        }),
        detail
      );
    };
    const mover = useKanbanMove({
      board,
      preview,
      columns,
      view,
      virtualized,
      crossLanes: !!swimlanes?.setLaneId,
      text,
      canMove: (card) => !readOnly && !card.disabled && !card.busy,
      blocked,
      commit: (card, to, keyboard) => commit(card, to, !keyboard),
      announce: setMessage,
    });

    // A card or column that changes its place is a new element, so the focus inside it is given
    // back by name. This also covers a move that the app takes back later.
    const focused = React.useRef<Focused | null>(null);
    /** A card that focusCard asked for before a long column had rendered it. */
    const wanted = React.useRef<Focused | null>(null);
    const partOf = (element: Element | undefined, part: string) =>
      element?.querySelector<HTMLElement>(`[data-kanban-part="${part}"]`);
    /** False while a card is on its way into the document. */
    const giveFocus = (options?: FocusOptions, last = focused.current): boolean => {
      if (!last) return true;
      const elements = columnElements(board.current);
      const element = last.cardId === undefined ? undefined : cardElement(board.current, last.cardId);
      const place =
        last.cardId === undefined || element ? undefined : mover.locate(last.cardId)?.place;
      if (place && virtualized && !collapsed.has(place.columnId)) {
        setPin(last.cardId);
        return false;
      }
      // A card that went into a collapsed column is behind the button of that column.
      const at = columns.findIndex(({ id: own }) => own === (place?.columnId ?? last.columnId));
      const column =
        elements[at < 0 ? Math.min(last.columnIndex, columns.length - 1) : at];
      const target = element
        ? (last.part && partOf(element, last.part)) ||
          partOf(element, "handle") ||
          element.querySelector<HTMLElement>("[data-kanban-part]")
        : (last.part && last.cardId === undefined && at >= 0 && partOf(column, last.part)) ||
          (last.cardId === undefined &&
            (partOf(column, "columnMenu") || partOf(column, "collapse"))) ||
          partOf(column, "expand") ||
          column ||
          partOf(board.current ?? undefined, "addColumn");
      target?.focus(options);
      return true;
    };
    const reveal = (element: Element | undefined, inline: ScrollLogicalPosition = "nearest") =>
      element?.scrollIntoView?.({ block: "nearest", inline });
    const following = React.useRef<() => void>(undefined);
    const follow = (cardId: string) => {
      following.current?.();
      following.current = followIntoView(
        () => cardElement(board.current, cardId),
        virtualized ? measureFrames : 0
      );
    };
    React.useEffect(() => () => following.current?.(), []);
    useClientLayoutEffect(() => {
      const goal = wanted.current;
      if (goal) {
        if (!giveFocus(undefined, goal)) return;
        wanted.current = null;
        follow(goal.cardId!);
        return;
      }
      const owner = board.current?.ownerDocument;
      const active = owner?.activeElement;
      if (!focused.current || (active && active !== owner?.body)) return;
      const { cardId } = focused.current;
      if (!giveFocus() || cardId === undefined) return;
      // The focus brings only its button into view. The user looks for the whole card.
      follow(cardId);
    });
    useClientLayoutEffect(() => {
      if (!result) return;
      const { card, from, to } = result;
      const place = mover.locate(card.id)?.place;
      const column = columns.find((item) => item.id === place?.columnId);
      if (!place || !column) {
        // Hidden by a filter or gone. It may show up long after the move.
        result.late = true;
        return;
      }
      const cell = view.cell(column.id, place.laneId);
      const at = (goal: Place) => place.columnId === goal.columnId && place.laneId === goal.laneId;
      const passed = cell.findIndex((other) => other.id === result.passed);
      // Later on, other cards may change the position too, so only the requested move counts.
      const moved = !result.late
        ? !at(from) || place.index !== from.index
        : at(to) &&
          (!at(from) ||
            (passed >= 0 && (to.index > from.index ? passed < place.index : passed > place.index)));
      const late = result.late;
      if (moved) {
        setResult(undefined);
        setMessage(text.moved(card.title, column.title, place.index + 1, cell.length));
        setLanded(card.id);
      } else if (!late) {
        // The app may still be saving, so this does not claim that the card stays.
        result.late = true;
        setMessage(text.moveRequested(card.title));
      }
      // The user may have gone on since then.
      if (!result.quiet || late) return;
      // The pointer placed the card in view. Cancel any measurements still
      // following focus so scrolling immediately after a drop is respected.
      following.current?.();
      focused.current = {
        cardId: card.id,
        columnId: column.id,
        columnIndex: columns.indexOf(column),
        part: "handle",
      };
      giveFocus(quietly);
    }, [result, cards]);
    React.useEffect(() => {
      if (landed === undefined) return;
      const timer = setTimeout(() => setLanded(undefined), landedTime);
      return () => clearTimeout(timer);
    }, [landed, result]);
    // A title that was being typed must not come back when the board can be changed again.
    useClientLayoutEffect(() => {
      if (readOnly) setEditing(undefined);
    }, [readOnly]);

    // A new card is announced once the app has put it in the board.
    const added = React.useRef<{ title: string; columnId: string; known: Set<string> } | null>(null);
    useClientLayoutEffect(() => {
      const draft = added.current;
      const card =
        draft &&
        view
          .all(draft.columnId)
          .find((item) => !draft.known.has(item.id) && item.title === draft.title);
      const column = columns.find((item) => item.id === draft?.columnId);
      if (!card || !column) return;
      added.current = null;
      setMessage(text.cardAdded(card.title, column.title));
      setLanded(card.id);
      const element = cardElement(board.current, card.id);
      // The field stays below the new card, so only the list moves.
      const list = element?.closest("[data-kanban-lane]");
      if (list) list.scrollTop = list.scrollHeight;
    }, [cards]);

    React.useImperativeHandle(actionsRef, () => ({
      focusCard: (cardId) => {
        const place = mover.locate(cardId)?.place;
        if (!place || collapsed.has(place.columnId)) return false;
        const goal = {
          cardId,
          columnId: place.columnId,
          columnIndex: columns.findIndex((column) => column.id === place.columnId),
          part: onCardOpen ? "title" : "handle",
        };
        // The focus stays where it is until a long column has rendered the card.
        if (giveFocus(undefined, goal)) follow(cardId);
        else wanted.current = goal;
        return true;
      },
      focusColumn: (columnId) => {
        const element = columnElements(board.current)[
          columns.findIndex((column) => column.id === columnId)
        ];
        element?.focus({ preventScroll: true });
        reveal(element, "start");
        return !!element;
      },
    }));

    const canAdd = (column: KanbanBoardColumn) => !!onCardAdd && !readOnly && !column.hideCardAdd;
    const focusColumnPart = (columnId: string, part: string) => {
      focused.current = {
        columnId,
        columnIndex: columns.findIndex((column) => column.id === columnId),
        part,
      };
    };
    const changeColumns = (
      next: KanbanBoardColumn[],
      detail: KanbanBoardColumnChange<KanbanBoardColumn>
    ) => {
      if (editable) onColumnsChange(next, detail);
    };
    const duplicate = (title: string, except?: string) =>
      columns.some((column) => column.id !== except && column.title.trim() === title)
        ? text.columnDuplicate
        : undefined;
    const command = (column: KanbanBoardColumn, index: number, name: ColumnCommand) => {
      if (name === "rename") setEditing(`rename:${column.id}`);
      else if (name === "collapse") {
        const present = collapsedIds.filter((item) => columns.some(({ id: own }) => own === item));
        const next = present.filter((item) => item !== column.id);
        focusColumnPart(column.id, next.length === present.length ? "expand" : "columnMenu");
        setCollapsedIds(next.length === present.length ? [...present, column.id] : next);
      } else if (name === "remove")
        changeColumns(
          columns.filter((item) => item !== column),
          { type: "remove", column, index }
        );
      else {
        const toIndex = index + (name === "before" ? -1 : 1);
        const next = columns.filter((item) => item !== column);
        next.splice(toIndex, 0, column);
        changeColumns(next, { type: "move", column, fromIndex: index, toIndex });
      }
    };

    const latest = React.useRef<CardActions>(null!);
    latest.current = {
      press: mover.press,
      click: mover.click,
      toggle: mover.toggle,
      leave: mover.leave,
      key: mover.key,
      open: (card) => onCardOpen?.(card),
      select: (card, checked) => {
        const present = cards.filter(({ id: own }) => selected.has(own) && own !== card.id);
        setSelectedIds([...present.map(({ id: own }) => own), ...(checked ? [card.id] : [])]);
      },
      targets: (card) => {
        const place = mover.locate(card.id)?.place;
        if (!place) return [];
        const last = mover.others(place.columnId, place.laneId, card.id).length;
        const inside = (key: string, name: string, index: number): MenuTarget => {
          const still = index < 0 || index > last || index === place.index;
          const reason =
            view.sorted || still ? undefined : blocked(card, { ...place, index });
          return { key, label: name, reason, disabled: view.sorted || still || !!reason };
        };
        const elsewhere = (key: string, name: string, to: Place): MenuTarget => {
          const reason = blocked(card, to);
          return { key, label: name, reason, disabled: !!reason };
        };
        const end = (columnId: string, laneId: string): Place => ({
          columnId,
          laneId,
          index: mover.others(columnId, laneId, card.id).length,
        });
        return [
          // A sorted column decides the order itself.
          view.sorted
            ? []
            : [
                inside("top", text.moveToTop, 0),
                inside("up", text.moveUp, place.index - 1),
                inside("down", text.moveDown, place.index + 1),
                inside("bottom", text.moveToBottom, last),
              ],
          columns
            .filter((column) => column.id !== place.columnId)
            .map((column) =>
              elsewhere(
                `column:${column.id}`,
                text.moveToColumn(column.title),
                end(column.id, place.laneId)
              )
            ),
          swimlanes?.setLaneId
            ? view.lanes
                .filter((lane) => lane.id && lane.id !== place.laneId)
                .map((lane) =>
                  elsewhere(
                    `lane:${lane.id}`,
                    text.moveToLane(lane.title),
                    end(place.columnId, lane.id)
                  )
                )
            : [],
        ];
      },
      choose: (card, key) => {
        const place = mover.locate(card.id)?.place;
        if (readOnly || !place) return;
        const columnId = key.startsWith("column:") ? key.slice(7) : place.columnId;
        const laneId = key.startsWith("lane:") ? key.slice(5) : place.laneId;
        const index = {
          top: 0,
          up: place.index - 1,
          down: place.index + 1,
        }[key];
        commit(
          card,
          { columnId, laneId, index: index ?? mover.others(columnId, laneId, card.id).length },
          false
        );
      },
      assign: (card, assigneeId) => {
        if (readOnly) return;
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
        click: (event) => latest.current.click(event),
        toggle: (card) => latest.current.toggle(card),
        leave: (card) => latest.current.leave(card),
        key: (event, card) => latest.current.key(event, card),
        targets: (card) => latest.current.targets(card),
        choose: (card, key) => latest.current.choose(card, key),
        assign: (card, assigneeId) => latest.current.assign(card, assigneeId),
        open: (card) => latest.current.open(card),
        select: (card, checked) => latest.current.select(card, checked),
      }),
      []
    );

    const { move, reason } = mover;
    const moving = move ? mover.locate(move.cardId)?.card : undefined;
    const marked = move?.to && moving && !reason && !(
      move.to.columnId === move.from.columnId &&
      move.to.laneId === move.from.laneId &&
      move.to.index === move.from.index
    );
    const marker = (
      <li
        key="marker"
        className="idsKanbanBoard-marker"
        style={{ height: move?.height || undefined }}
        aria-hidden="true"
        data-kanban-marker=""
      >
        {moving?.title}
      </li>
    );
    const renderItem = (card: KanbanBoardCard, virtual?: VirtualCardProps) => (
      <KanbanCard
        card={card}
        moving={card.id === move?.cardId ? (move.keyboard ? "hold" : "drag") : undefined}
        landed={card.id === landed}
        readOnly={readOnly}
        opens={!!onCardOpen}
        selected={selectable ? selected.has(card.id) : undefined}
        assignees={options}
        content={renderCard}
        footer={renderCardFooter}
        className={classNames?.card}
        helpId={`${id}-help`}
        text={text}
        actions={actions}
        {...virtual}
      />
    );
    const addButton = (column: KanbanBoardColumn, index: number, laneId: string) => {
      const key = `card:${column.id}:${laneId}`;
      const part = `add:${laneId}`;
      const refusal = full(column.id);
      if (editing === key)
        return (
          <KanbanComposer
            label={text.cardTitle}
            submitLabel={text.add}
            cancelLabel={text.cancel}
            check={() => refusal}
            onSubmit={(title) => {
              added.current = {
                title,
                columnId: column.id,
                known: new Set(view.all(column.id).map((card) => card.id)),
              };
              onCardAdd?.({ title, columnId: column.id, ...(laneId && { laneId }) });
              return true;
            }}
            onClose={(back) => {
              if (back) focusColumnPart(column.id, part);
              setEditing(undefined);
            }}
          />
        );
      return (
        <button
          type="button"
          className="idsKanbanBoard-add"
          data-kanban-part={part}
          aria-label={text.addCardTo(column.title)}
          aria-describedby={refusal ? `${id}-${index}-status` : undefined}
          aria-disabled={!!refusal || undefined}
          onClick={() => {
            if (!refusal) setEditing(key);
          }}
        >
          <PlusIcon />
          {text.addCard}
        </button>
      );
    };
    const passive = readOnly && !assignees && !onCardOpen && !selectable && !collapsible;
    const scrollable = passive || (!cards.length && !onCardAdd && !editable && !collapsible);
    const width = (column: KanbanBoardColumn) =>
      collapsed.has(column.id) ? "2.75rem" : `minmax(${columnWidth}, 1fr)`;
    return (
      <div
        {...props}
        ref={ref}
        role="group"
        aria-label={label}
        className={boardClasses({ className })}
        data-moving={move ? true : undefined}
        data-virtualized={virtualized || undefined}
      >
        {columnNavigation && (
          <KanbanNav
            board={board}
            label={text.columnNavigation}
            layout={`${editable} ${columns
              .map((column) => `${column.id}${collapsed.has(column.id)}`)
              .join(" ")}`}
            columns={columns.map(({ id: columnId, title, color, limit }) => {
              const count = view.all(columnId).length;
              return {
                id: columnId,
                title,
                color,
                count: limit === undefined ? String(count) : `${count}/${limit}`,
              };
            })}
            onSelect={(columnId) => {
              const element = columnElements(board.current)[
                columns.findIndex((column) => column.id === columnId)
              ];
              element?.focus(quietly);
              reveal(element, "start");
            }}
          />
        )}
        <div
          ref={board}
          className="idsKanbanBoard-columns"
          data-lanes={laned || undefined}
          style={
            laned
              ? {
                  gridTemplateColumns: columns.map(width).join(" "),
                  // A list that renders only a part of its cards needs a height to scroll in.
                  gridTemplateRows: `auto repeat(${view.lanes.length}, auto ${
                    virtualized ? "minmax(12rem, 1fr)" : "auto"
                  })`,
                }
              : undefined
          }
          // Without a control inside, the keyboard needs a stop to scroll the columns.
          tabIndex={scrollable ? 0 : undefined}
          role={scrollable ? "group" : undefined}
          aria-label={scrollable ? label : undefined}
          onFocus={(event) => {
            const target = event.target as Element;
            const element = target.closest<HTMLElement>("[data-kanban-card]");
            const part = target.closest<HTMLElement>("[data-kanban-part]")?.dataset.kanbanPart;
            const card = cards.find((item) => item.id === element?.dataset.kanbanCard);
            const columnId = target.closest<HTMLElement>("[data-kanban-column]")?.dataset
              .kanbanColumn;
            focused.current = card
              ? {
                  cardId: card.id,
                  columnId: card.columnId,
                  columnIndex: columns.findIndex((column) => column.id === card.columnId),
                  part: part ?? "handle",
                }
              : columnId !== undefined && part
              ? {
                  columnId,
                  columnIndex: columns.findIndex((column) => column.id === columnId),
                  part,
                }
              : null;
            if (card && virtualized) setPin(card.id);
          }}
          onBlur={(event) => {
            // Leaving the window keeps the active element, and the focus returns to it.
            if (event.target.ownerDocument.activeElement !== event.target)
              focused.current = null;
          }}
        >
          {columns.map((column, index) => {
            const all = view.all(column.id).length;
            const shown = view.shown(column.id);
            const over = move?.to?.columnId === column.id;
            const closed = collapsed.has(column.id);
            const name = `${id}-${index}`;
            const state = limitState(all, column.limit);
            return (
              <div
                key={column.id}
                role="group"
                aria-labelledby={`${name}-title ${name}-count`}
                aria-describedby={
                  !closed && state && state !== "open" ? `${name}-status` : undefined
                }
                className={columnClasses({ className: classNames?.column })}
                data-kanban-column={column.id}
                data-collapsed={closed || undefined}
                data-limit={state === "open" ? undefined : state}
                data-over={over || undefined}
                data-blocked={(over && !!reason) || undefined}
                // Without a place of its own a column moves aside for the headings of the lanes.
                style={laned ? { gridColumn: index + 1 } : undefined}
                tabIndex={-1}
              >
                <div className="idsKanbanBoard-columnTop">
                  <KanbanColumnHeader
                    id={name}
                    column={column}
                    count={all}
                    shown={shown === all ? undefined : shown}
                    text={text}
                    collapsed={closed}
                    collapsible={collapsible}
                    editable={editable}
                    first={index === 0}
                    last={index === columns.length - 1}
                    renaming={editable && !closed && editing === `rename:${column.id}`}
                    checkTitle={(title) => duplicate(title, column.id)}
                    onCommand={(next) => command(column, index, next)}
                    onRename={(title, back) => {
                      if (back) focusColumnPart(column.id, "columnMenu");
                      setEditing(undefined);
                      if (title === null || title === column.title) return;
                      changeColumns(
                        columns.map((item) => (item === column ? { ...item, title } : item)),
                        { type: "rename", column, title }
                      );
                    }}
                  />
                  {!closed && column.headerSummary}
                  {over && !closed && reason && (
                    <p className="idsKanbanBoard-reason">{reason}</p>
                  )}
                  {over && !closed && !reason && view.sorted && (
                    <p className="idsKanbanBoard-hint">
                      {marked ? text.sortedPlace : text.sorted}
                    </p>
                  )}
                  {!shown && !closed && !(marked && over) && (
                    <p className="idsKanbanBoard-empty">
                      {all ? text.emptyFiltered : text.empty}
                    </p>
                  )}
                </div>
                {!closed &&
                  view.lanes.map((lane, at) => {
                    const list = {
                      laneId: lane.id,
                      labelledBy: laned ? `${id}-lane-${at} ${name}-title` : `${name}-title`,
                      cards: view.cell(column.id, lane.id),
                      heldId: move?.cardId,
                      markAt:
                        marked && over && move!.to!.laneId === lane.id ? move!.to!.index : -1,
                      marker,
                      children: renderItem,
                    };
                    return (
                      <div
                        key={lane.id}
                        className="idsKanbanBoard-cell"
                        style={laned ? { gridRow: 2 * at + 3 } : undefined}
                      >
                        {virtualized ? (
                          <KanbanVirtualList {...list} keep={[pin, move?.cardId]} />
                        ) : (
                          <KanbanList {...list} />
                        )}
                        {canAdd(column) && addButton(column, index, lane.id)}
                      </div>
                    );
                  })}
              </div>
            );
          })}
          {laned &&
            view.lanes.map((lane, at) => {
              const count = columns.reduce(
                (sum, column) => sum + view.cell(column.id, lane.id).length,
                0
              );
              return (
                // The lists carry the name of their lane, so this row is only for the eye.
                <div
                  key={`lane:${lane.id}`}
                  className="idsKanbanBoard-lane"
                  style={{ gridRow: 2 * at + 2 }}
                  aria-hidden="true"
                >
                  <span className="idsKanbanBoard-laneTitle">
                    <span id={`${id}-lane-${at}`}>{lane.title}</span>
                    <span className="idsKanbanBoard-count">{text.count(count)}</span>
                  </span>
                </div>
              );
            })}
          {editable && (
            <div
              className="idsKanbanBoard-newColumn"
              style={laned ? { gridColumn: columns.length + 1 } : undefined}
            >
              {editing === "column" ? (
                <KanbanComposer
                  label={text.columnTitle}
                  submitLabel={text.add}
                  cancelLabel={text.cancel}
                  check={(title) => duplicate(title)}
                  onSubmit={(title) => {
                    let next = columns.length + 1;
                    while (columns.some((column) => column.id === `column-${next}`)) next += 1;
                    const column = { id: `column-${next}`, title };
                    focused.current = {
                      columnId: column.id,
                      columnIndex: columns.length,
                      part: "columnMenu",
                    };
                    setEditing(undefined);
                    changeColumns([...columns, column], {
                      type: "add",
                      column,
                      index: columns.length,
                    });
                    return false;
                  }}
                  onClose={(back) => {
                    if (back) addColumnFocus.current = true;
                    setEditing(undefined);
                  }}
                />
              ) : (
                <button
                  ref={(element) => {
                    if (!element || !addColumnFocus.current) return;
                    addColumnFocus.current = false;
                    element.focus();
                  }}
                  type="button"
                  className="idsKanbanBoard-add"
                  data-kanban-part="addColumn"
                  onClick={() => setEditing("column")}
                >
                  <PlusIcon />
                  {text.addColumn}
                </button>
              )}
            </div>
          )}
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
) as <
  Card extends KanbanBoardCard = KanbanBoardCard,
  Column extends KanbanBoardColumn = KanbanBoardColumn
>(
  props: KanbanBoardProps<Card, Column> & React.RefAttributes<HTMLDivElement>
) => React.ReactElement | null;
