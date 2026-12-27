import * as React from "react";
import {
  ChevronsLeftIcon,
  ChevronsRightIcon,
  EditIcon,
  MoreHorizontalIcon,
  TrashIcon,
} from "../../icons";
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
} from "../dropdown-menu/DropdownMenu";
import type { KanbanBoardMessages } from "../locale/kanban-board-messages";
import { KanbanComposer } from "./KanbanComposer";
import type { KanbanBoardColumn } from "./KanbanBoard";

export type ColumnCommand = "rename" | "before" | "after" | "collapse" | "remove";

/** How close a column is to its limit. */
export function limitState(count: number, limit: number | undefined) {
  if (limit === undefined) return undefined;
  if (count > limit) return "exceeded";
  if (count === limit) return "full";
  return count > 0 && limit - count <= Math.max(1, Math.floor(limit / 5)) ? "near" : "open";
}

export function KanbanColumnHeader({
  id,
  column,
  count,
  shown,
  text,
  collapsed,
  collapsible,
  editable,
  first,
  last,
  renaming,
  checkTitle,
  onCommand,
  onRename,
}: {
  /** Prefix of the ids that name the column. */
  id: string;
  column: KanbanBoardColumn;
  /** Every card of the column, the hidden ones included. */
  count: number;
  /** The cards on screen, or undefined while no filter hides any. */
  shown?: number;
  text: Required<KanbanBoardMessages>;
  collapsed: boolean;
  collapsible: boolean;
  editable: boolean;
  first: boolean;
  last: boolean;
  renaming: boolean;
  checkTitle: (title: string) => string | undefined;
  onCommand: (command: ColumnCommand) => void;
  /** Null closes the field without a new title. */
  onRename: (title: string | null, back: boolean) => void;
}) {
  const { title, limit, color } = column;
  const state = limitState(count, limit);
  const status =
    state === "near"
      ? text.limitNear(limit! - count)
      : state === "full"
      ? text.limitFull
      : state === "exceeded"
      ? text.limitExceeded(count - limit!)
      : undefined;
  const total = (
    <span
      id={`${id}-count`}
      className="idsKanbanBoard-count"
      data-exceeded={state === "exceeded" || undefined}
    >
      {text.count(count, limit)}
    </span>
  );
  const collapse = (
    <button
      type="button"
      className="idsKanbanBoard-tool"
      data-kanban-part={collapsed ? "expand" : "collapse"}
      aria-label={collapsed ? text.expandColumn(title) : text.collapseColumn(title)}
      aria-expanded={!collapsed}
      onClick={() => onCommand("collapse")}
    >
      {collapsed ? <ChevronsRightIcon /> : <ChevronsLeftIcon />}
    </button>
  );
  if (renaming)
    return (
      <div className="idsKanbanBoard-columnHeader">
        {/* The names of the column stay while its title is edited. */}
        <span id={`${id}-title`} hidden>
          {title}
        </span>
        <span id={`${id}-count`} hidden>
          {text.count(count, limit)}
        </span>
        <KanbanComposer
          label={text.columnTitle}
          submitLabel={text.renameColumn}
          cancelLabel={text.cancel}
          initial={title}
          check={checkTitle}
          onSubmit={(next) => {
            onRename(next, true);
            return false;
          }}
          onClose={(back) => onRename(null, back)}
        />
      </div>
    );
  return (
    <div className="idsKanbanBoard-columnHeader">
      <div className="idsKanbanBoard-columnBar">
        {collapsed && collapse}
        {color && <span className="idsKanbanBoard-dot" data-color={color} aria-hidden="true" />}
        <span id={`${id}-title`} className="idsKanbanBoard-columnTitle">
          {title}
        </span>
        {(collapsed || limit === undefined) && total}
        {!collapsed && editable && (
          <DropdownMenu
            label={text.columnMenu(title)}
            placement="bottom-end"
            onSelect={(command) => onCommand(command as ColumnCommand)}
            trigger={
              <button
                type="button"
                className="idsKanbanBoard-tool"
                data-kanban-part="columnMenu"
                aria-label={text.columnMenu(title)}
              >
                <MoreHorizontalIcon />
              </button>
            }
          >
            <DropdownMenuItem value="rename" icon={<EditIcon />} disabled={column.locked}>
              {text.renameColumn}
            </DropdownMenuItem>
            <DropdownMenuItem value="before" disabled={first}>
              {text.moveColumnBefore}
            </DropdownMenuItem>
            <DropdownMenuItem value="after" disabled={last}>
              {text.moveColumnAfter}
            </DropdownMenuItem>
            {collapsible && (
              <DropdownMenuItem value="collapse">{text.collapseColumn(title)}</DropdownMenuItem>
            )}
            <DropdownMenuDivider />
            <DropdownMenuItem
              value="remove"
              color="danger"
              icon={<TrashIcon />}
              disabled={count > 0 || column.locked}
            >
              <span>
                {text.removeColumn}
                {count > 0 && !column.locked && (
                  <span className="idsKanbanBoard-menuReason">{text.columnNotEmpty}</span>
                )}
              </span>
            </DropdownMenuItem>
          </DropdownMenu>
        )}
        {!collapsed && collapsible && !editable && collapse}
      </div>
      {!collapsed && limit !== undefined && (
        <>
          <div className="idsKanbanBoard-limit">
            {total}
            {status && (
              <span
                id={`${id}-status`}
                className="idsKanbanBoard-limitStatus"
                data-limit={state}
              >
                {status}
              </span>
            )}
          </div>
          <span className="idsKanbanBoard-meter" data-limit={state} aria-hidden="true">
            <span
              className="idsKanbanBoard-meterFill"
              style={{ inlineSize: `${limit > 0 ? Math.min(100, (count / limit) * 100) : 100}%` }}
            />
          </span>
        </>
      )}
      {!collapsed && shown !== undefined && (
        <span className="idsKanbanBoard-count">{text.filtered(shown)}</span>
      )}
    </div>
  );
}
