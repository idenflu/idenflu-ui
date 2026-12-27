import * as React from "react";
import { cva } from "class-variance-authority";
import { DragHandleIcon, MoreVerticalIcon, UserIcon } from "../../icons";
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
} from "../dropdown-menu/DropdownMenu";
import { Select, type SelectOption } from "../select/Select";
import { Checkbox } from "../selection/Checkbox";
import { Spinner } from "../spinner/Spinner";
import type { VirtualCardProps } from "./KanbanList";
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
  click: (event: React.MouseEvent) => void;
  toggle: (card: KanbanBoardCard) => void;
  leave: (card: KanbanBoardCard) => void;
  key: (event: React.KeyboardEvent<HTMLElement>, card: KanbanBoardCard) => void;
  /** Places by group: inside the column, other columns, other lanes. */
  targets: (card: KanbanBoardCard) => MenuTarget[][];
  choose: (card: KanbanBoardCard, key: string) => void;
  assign: (card: KanbanBoardCard, assigneeId: string) => void;
  open: (card: KanbanBoardCard) => void;
  select: (card: KanbanBoardCard, selected: boolean) => void;
}

const cardClasses = cva("idsKanbanBoard-card");
const toolClasses = cva("idsKanbanBoard-tool", {
  variants: { handle: { true: "idsKanbanBoard-handle" } },
});
const shown = (content: React.ReactNode) =>
  content !== undefined && content !== null && typeof content !== "boolean" && content !== "";

interface CardProps extends VirtualCardProps {
  card: KanbanBoardCard;
  /** Dragged, or held with the keyboard. */
  moving?: "drag" | "hold";
  /** Has just arrived at its place. */
  landed: boolean;
  readOnly: boolean;
  opens: boolean;
  /** Undefined without selection. */
  selected?: boolean;
  assignees?: readonly SelectOption[];
  content?: (card: KanbanBoardCard) => React.ReactNode;
  footer?: (card: KanbanBoardCard) => React.ReactNode;
  className?: string;
  helpId: string;
  text: Required<KanbanBoardMessages>;
  actions: CardActions;
}

export const KanbanCard = React.memo(function KanbanCard({
  card,
  moving,
  landed,
  readOnly,
  opens,
  selected,
  assignees,
  content,
  footer,
  className,
  helpId,
  text,
  actions,
  measure,
  index,
  count,
}: CardProps) {
  const [open, setOpen] = React.useState(false);
  const fixed = readOnly || !!card.disabled;
  const busy = !!card.busy;
  const movable = !fixed && !busy;
  const opened = open && movable;
  // A menu that a lock has closed must not open again with the card.
  if (open && !movable) setOpen(false);
  const targets = opened ? actions.targets(card).filter((group) => group.length) : [];
  const item = ({ key, label, disabled, reason }: MenuTarget) => (
    <DropdownMenuItem key={key} value={key} disabled={disabled}>
      <span>
        {label}
        {reason && <span className="idsKanbanBoard-menuReason">{reason}</span>}
      </span>
    </DropdownMenuItem>
  );
  const body = content?.(card);
  const details = footer?.(card);
  const assignee = card.assigneeId ?? "";
  return (
    <li
      ref={measure}
      data-index={index}
      aria-setsize={count}
      aria-posinset={index === undefined ? undefined : index + 1}
      className={cardClasses({ className })}
      data-kanban-card={card.id}
      data-movable={movable || undefined}
      data-moving={moving ? true : undefined}
      data-landed={landed || undefined}
      data-selected={selected || undefined}
      aria-busy={busy || undefined}
      onPointerDown={(event) => {
        if (movable) actions.press(event, card);
      }}
      onClickCapture={actions.click}
      onDragStart={(event) => {
        // An image inside the card would start a drag of its own.
        if (movable && !(event.target as Element).closest("a")) event.preventDefault();
      }}
    >
      <div className="idsKanbanBoard-cardHeader">
        {selected !== undefined && (
          <Checkbox
            className="idsKanbanBoard-check"
            label={text.select(card.title)}
            hideLabel
            size="sm"
            checked={selected}
            disabled={!!card.disabled}
            data-kanban-part="select"
            onChange={(event) => actions.select(card, event.target.checked)}
          />
        )}
        {opens ? (
          <button
            type="button"
            className="idsKanbanBoard-title idsKanbanBoard-titleButton"
            data-kanban-part="title"
            onClick={() => actions.open(card)}
          >
            {card.title}
          </button>
        ) : (
          <span className="idsKanbanBoard-title">{card.title}</span>
        )}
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
              onMouseDown={(event) => {
                // Safari takes the focus off a pressed button, which would cancel the held card
                // before the click drops it.
                if (moving === "hold") event.preventDefault();
              }}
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
              {targets.map((group, at) => (
                <React.Fragment key={group[0].key}>
                  {at > 0 && <DropdownMenuDivider />}
                  {group.map(item)}
                </React.Fragment>
              ))}
            </DropdownMenu>
          </span>
        )}
      </div>
      {shown(body) && <div className="idsKanbanBoard-content">{body}</div>}
      {(assignees || shown(details)) && (
        <div className="idsKanbanBoard-cardFooter">
          {assignees && (
            <Select
              className="idsKanbanBoard-assignee"
              classNames={{ trigger: "idsKanbanBoard-assigneeTrigger" }}
              label={text.assignee(card.title)}
              hideLabel
              size="sm"
              variant="fill"
              prefixIcon={
                assignee ? undefined : (
                  <span className="idsKanbanBoard-avatar" data-empty="true">
                    <UserIcon />
                  </span>
                )
              }
              options={assignees}
              emptyOptionLabel={text.unassigned}
              value={assignee}
              readOnly={!movable}
              onValueChange={(value) => actions.assign(card, value)}
              data-kanban-part="assignee"
            />
          )}
          {shown(details) && <div className="idsKanbanBoard-details">{details}</div>}
        </div>
      )}
    </li>
  );
});
