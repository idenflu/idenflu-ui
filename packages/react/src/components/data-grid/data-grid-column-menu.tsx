import * as React from 'react';
import { ArrowRightLeftIcon, FilterClearIcon, FilterIcon, MoreVerticalIcon, PinColumnStartIcon, PinColumnEndIcon, PinOffIcon, RestartIcon, SortAscendingIcon, SortDescendingIcon, SortIcon, VisibilityOffIcon, ColumnWidenIcon, ColumnNarrowIcon } from '../../icons';
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from '../dropdown-menu/DropdownMenu';
import { IconButton } from '../icon-button/IconButton';
import type { DataGridMessages } from '../locale/messages';
import type { DataGridColumn, DataGridColumnMenuItem, DataGridSort } from './data-grid-types';

const allItems: readonly DataGridColumnMenuItem[] = ['sort', 'filter', 'pin', 'hide', 'width'];
/** Wider and narrower steps of the menu. The separator offers finer ones. */
const widthStep = 40;

export type DataGridPins = Readonly<Record<string, 'start' | 'end'>>;
export const dataGridPins = (columns: readonly {id: string; pinned?: 'start' | 'end'}[]): Record<string, 'start' | 'end'> =>
  Object.fromEntries(columns.flatMap(({id, pinned}) => pinned ? [[id, pinned]] : []));

/** The items of one menu that the column can use, in one fixed order. */
export function resolveDataGridMenuItems<T>(column: DataGridColumn<T>, grid: boolean | readonly DataGridColumnMenuItem[], hideable: boolean): DataGridColumnMenuItem[] {
  const requested = column.columnMenu ?? grid;
  if (!requested) return [];
  const available: Record<DataGridColumnMenuItem, boolean> = {
    sort:column.sortable !== false, filter:!!column.filter, pin:true, hide:hideable, width:column.resizable !== false,
  };
  return allItems.filter(item => available[item] && (requested === true || requested.includes(item)));
}

/** The criteria after a choice in the menu. A column that already sorts keeps its priority. */
export function sortDataGridColumn(sorting: readonly DataGridSort[], columnId: string, direction: 'asc' | 'desc' | null): DataGridSort[] {
  if (!direction) return sorting.filter(item => item.columnId !== columnId);
  if (!sorting.some(item => item.columnId === columnId)) return [{columnId, direction}];
  return sorting.map(item => item.columnId === columnId ? {columnId, direction} : item);
}

interface MenuProps {
  /** Name of the column with the titles of its groups. */
  name: string;
  items: readonly DataGridColumnMenuItem[];
  text: Required<DataGridMessages>;
  sorting: readonly DataGridSort[];
  columnId: string;
  pinned?: 'start' | 'end';
  filtered: boolean;
  /** The last visible column stays. */
  last: boolean;
  width: {width: number; canGrow: boolean; canShrink: boolean; resized: boolean};
  /** Criteria wait for the rows. */
  disabled: boolean;
  onSort: (direction: 'asc' | 'desc' | null) => void;
  onFilter: (action: 'focus' | 'clear') => void;
  onPin: (edge: 'start' | 'end' | null) => void;
  onHide: () => void;
  onWidth: (action: number | 'focus' | 'reset') => void;
}

/** The settings of one column in its header, with its name and state above them. */
export function DataGridColumnMenu({name, items, text, sorting, columnId, pinned, filtered, last, width, disabled, onSort, onFilter, onPin, onHide, onWidth}: MenuProps) {
  const headingId = React.useId();
  // A closed menu writes no items, since a wide table has one for every column.
  const [open, setOpen] = React.useState(false);
  const priority = sorting.findIndex(item => item.columnId === columnId), direction = sorting[priority]?.direction;
  const state = [
    items.includes('sort') && (direction ? text.sortState(priority + 1, direction === 'asc') : text.unsorted),
    filtered && text.columnFiltered, pinned && text.columnPinned(pinned), text.columnWidthState(width.width),
  ].filter(Boolean).join(' · ');
  const actions: Record<string, {label: string; icon: React.ReactNode; disabled?: boolean; run: () => void}> = {
    asc:{label:text.sortAscending, icon:<SortAscendingIcon />, disabled:disabled || direction === 'asc', run:() => onSort('asc')},
    desc:{label:text.sortDescending, icon:<SortDescendingIcon />, disabled:disabled || direction === 'desc', run:() => onSort('desc')},
    unsort:{label:text.clearSort, icon:<SortIcon />, disabled:disabled || !direction, run:() => onSort(null)},
    filter:{label:text.goToFilter, icon:<FilterIcon />, run:() => onFilter('focus')},
    clear:{label:text.clearFilter, icon:<FilterClearIcon />, disabled:disabled || !filtered, run:() => onFilter('clear')},
    start:{label:text.pinColumn('start'), icon:<PinColumnStartIcon className="idsDataGrid-pinIcon" />, disabled:pinned === 'start', run:() => onPin('start')},
    end:{label:text.pinColumn('end'), icon:<PinColumnEndIcon className="idsDataGrid-pinIcon" />, disabled:pinned === 'end', run:() => onPin('end')},
    unpin:{label:text.unpinColumn, icon:<PinOffIcon />, disabled:!pinned, run:() => onPin(null)},
    hide:{label:text.hideColumn, icon:<VisibilityOffIcon />, disabled:last, run:onHide},
    resize:{label:text.resizeColumn, icon:<ArrowRightLeftIcon />, run:() => onWidth('focus')},
    widen:{label:text.widenColumn(widthStep), icon:<ColumnWidenIcon />, disabled:!width.canGrow, run:() => onWidth(widthStep)},
    narrow:{label:text.narrowColumn(widthStep), icon:<ColumnNarrowIcon />, disabled:!width.canShrink, run:() => onWidth(-widthStep)},
    reset:{label:text.resetWidth, icon:<RestartIcon />, disabled:!width.resized, run:() => onWidth('reset')},
  };
  const groups: Record<DataGridColumnMenuItem, string[]> = {
    sort:['asc', 'desc', 'unsort'], filter:['filter', 'clear'], pin:['start', 'end', 'unpin'], hide:['hide'], width:['resize', 'widen', 'narrow', 'reset'],
  };
  const label = text.columnMenu(name);
  return <span className="idsDataGrid-menu"><DropdownMenu open={open} onOpenChange={setOpen} size="sm" placement="bottom-end" classNames={{popup:'idsDataGrid-menuPopup'}} onSelect={action => actions[action].run()}
    trigger={<IconButton size="sm" className="idsDataGrid-menuButton" data-grid-menu="true" label={label} title={label}><MoreVerticalIcon /></IconButton>}>
    {open && <div role="group" aria-labelledby={headingId}>
      <div className="idsDataGrid-menuHeading" id={headingId}><strong>{name}</strong> <span>{state}</span></div>
      {items.map(item => <React.Fragment key={item}>
        <DropdownMenuDivider />
        {groups[item].map(action => <DropdownMenuItem key={action} value={action} icon={actions[action].icon} disabled={actions[action].disabled}>{actions[action].label}</DropdownMenuItem>)}
      </React.Fragment>)}
    </div>}
  </DropdownMenu></span>;
}

type MenuFocus = {columnId: string; target: 'menu' | 'filter' | 'separator'; /** Columns to continue in when this one is gone. */ neighbors: readonly string[]};

/**
 * Moves focus after a choice in the menu. The menu returns focus to its button first, so this runs
 * after the change was rendered: a hidden column hands over to its neighbor and a pinned one keeps it.
 */
export function useDataGridMenuFocus(root: React.RefObject<HTMLDivElement | null>, scroll: React.RefObject<HTMLDivElement | null>, columnIds: readonly string[]) {
  const [request, setRequest] = React.useState<MenuFocus | null>(null);
  const ids = columnIds.join('\n');
  React.useEffect(() => {
    if (!request) return;
    const active = root.current?.ownerDocument.activeElement;
    // An app may answer later. Focus the user moved in the meantime is never taken back.
    if (active && active.tagName !== 'BODY' && !root.current?.contains(active.closest('.idsDataGrid-menu'))) { setRequest(null); return; }
    const visible = (id: string) => columnIds.includes(id);
    const header = (id: string) => [...root.current?.querySelectorAll<HTMLElement>('thead th[data-grid-header-id]') ?? []].find(element => element.dataset.gridHeaderId === id);
    const {columnId, target, neighbors} = request;
    let next: HTMLElement | null | undefined;
    if (target === 'filter') {
      const cell = [...root.current?.querySelectorAll<HTMLElement>('.idsDataGrid-filterRow > [data-grid-column-id]') ?? []].find(element => element.dataset.gridColumnId === columnId);
      next = cell?.querySelector<HTMLElement>('input:not([type="hidden"]), button');
    } else if (target === 'separator') next = header(columnId)?.querySelector<HTMLElement>('.idsDataGrid-resize');
    else {
      const id = [columnId, ...neighbors].find(visible);
      next = id === undefined ? undefined : header(id)?.querySelector<HTMLElement>('[data-grid-menu]') ?? header(id)?.querySelector<HTMLElement>('.idsDataGrid-sort');
      // Wait while the app has not hidden the column yet.
      if (neighbors.length && visible(columnId)) return;
    }
    (next ?? scroll.current)?.focus();
    next?.scrollIntoView?.({block:'nearest', inline:'nearest'});
    setRequest(null);
  }, [request, ids]);
  return [request?.columnId, setRequest] as const;
}
