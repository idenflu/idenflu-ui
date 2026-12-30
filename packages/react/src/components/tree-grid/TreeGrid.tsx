import * as React from "react";
import { cva } from "class-variance-authority";
import { ArrowDownIcon, ArrowUpIcon, KeyboardArrowRightIcon } from "../../icons";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import type { Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { Button } from "../button/Button";
import { useDataGridMessages } from "../locale/data-grid-messages";
import { useLocale } from "../locale/LocaleProvider";
import { Checkbox, Radio } from "../selection";
import { DecorativeRing } from "../spinner/SpinnerRing";
import { Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "../table/Table";
import { searchTree } from "./tree-grid-search";
import { sortSiblings } from "./tree-grid-sort";

const treeGridClasses = cva("idsTreeGrid-root", {
  variants: { stickyFirstColumn: { true: "idsTreeGrid-stickyFirstColumn" } },
});

export interface TreeGridColumn<T> {
  /** 열의 고유 ID입니다. */
  id: string;
  /** 열 제목입니다. */
  header: string;
  /**
   * 셀의 값입니다. 첫 열의 값은 행의 이름으로 사용합니다. null과 undefined는 대시로 표시합니다.
   */
  accessor: (row: T) => string | number | null | undefined;
  /**
   * 셀에 표시할 내용입니다. 생략하면 accessor 값을 표시합니다.
   * @defaultValue undefined
   */
  cell?: (row: T) => React.ReactNode;
  /**
   * 제목과 셀의 텍스트 정렬입니다. 금액과 수량에는 end를 사용합니다. 계층을 표시하는 첫 열은 항상
   * start입니다.
   * @defaultValue 'start'
   */
  align?: "start" | "center" | "end";
  /**
   * 열의 최소 너비(px)입니다. 남는 너비는 이 값의 비율로 나누고, 모자라면 표를 가로로 스크롤합니다.
   * @defaultValue 첫 열 240, 나머지 열 160
   */
  width?: number;
  /**
   * 열 제목을 누를 때마다 오름차순, 내림차순, 원래 순서로 바꿉니다. 같은 상위 행에 속한 행끼리만 정렬합니다.
   * @defaultValue false
   */
  sortable?: boolean;
  /**
   * 정렬에 쓸 값입니다. 표시하는 값과 순서가 다를 때 지정합니다.
   * @defaultValue accessor
   */
  sortAccessor?: (row: T) => string | number | null | undefined;
}

/** 정렬할 열과 방향입니다. */
export interface TreeGridSort {
  /** sortable인 열의 ID입니다. 그 밖의 ID는 정렬하지 않은 것과 같습니다. */
  columnId: string;
  /** 오름차순은 asc, 내림차순은 desc입니다. */
  direction: "asc" | "desc";
}

/**
 * 하위 행을 불러온 상태입니다. idle은 아직 요청하지 않음, loading은 요청 중, loaded는 완료, error는 실패입니다.
 */
export type TreeGridChildRowsStatus = "idle" | "loading" | "loaded" | "error";

export interface TreeGridClassNames {
  /** 제목 행과 상태 행을 포함하지 않는 본문의 행입니다. */
  row?: string;
  /** 열 제목입니다. */
  headerCell?: string;
  /** 본문의 셀입니다. */
  cell?: string;
  /** 하위 행을 펼치고 접는 버튼입니다. */
  toggle?: string;
  /** 하위 행의 대기, 실패나 빈 결과를 알리는 행입니다. */
  statusRow?: string;
}

export interface TreeGridProps<T> extends FocusWithinProps {
  /** 표의 접근 가능한 이름입니다. */
  label: string;
  /** 표시할 열입니다. 첫 열에 계층과 펼침 버튼을 표시합니다. */
  columns: readonly TreeGridColumn<T>[];
  /** 최상위 행입니다. */
  rows: readonly T[];
  /** 행의 고유 ID를 반환합니다. 모든 단계를 통틀어 고유하고, 데이터를 갱신해도 같아야 합니다. */
  getRowId: (row: T) => string;
  /**
   * 바로 아래 행을 반환합니다. 값이 없거나 빈 배열이면 펼칠 수 없는 말단 행입니다. 아직 불러오지 않은
   * 하위 행은 getChildRowsStatus로 구분합니다.
   */
  getChildRows: (row: T) => readonly T[] | null | undefined;
  /**
   * 앱이 관리하는 펼친 행의 ID 목록입니다.
   * @defaultValue undefined
   */
  expanded?: readonly string[];
  /**
   * expanded를 생략했을 때 처음 펼칠 행의 ID 목록입니다.
   * @defaultValue []
   */
  defaultExpanded?: readonly string[];
  /**
   * 행을 펼치거나 접으면 펼친 행의 전체 ID 목록을 전달합니다. 접힌 상위 행 안에 있거나 지금 데이터에
   * 없는 행의 ID도 유지합니다.
   * @defaultValue undefined
   */
  onExpandedChange?: (rowIds: string[]) => void;
  /**
   * 하위 행을 나중에 불러오는 행의 상태를 반환합니다. 상태가 있으면 하위 행이 없어도 펼칠 수 있고, 대기,
   * 실패와 빈 결과를 그 행 아래에 표시합니다. undefined이면 getChildRows만으로 판단합니다.
   * @defaultValue undefined
   */
  getChildRowsStatus?: (row: T) => TreeGridChildRowsStatus | undefined;
  /**
   * 상태가 idle인 행이 펼쳐져 보이거나 사용자가 다시 시도하면 호출합니다. 요청을 시작하고 상태를 loading으로
   * 바꾸세요. 상태가 idle로 남아 있어도 펼쳐진 동안에는 한 번만 호출합니다.
   * @defaultValue undefined
   */
  onLoadChildRows?: (row: T) => void;
  /**
   * 행 선택 방식입니다. single은 한 행, multiple은 여러 행을 선택합니다. 상위 행을 선택해도 하위 행은
   * 선택하지 않습니다.
   * @defaultValue 'none'
   */
  selectionMode?: "none" | "single" | "multiple";
  /**
   * 앱이 관리하는 선택한 행의 ID 목록입니다. single에서는 첫 ID만 사용합니다.
   * @defaultValue undefined
   */
  selectedRowIds?: readonly string[];
  /**
   * selectedRowIds를 생략했을 때 처음 선택할 행의 ID 목록입니다.
   * @defaultValue []
   */
  defaultSelectedRowIds?: readonly string[];
  /**
   * 사용자가 행을 선택하거나 해제하면 선택한 행의 전체 ID 목록을 전달합니다. 접힌 상위 행 안에 있거나
   * 지금 데이터에 없는 행의 ID도 유지합니다.
   * @defaultValue undefined
   */
  onSelectedRowIdsChange?: (rowIds: string[]) => void;
  /**
   * 선택할 수 있는 행이면 true를 반환합니다. 선택할 수 없는 행은 목록에 있어도 선택으로 표시하지 않습니다.
   * @defaultValue 모든 행
   */
  isRowSelectable?: (row: T) => boolean;
  /**
   * 앱이 관리하는 정렬입니다. null이면 전달한 순서로 표시합니다.
   * @defaultValue undefined
   */
  sort?: TreeGridSort | null;
  /**
   * sort를 생략했을 때 처음 적용할 정렬입니다.
   * @defaultValue null
   */
  defaultSort?: TreeGridSort | null;
  /**
   * 사용자가 열 제목을 눌러 정렬을 바꾸면 호출합니다. 원래 순서로 돌아가면 null을 전달합니다.
   * @defaultValue undefined
   */
  onSortChange?: (sort: TreeGridSort | null) => void;
  /**
   * 검색어입니다. 모든 단계에서 일치하는 행과 그 상위 경로만 표시하고, 일치하는 행까지의 경로를 임시로
   * 펼칩니다. 대소문자와 띄어쓰기는 구분하지 않습니다. 검색 중에 펼치거나 접은 상태는 expanded와
   * onExpandedChange에 반영하지 않으며, 검색어를 비우면 검색 전 펼침 상태로 돌아갑니다.
   * @defaultValue undefined
   */
  query?: string;
  /**
   * 행에서 검색할 문구를 반환합니다. 배열은 문구마다 따로 비교합니다. 셀에 accessor 값과 다른 내용을
   * 표시하거나 일부 열만 검색할 때 지정하세요.
   * @defaultValue 모든 열의 accessor 값
   */
  getSearchText?: (row: T) => string | readonly string[];
  /**
   * query와 일치하는 행이 없을 때 표시할 내용입니다.
   * @defaultValue LocaleProvider의 dataGrid.noResults · '검색 결과가 없습니다.'
   */
  noResultsMessage?: React.ReactNode;
  /**
   * 행이 없을 때 표시할 내용입니다.
   * @defaultValue LocaleProvider의 dataGrid.empty · '등록된 데이터가 없습니다.'
   */
  emptyMessage?: React.ReactNode;
  /**
   * 셀의 위아래 여백으로 행 높이를 정합니다.
   * @defaultValue 'md'
   */
  size?: Size;
  /**
   * 본문의 열 사이에 세로 구분선을 표시합니다.
   * @defaultValue false
   */
  showColumnDividers?: boolean;
  /**
   * 가로로 스크롤해도 계층을 표시하는 첫 열을 앞쪽에 고정합니다. RTL에서는 오른쪽에 고정합니다. 첫 열과 나머지 중
   * 가장 넓은 열을 함께 보일 공간이 없으면 고정을 해제합니다.
   * @defaultValue false
   */
  stickyFirstColumn?: boolean;
  /**
   * 머리글을 포함한 표의 최대 높이입니다. 숫자는 px이며, 넘치는 행은 머리글을 고정한 채 표 안에서 스크롤합니다.
   * @defaultValue undefined
   */
  maxHeight?: number | string;
  /**
   * 바깥 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 표를 감싸는 스크롤 영역에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 행, 열 제목, 셀, 펼침 버튼과 상태 행에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  classNames?: TreeGridClassNames;
}

/** A row whose ancestors are all expanded, or the state of the rows inside one. */
interface VisibleRow<T> {
  /** Tells a row from the state below it, which has the same ID. */
  key: string;
  row: T;
  id: string;
  /** Set for a state instead of a row. `row` and `id` are then those of its parent. */
  state?: ChildState;
  parent: VisibleRow<T> | null;
  level: number;
  /** Place among the rows of the same parent, from 1. */
  position: number;
  siblings: number;
  branch: boolean;
  open: boolean;
  /** Opened by the search alone, which must not load the rest of its rows. */
  bySearch?: boolean;
  status?: TreeGridChildRowsStatus;
}
type ChildState = "loading" | "error" | "empty";

/** What is written below the children of an open row. A row that waits for its request already looks busy. */
const childState = (status: TreeGridChildRowsStatus | undefined, count: number): ChildState | undefined =>
  status === "idle" || status === "loading" ? "loading" : status === "error" ? "error" : status && !count ? "empty" : undefined;
const noIds: readonly string[] = [];

const indent = (level: number) => `calc(var(--ids-space-05) * ${level - 1})`;
const columnWidth = (column: { width?: number }, index: number) => column.width ?? (index ? 160 : 240);

function TreeGridInner<T>(
  {
    label,
    columns,
    rows,
    getRowId,
    getChildRows,
    expanded,
    defaultExpanded = noIds,
    onExpandedChange,
    getChildRowsStatus,
    onLoadChildRows,
    selectionMode = "none",
    selectedRowIds,
    defaultSelectedRowIds = noIds,
    onSelectedRowIdsChange,
    isRowSelectable,
    sort: controlledSort,
    defaultSort = null,
    onSortChange,
    query,
    getSearchText,
    noResultsMessage,
    emptyMessage,
    size = "md",
    showColumnDividers = false,
    stickyFirstColumn = false,
    maxHeight,
    id,
    className,
    classNames = {},
    onFocus,
    onBlur,
    ...rest
  }: TreeGridProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>
) {
  const dataGrid = useDataGridMessages();
  const { treeGrid } = useLocale().messages;
  const [opened, setOpened] = useValue<readonly string[]>(expanded, defaultExpanded, (next) => onExpandedChange?.([...next]));
  const [listed, setListed] = useValue<readonly string[]>(selectedRowIds, defaultSelectedRowIds, (next) => onSelectedRowIdsChange?.([...next]));
  const [requestedSort, setSort] = useValue<TreeGridSort | null>(controlledSort, defaultSort, onSortChange);
  /** `row` is the key of a VisibleRow. */
  const [active, setActive] = React.useState<{ row: string; column: string } | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const body = React.useRef<HTMLTableSectionElement>(null);
  const inside = React.useRef(false);
  const labelId = React.useId();
  const cellWidths = columns.map(columnWidth);
  const firstWidth = cellWidths[0] ?? 0, widestOther = Math.max(0, ...cellWidths.slice(1));
  const capped = maxHeight !== undefined;

  const selecting = selectionMode !== "none";
  const selected = new Set(selectionMode === "single" ? listed.slice(0, 1) : listed);
  const selectable = (item: VisibleRow<T>) => selecting && !item.state && (!isRowSelectable || isRowSelectable(item.row));
  const sortColumn = requestedSort && columns.find((column) => column.id === requestedSort.columnId && column.sortable);
  const sort = sortColumn ? requestedSort : null;

  const { needle, matches, count: matchCount } = searchTree(rows, query, getRowId, getChildRows, (row) => {
    const texts = getSearchText ? getSearchText(row) : columns.map((column) => column.accessor(row));
    return typeof texts === "string" ? [texts] : texts;
  });
  // Rows opened and closed while searching. They last as long as the text and never reach `expanded`.
  const [searchToggles, setSearchToggles] = React.useState<{ needle: string; open: Record<string, boolean | undefined> }>({ needle: "", open: {} });
  if (searchToggles.needle !== needle) setSearchToggles({ needle, open: {} });
  const toggled: Record<string, boolean | undefined> = needle && searchToggles.needle === needle ? searchToggles.open : {};

  const visible: VisibleRow<T>[] = [];
  const openIds = new Set(opened);
  /** `complete` shows every row, as below a row that matches. */
  const collect = (all: readonly T[], parent: VisibleRow<T> | null, complete: boolean) => {
    const entries = complete ? all : all.filter((row) => matches.has(getRowId(row)));
    const sorted = sortColumn && sort ? sortSiblings(entries, sortColumn.sortAccessor ?? sortColumn.accessor, sort.direction) : entries;
    sorted.forEach((row, index) => {
      const rowId = getRowId(row), children = getChildRows(row) ?? [], status = getChildRowsStatus?.(row);
      const match = matches.get(rowId), wanted = toggled[rowId] ?? openIds.has(rowId);
      const bySearch = Boolean(match?.inner) && toggled[rowId] === undefined && !openIds.has(rowId);
      const branch = children.length > 0 || status !== undefined, open = branch && (bySearch || wanted), level = (parent?.level ?? 0) + 1;
      const item: VisibleRow<T> = { key: `row:${rowId}`, row, id: rowId, parent, level, position: index + 1, siblings: entries.length, branch, open, bySearch, status };
      visible.push(item);
      if (!open) return;
      collect(children, item, complete || Boolean(match?.own));
      const state = bySearch && status === "idle" ? undefined : childState(status, children.length);
      if (state) visible.push({ ...item, key: `state:${rowId}`, state, parent: item, level: level + 1, branch: false, open: false });
    });
  };
  collect(rows, null, !needle);
  const nameOf = ({ row, id: rowId }: VisibleRow<T>) => String(columns[0]?.accessor(row) ?? rowId);
  const stateText = { loading: treeGrid.loadingChildRows, error: treeGrid.loadFailed, empty: treeGrid.noChildRows };

  // Where the active row was when it was last shown. Once it is gone, its closest parent that
  // still shows takes its place, or the row that moved up when the data dropped the parents too.
  const last = React.useRef<{ item: VisibleRow<T>; index: number } | null>(null);
  const place = (key: string) => visible.findIndex((item) => item.key === key);
  let stopRow = active ? place(active.row) : 0;
  if (stopRow < 0) {
    for (let item = last.current?.item.parent; item && stopRow < 0; item = item.parent) stopRow = place(item.key);
    if (stopRow < 0) stopRow = Math.min(last.current?.index ?? 0, visible.length - 1);
  }
  const stopColumn = Math.max(0, columns.findIndex((column) => column.id === active?.column));

  const focusCell = (row: number, column: number) => {
    // A state has one cell across all columns.
    const cells = body.current?.rows[row]?.cells;
    cells?.[Math.min(column, cells.length - 1)]?.focus();
  };
  /**
   * Browsers count a cell behind the pinned header or first column as visible. Scrolls the area
   * until the focused cell is clear of both. Presses keep their place under the pointer.
   */
  const reveal = (target: HTMLElement) => {
    const area = root.current!, cell = target.closest<HTMLTableCellElement>("td, th");
    if ((!capped && !stickyFirstColumn) || !cell || !area.contains(cell) || !target.matches(":focus-visible")) return;
    const box = target.getBoundingClientRect(), view = area.getBoundingClientRect();
    if (capped && body.current!.contains(cell)) {
      const top = view.top + area.clientTop + (body.current!.previousElementSibling?.getBoundingClientRect().height ?? 0);
      const bottom = view.top + area.clientTop + area.clientHeight;
      if (box.top < top) area.scrollTop -= Math.ceil(top - box.top);
      else if (box.bottom > bottom) area.scrollTop += Math.ceil(Math.min(box.bottom - bottom, box.top - top));
    }
    // The cell of a state spans the columns and keeps its text in view by itself.
    if (!stickyFirstColumn || cell.colSpan > 1) return;
    // The same condition as in tree-grid.css, which lets the column go when it leaves no room.
    const pinned = area.clientWidth >= firstWidth + widestOther;
    if (pinned && !cell.cellIndex) return;
    const style = getComputedStyle(area), pinnedWidth = pinned ? firstWidth : 0;
    // A narrow viewport may fit the cell but not both fades. Keep the whole cell in view.
    const spare = Math.max(0, area.clientWidth - pinnedWidth - box.width);
    const gap = Math.min(parseFloat(style.scrollPaddingInlineEnd) || 0, Math.floor(spare / 2));
    const covered = gap + pinnedWidth, rtl = style.direction === "rtl";
    const left = view.left + area.clientLeft + (rtl ? gap : covered);
    const right = view.left + area.clientLeft + area.clientWidth - (rtl ? covered : gap);
    const before = left - box.left, after = box.right - right;
    // A cell wider than the room shows its start.
    if (rtl ? after > 0 : before > 0) area.scrollLeft += rtl ? Math.ceil(after) : -Math.ceil(before);
    else if (rtl ? before > 0 : after > 0)
      area.scrollLeft += rtl ? -Math.ceil(Math.max(0, Math.min(before, -after))) : Math.ceil(Math.max(0, Math.min(after, -before)));
  };
  useClientLayoutEffect(() => {
    const item = visible[stopRow], column = columns[stopColumn];
    const moved = active !== null && (item?.key !== active.row || column?.id !== active.column);
    last.current = item ? { item, index: stopRow } : null;
    // The retry button leaves its cell while the row stays.
    if (!moved && !item?.state) return;
    if (moved) setActive(item && column ? { row: item.key, column: column.id } : null);
    // React sends no blur for a cell it removes, so the visit is still open here.
    if (!inside.current || root.current!.contains(root.current!.ownerDocument.activeElement)) return;
    if (item) focusCell(stopRow, stopColumn);
    else root.current!.focus();
  });

  // Rows to load and what happened to the ones that were loading. Both follow the rows on screen, whoever opened them.
  const requested = React.useRef(new Set<string>());
  const known = React.useRef(new Map<string, string>());
  const reported = React.useRef("");
  const [announcement, setAnnouncement] = React.useState("");
  React.useEffect(() => {
    const waiting = visible.filter((item) => item.open && !item.bySearch && item.status === "idle"), before = requested.current;
    requested.current = new Set(waiting.map((item) => item.id));
    const states = new Map<string, string>(), texts: string[] = [];
    visible.forEach((item) => {
      if (!item.open || !item.status) return;
      const count = getChildRows(item.row)?.length ?? 0, state = childState(item.status, count), previous = known.current.get(item.id);
      states.set(item.id, state ?? "loaded");
      if (previous === (state ?? "loaded")) return;
      const text = state ? stateText[state] : previous === "loading" ? treeGrid.childRowsLoaded(count) : null;
      if (text) texts.push(treeGrid.childRowsStatus(nameOf(item), text));
    });
    known.current = states;
    // Rows that arrive change the results of the same text too.
    const results = needle && `${matchCount} ${needle}`;
    if (results && results !== reported.current) texts.push(matchCount ? treeGrid.searchResults(matchCount) : dataGrid.noResults);
    reported.current = results;
    if (texts.length) setAnnouncement(texts.join(" "));
    waiting.forEach((item) => { if (!before.has(item.id)) onLoadChildRows?.(item.row); });
  });
  const retry = (item: VisibleRow<T>, row: number) => {
    // First, because the button leaves with the failure.
    focusCell(row, 0);
    onLoadChildRows?.(item.row);
  };

  const select = (item: VisibleRow<T>) => {
    const on = selected.has(item.id);
    if (selectionMode === "single") setListed(on ? [] : [item.id]);
    else setListed(on ? listed.filter((entry) => entry !== item.id) : [...listed, item.id]);
  };
  const nextSort = (columnId: string) => {
    const direction = sort?.columnId === columnId ? sort.direction : null;
    setSort(direction === "desc" ? null : { columnId, direction: direction ? "desc" : "asc" });
  };

  const toggle = ({ id: rowId, open }: VisibleRow<T>) =>
    needle
      ? setSearchToggles({ needle, open: { ...toggled, [rowId]: !open } })
      : setOpened(open ? opened.filter((entry) => entry !== rowId) : [...opened, rowId]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLTableCellElement>, row: number, column: number) => {
    // Links and fields in a cell keep their own keys.
    if (event.target !== event.currentTarget || event.defaultPrevented) return;
    const { key } = event, item = visible[row], end = item.state ? 0 : columns.length - 1;
    const selects = selecting && key === " " && !item.state;
    if (event.altKey || event.metaKey || (event.shiftKey && !selects) || event.nativeEvent.isComposing) return;
    if (event.ctrlKey && key !== "Home" && key !== "End") return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if (selects) {
      if (!event.repeat && selectable(item)) select(item);
    } else if (key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      if (item.state) { /* One cell has no next column. */ }
      else if (!column && item.branch && !item.open) toggle(item);
      else focusCell(row, Math.min(column + 1, end));
    } else if (key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      if (column && !item.state) focusCell(row, column - 1);
      else if (item.open) toggle(item);
      else if (item.parent) focusCell(place(item.parent.key), 0);
    } else if (key === "ArrowDown") focusCell(row + 1, column);
    else if (key === "ArrowUp") focusCell(row - 1, column);
    else if (key === "Home") focusCell(event.ctrlKey ? 0 : row, 0);
    else if (key === "End") focusCell(event.ctrlKey ? visible.length - 1 : row, columns.length - 1);
    else if ((key === "Enter" || key === " ") && item.state) {
      if (!event.repeat && item.state === "error") retry(item, row);
    }
    else if ((key === "Enter" || key === " ") && !column && item.branch) {
      if (!event.repeat) toggle(item);
    } else return;
    event.preventDefault();
  };

  const visit = focusWithin({ onFocus, onBlur });
  return (
    <TableContainer
      {...dataAttributes(rest)}
      ref={root}
      id={id}
      label={dataGrid.table(label)}
      className={treeGridClasses({ stickyFirstColumn, className })}
      // Table pins the header of an area that scrolls vertically.
      data-scroll-vertically={capped || undefined}
      data-ids-pinned-start={stickyFirstColumn || undefined}
      style={
        capped || stickyFirstColumn
          ? {
              maxHeight,
              ...(stickyFirstColumn && {
                "--_ids-tree-grid-first-width": `${firstWidth}px`,
                "--_ids-tree-grid-widest-width": `${widestOther}px`,
              }),
            } as React.CSSProperties
          : undefined
      }
      // The cells take focus and scroll the table. An empty table has none.
      tabIndex={visible.length ? -1 : 0}
      onFocus={(event) => {
        inside.current = true;
        reveal(event.target);
        visit.onFocus?.(event);
      }}
      onBlur={(event) => {
        inside.current = event.currentTarget.contains(event.relatedTarget);
        visit.onBlur?.(event);
      }}
    >
      {(getChildRowsStatus || query !== undefined) && <span role="status" className="idsTreeGrid-visuallyHidden">{announcement}</span>}
      <Table
        role="treegrid"
        aria-label={label}
        aria-multiselectable={selectionMode === "multiple" || undefined}
        size={size}
        showColumnDividers={showColumnDividers}
        className="idsTreeGrid-table"
        style={{ minWidth: cellWidths.reduce((sum, width) => sum + width, 0) }}
      >
        <colgroup>
          {columns.map((column, index) => (
            <col key={column.id} style={{ width: cellWidths[index] }} />
          ))}
        </colgroup>
        <TableHeader role="rowgroup">
          <TableRow role="row">
            {columns.map((column, index) => {
              const align = (index && column.align) || "start";
              const direction = column.sortable && sort?.columnId === column.id ? sort.direction : null;
              return (
                <TableHeaderCell
                  key={column.id}
                  role="columnheader"
                  scope="col"
                  aria-sort={column.sortable ? (direction ? (direction === "asc" ? "ascending" : "descending") : "none") : undefined}
                  data-pinned={stickyFirstColumn && !index ? "start" : undefined}
                  className={classNames.headerCell}
                  style={{ textAlign: align }}
                >
                  {column.sortable ? (
                    <>
                      <button
                        type="button"
                        className="idsTreeGrid-sort"
                        data-align={align}
                        aria-describedby={`${labelId}-sort-${index}`}
                        onClick={() => nextSort(column.id)}
                      >
                        <span>{column.header}</span>
                        {direction && <span className="idsTreeGrid-sortIcon" aria-hidden="true">{direction === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}</span>}
                      </button>
                      <span id={`${labelId}-sort-${index}`} hidden>{treeGrid.sortState(direction)}</span>
                    </>
                  ) : column.header}
                </TableHeaderCell>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody ref={body} role="rowgroup">
          {visible.map((item, rowIndex) => {
            const name = nameOf(item);
            if (item.state) {
              return (
                <TableRow
                  key={item.key}
                  role="row"
                  aria-level={item.level}
                  data-status={item.state}
                  className={classNames.statusRow}
                >
                  <TableCell
                    role="gridcell"
                    colSpan={columns.length}
                    // Enter on the cell retries too, so its name says so like the button inside.
                    aria-label={treeGrid.childRowsStatus(name, item.state === "error" ? `${stateText.error} ${treeGrid.retry}` : stateText[item.state])}
                    tabIndex={rowIndex === stopRow ? 0 : -1}
                    className="idsTreeGrid-cell"
                    onFocus={() => {
                      // Keeps the column for the rows above and below.
                      if (active?.row !== item.key) setActive({ row: item.key, column: columns[stopColumn].id });
                    }}
                    onKeyDown={(event) => onKeyDown(event, rowIndex, stopColumn)}
                  >
                    <div className="idsTreeGrid-node" style={{ paddingInlineStart: indent(item.level) }}>
                      <div className="idsTreeGrid-state">
                        {item.state === "loading" && <DecorativeRing size="sm" />}
                        <span>{stateText[item.state]}</span>
                        {item.state === "error" && (
                          <Button size="sm" variant="outline" className="idsTreeGrid-retry" aria-label={treeGrid.retryRow(name)} onClick={() => retry(item, rowIndex)}>
                            {treeGrid.retry}
                          </Button>
                        )}
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              );
            }
            const canSelect = selectable(item), chosen = canSelect && selected.has(item.id);
            const nameId = `${labelId}-${rowIndex}`;
            const mark = selecting && {
              hideLabel: true,
              label: treeGrid.selectRow(name),
              checked: chosen,
              disabled: !canSelect,
              // The row reports the state and its cells take the keys, as with the button beside it.
              tabIndex: -1,
              className: "idsTreeGrid-select",
            };
            const press = () => {
              select(item);
              focusCell(rowIndex, 0);
            };
            return (
              <TableRow
                key={item.key}
                role="row"
                aria-level={item.level}
                aria-posinset={item.position}
                aria-setsize={item.siblings}
                aria-expanded={item.branch ? item.open : undefined}
                aria-selected={canSelect ? chosen : undefined}
                data-selected={chosen || undefined}
                className={classNames.row}
              >
                {columns.map((column, index) => {
                  const value = column.accessor(item.row);
                  const content = column.cell ? column.cell(item.row) : value ?? <span className="idsTreeGrid-empty">—</span>;
                  return (
                    <TableCell
                      key={column.id}
                      role={index ? "gridcell" : "rowheader"}
                      aria-labelledby={index ? undefined : nameId}
                      aria-describedby={index || !selecting || canSelect ? undefined : `${labelId}-locked`}
                      tabIndex={rowIndex === stopRow && index === stopColumn ? 0 : -1}
                      data-pinned={stickyFirstColumn && !index ? "start" : undefined}
                      className={`idsTreeGrid-cell${classNames.cell ? ` ${classNames.cell}` : ""}`}
                      style={index ? { textAlign: column.align || "start" } : undefined}
                      onFocus={() => {
                        if (active?.row !== item.key || active.column !== column.id) setActive({ row: item.key, column: column.id });
                      }}
                      onKeyDown={(event) => onKeyDown(event, rowIndex, index)}
                    >
                      {index ? content : (
                        <div className="idsTreeGrid-node" data-selecting={selecting || undefined} style={{ paddingInlineStart: indent(item.level) }}>
                          {item.branch && (
                            // The row reports its state and the cell takes the keys. The button is for pointers and touch.
                            <button
                              type="button"
                              tabIndex={-1}
                              className={`idsTreeGrid-toggle${classNames.toggle ? ` ${classNames.toggle}` : ""}`}
                              aria-label={(item.open ? treeGrid.collapse : treeGrid.expand)(name)}
                              onClick={() => {
                                toggle(item);
                                focusCell(rowIndex, 0);
                              }}
                            >
                              <KeyboardArrowRightIcon className="idsTreeGrid-indicator" />
                            </button>
                          )}
                          {mark && (selectionMode === "single"
                            // A radio reports no change when it is pressed again, which clears the row here.
                            ? <Radio {...mark} onChange={() => {}} onClick={press} />
                            : <Checkbox {...mark} onChange={press} />)}
                          <div id={nameId} className="idsTreeGrid-name">{content}</div>
                        </div>
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
          {!visible.length && (
            <TableRow role="row">
              <TableCell role="gridcell" colSpan={columns.length} className="idsTreeGrid-message">
                {needle && rows.length ? noResultsMessage ?? dataGrid.noResults : emptyMessage ?? dataGrid.empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {selecting && isRowSelectable && <span id={`${labelId}-locked`} hidden>{treeGrid.notSelectable}</span>}
    </TableContainer>
  );
}

/**
 * 첫 열에서 하위 행을 펼치고 접으며 다른 열의 값을 비교하는 계층 표입니다. 본문에는 Tab으로 한 셀에만
 * 들어가고 방향키, Home, End로 보이는 행과 열을 이동합니다.
 */
export const TreeGrid = React.forwardRef(TreeGridInner) as <T>(
  props: TreeGridProps<T> & React.RefAttributes<HTMLDivElement>
) => React.ReactElement;
