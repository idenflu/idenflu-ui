import * as React from "react";
import { cva } from "class-variance-authority";
import { DragHandleIcon, MoreVerticalIcon, UserIcon } from "../../icons";
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
} from "../dropdown-menu/DropdownMenu";
import { Select, type SelectOption } from "../select/Select";
import { Spinner } from "../spinner/Spinner";
import type { KanbanBoardCard } from "./kanban-cards";
import type { KanbanBoardMessages } from "../locale/kanban-board-messages";

/** A place a card can move to. A reason explains why it cannot. */
export interface MenuTarget {
  key: string;
  label: string;
  disabled: boolean;
  reason?: string;
}

/** Kept in one object that never changes, so a drag does not render every card. */
export interface CardActions {
  press: (event: React.PointerEvent<HTMLElement>, card: KanbanBoardCard) => void;
  drag: (event: React.PointerEvent<HTMLElement>) => void;
  release: (event: React.PointerEvent<HTMLElement>) => void;
  interrupt: (event: React.PointerEvent<HTMLElement>) => void;
  click: (event: React.MouseEvent) => void;
  toggle: (card: KanbanBoardCard) => void;
  leave: (card: KanbanBoardCard) => void;
  key: (event: React.KeyboardEvent<HTMLElement>, card: KanbanBoardCard) => void;
  targets: (card: KanbanBoardCard) => { within: MenuTarget[]; columns: MenuTarget[] };
  choose: (card: KanbanBoardCard, key: string) => void;
  assign: (card: KanbanBoardCard, assigneeId: string) => void;
}

const cardClasses = cva("idsKanbanBoard-card");
const toolClasses = cva("idsKanbanBoard-tool", {
  variants: { handle: { true: "idsKanbanBoard-handle" } },
});

interface CardProps {
  card: KanbanBoardCard;
  /** Dragged, or held with the keyboard. */
  moving?: "drag" | "hold";
  readOnly: boolean;
  assignees?: readonly SelectOption[];
  content?: (card: KanbanBoardCard) => React.ReactNode;
  className?: string;
  helpId: string;
  text: KanbanBoardMessages;
  actions: CardActions;
}

export const KanbanCard = React.memo(function KanbanCard({
  card,
  moving,
  readOnly,
  assignees,
  content,
  className,
  helpId,
  text,
  actions,
}: CardProps) {
  const [open, setOpen] = React.useState(false);
  const fixed = readOnly || !!card.disabled;
  const busy = !!card.busy;
  const movable = !fixed && !busy;
  const opened = open && movable;
  const targets = opened ? actions.targets(card) : undefined;
  const item = ({ key, label, disabled, reason }: MenuTarget) => (
    <DropdownMenuItem key={key} value={key} disabled={disabled}>
      <span>
        {label}
        {reason && <span className="idsKanbanBoard-menuReason">{reason}</span>}
      </span>
    </DropdownMenuItem>
  );
  const body = content?.(card);
  return (
    <li
      className={cardClasses({ className })}
      data-kanban-card={card.id}
      data-movable={movable || undefined}
      data-moving={moving ? true : undefined}
      aria-busy={busy || undefined}
      onPointerDown={(event) => {
        if (movable) actions.press(event, card);
      }}
      onPointerMove={actions.drag}
      onPointerUp={actions.release}
      onPointerCancel={actions.interrupt}
      onLostPointerCapture={(event) => {
        // A touched icon can lose its implicit capture to the handle.
        if (event.target === event.currentTarget || (event.target as Element).matches('[data-kanban-part="handle"]'))
          actions.interrupt(event);
      }}
      onClickCapture={actions.click}
      onDragStart={(event) => {
        // An image inside the card would start a drag of its own.
        if (movable && !(event.target as Element).closest("a")) event.preventDefault();
      }}
    >
      <div className="idsKanbanBoard-cardHeader">
        <span className="idsKanbanBoard-title">{card.title}</span>
        {!fixed && (
          <span className="idsKanbanBoard-tools">
            <button
              type="button"
              className={toolClasses({ handle: true })}
              data-kanban-part="handle"
              aria-label={
                busy ? `${text.move(card.title)}, ${text.saving}` : text.move(card.title)
              }
              aria-describedby={busy ? undefined : helpId}
              aria-disabled={busy || undefined}
              aria-pressed={moving === "hold"}
              onClick={(event) => {
                if (!movable) return;
                event.currentTarget.focus();
                actions.toggle(card);
              }}
              onBlur={() => actions.leave(card)}
              onKeyDown={(event) => actions.key(event, card)}
            >
              {busy ? <Spinner size="sm" aria-hidden="true" /> : <DragHandleIcon />}
            </button>
            <DropdownMenu
              label={text.menu(card.title)}
              placement="bottom-end"
              open={opened}
              onOpenChange={setOpen}
              onSelect={(key) => actions.choose(card, key)}
              trigger={
                <button
                  type="button"
                  className={toolClasses()}
                  data-kanban-part="menu"
                  aria-label={text.menu(card.title)}
                  aria-disabled={busy || undefined}
                >
                  <MoreVerticalIcon />
                </button>
              }
            >
              {targets?.within.map(item)}
              {targets && targets.columns.length > 0 && <DropdownMenuDivider />}
              {targets?.columns.map(item)}
            </DropdownMenu>
          </span>
        )}
      </div>
      {body !== undefined && body !== null && typeof body !== "boolean" && (
        <div className="idsKanbanBoard-content">{body}</div>
      )}
      {assignees && (
        <Select
          label={text.assignee(card.title)}
          hideLabel
          size="sm"
          variant="fill"
          prefixIcon={<UserIcon />}
          options={assignees}
          emptyOptionLabel={text.unassigned}
          value={card.assigneeId ?? ""}
          readOnly={!movable}
          onValueChange={(value) => actions.assign(card, value)}
          data-kanban-part="assignee"
        />
      )}
    </li>
  );
});
