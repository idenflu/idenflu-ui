import * as React from "react";
import { cva } from "class-variance-authority";
import { KeyboardArrowRightIcon } from "../../icons";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import type { Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { useLocale } from "../locale/LocaleProvider";
import { Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "../table/Table";

const treeGridClasses = cva("idsTreeGrid-root");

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
}

export interface TreeGridClassNames {
  /** 제목 행을 포함하지 않는 본문의 행입니다. */
  row?: string;
  /** 열 제목입니다. */
  headerCell?: string;
  /** 본문의 셀입니다. */
  cell?: string;
  /** 하위 행을 펼치고 접는 버튼입니다. */
  toggle?: string;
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
  /** 바로 아래 행을 반환합니다. 값이 없거나 빈 배열이면 펼칠 수 없는 말단 행입니다. */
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
   * 행, 열 제목, 셀과 펼침 버튼에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  classNames?: TreeGridClassNames;
}

/** A row whose ancestors are all expanded. */
interface VisibleRow<T> {
  row: T;
  id: string;
  parent: VisibleRow<T> | null;
  level: number;
  /** Place among the rows of the same parent, from 1. */
  position: number;
  siblings: number;
  branch: boolean;
  open: boolean;
}

const columnWidth = (column: { width?: number }, index: number) => column.width ?? (index ? 160 : 240);

function TreeGridInner<T>(
  {
    label,
    columns,
    rows,
    getRowId,
    getChildRows,
    expanded,
    defaultExpanded = [],
    onExpandedChange,
    emptyMessage,
    size = "md",
    showColumnDividers = false,
    id,
    className,
    classNames = {},
    onFocus,
    onBlur,
    ...rest
  }: TreeGridProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>
) {
  const { dataGrid, treeGrid } = useLocale().messages;
  const [opened, setOpened] = useValue<readonly string[]>(expanded, defaultExpanded, (next) => onExpandedChange?.([...next]));
  const [active, setActive] = React.useState<{ row: string; column: string } | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const body = React.useRef<HTMLTableSectionElement>(null);
  const inside = React.useRef(false);
  const labelId = React.useId();

  const visible: VisibleRow<T>[] = [];
  const openIds = new Set(opened);
  const collect = (entries: readonly T[], parent: VisibleRow<T> | null) =>
    entries.forEach((row, index) => {
      const rowId = getRowId(row), children = getChildRows(row) ?? [];
      const branch = children.length > 0, open = branch && openIds.has(rowId);
      const item = { row, id: rowId, parent, level: (parent?.level ?? 0) + 1, position: index + 1, siblings: entries.length, branch, open };
      visible.push(item);
      if (open) collect(children, item);
    });
  collect(rows, null);

  // Where the active row was when it was last shown. Once it is gone, its closest parent that
  // still shows takes its place, or the row that moved up when the data dropped the parents too.
  const last = React.useRef<{ item: VisibleRow<T>; index: number } | null>(null);
  const place = (rowId: string | undefined) => visible.findIndex((item) => item.id === rowId);
  let stopRow = active ? place(active.row) : 0;
  if (stopRow < 0) {
    for (let item = last.current?.item.parent; item && stopRow < 0; item = item.parent) stopRow = place(item.id);
    if (stopRow < 0) stopRow = Math.min(last.current?.index ?? 0, visible.length - 1);
  }
  const stopColumn = Math.max(0, columns.findIndex((column) => column.id === active?.column));

  const focusCell = (row: number, column: number) => body.current?.rows[row]?.cells[column]?.focus();
  useClientLayoutEffect(() => {
    const item = visible[stopRow], column = columns[stopColumn];
    const moved = active !== null && (item?.id !== active.row || column?.id !== active.column);
    last.current = item ? { item, index: stopRow } : null;
    if (!moved) return;
    setActive(item && column ? { row: item.id, column: column.id } : null);
    // React sends no blur for a cell it removes, so the visit is still open here.
    if (!inside.current || root.current!.contains(root.current!.ownerDocument.activeElement)) return;
    if (item) focusCell(stopRow, stopColumn);
    else root.current!.focus();
  });

  const toggle = ({ id: rowId, open }: VisibleRow<T>) =>
    setOpened(open ? opened.filter((entry) => entry !== rowId) : [...opened, rowId]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLTableCellElement>, row: number, column: number) => {
    // Links and fields in a cell keep their own keys.
    if (event.target !== event.currentTarget || event.defaultPrevented) return;
    if (event.altKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return;
    const { key } = event, item = visible[row], end = columns.length - 1;
    if (event.ctrlKey && key !== "Home" && key !== "End") return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if (key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      if (!column && item.branch && !item.open) toggle(item);
      else focusCell(row, Math.min(column + 1, end));
    } else if (key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      if (column) focusCell(row, column - 1);
      else if (item.open) toggle(item);
      else if (item.parent) focusCell(place(item.parent.id), 0);
    } else if (key === "ArrowDown") focusCell(row + 1, column);
    else if (key === "ArrowUp") focusCell(row - 1, column);
    else if (key === "Home") focusCell(event.ctrlKey ? 0 : row, 0);
    else if (key === "End") focusCell(event.ctrlKey ? visible.length - 1 : row, end);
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
      className={treeGridClasses({ className })}
      // The cells take focus and scroll the table. An empty table has none.
      tabIndex={visible.length ? -1 : 0}
      onFocus={(event) => {
        inside.current = true;
        visit.onFocus?.(event);
      }}
      onBlur={(event) => {
        inside.current = event.currentTarget.contains(event.relatedTarget);
        visit.onBlur?.(event);
      }}
    >
      <Table
        role="treegrid"
        aria-label={label}
        size={size}
        showColumnDividers={showColumnDividers}
        className="idsTreeGrid-table"
        style={{ minWidth: columns.reduce((sum, column, index) => sum + columnWidth(column, index), 0) }}
      >
        <colgroup>
          {columns.map((column, index) => (
            <col key={column.id} style={{ width: columnWidth(column, index) }} />
          ))}
        </colgroup>
        <TableHeader role="rowgroup">
          <TableRow role="row">
            {columns.map((column, index) => (
              <TableHeaderCell
                key={column.id}
                role="columnheader"
                scope="col"
                className={classNames.headerCell}
                style={{ textAlign: (index && column.align) || "start" }}
              >
                {column.header}
              </TableHeaderCell>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody ref={body} role="rowgroup">
          {visible.map((item, rowIndex) => (
            <TableRow
              key={item.id}
              role="row"
              aria-level={item.level}
              aria-posinset={item.position}
              aria-setsize={item.siblings}
              aria-expanded={item.branch ? item.open : undefined}
              className={classNames.row}
            >
              {columns.map((column, index) => {
                const value = column.accessor(item.row);
                const content = column.cell ? column.cell(item.row) : value ?? <span className="idsTreeGrid-empty">—</span>;
                const nameId = `${labelId}-${rowIndex}`;
                return (
                  <TableCell
                    key={column.id}
                    role={index ? "gridcell" : "rowheader"}
                    aria-labelledby={index ? undefined : nameId}
                    tabIndex={rowIndex === stopRow && index === stopColumn ? 0 : -1}
                    className={`idsTreeGrid-cell${classNames.cell ? ` ${classNames.cell}` : ""}`}
                    style={index ? { textAlign: column.align || "start" } : undefined}
                    onFocus={() => {
                      if (active?.row !== item.id || active.column !== column.id) setActive({ row: item.id, column: column.id });
                    }}
                    onKeyDown={(event) => onKeyDown(event, rowIndex, index)}
                  >
                    {index ? content : (
                      <div className="idsTreeGrid-node" style={{ paddingInlineStart: `calc(var(--ids-space-05) * ${item.level - 1})` }}>
                        {item.branch && (
                          // The row reports its state and the cell takes the keys. The button is for pointers and touch.
                          <button
                            type="button"
                            tabIndex={-1}
                            className={`idsTreeGrid-toggle${classNames.toggle ? ` ${classNames.toggle}` : ""}`}
                            aria-label={(item.open ? treeGrid.collapse : treeGrid.expand)(String(value ?? item.id))}
                            onClick={() => {
                              toggle(item);
                              focusCell(rowIndex, 0);
                            }}
                          >
                            <KeyboardArrowRightIcon className="idsTreeGrid-indicator" />
                          </button>
                        )}
                        <div id={nameId} className="idsTreeGrid-name">{content}</div>
                      </div>
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
          {!visible.length && (
            <TableRow role="row">
              <TableCell role="gridcell" colSpan={columns.length} className="idsTreeGrid-message">
                {emptyMessage ?? dataGrid.empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

/**
 * 첫 열에서 하위 행을 펼치고 접으며 다른 열의 값을 비교하는 계층 표입니다. Tab으로는 한 셀에만
 * 들어가고 방향키, Home, End로 보이는 행과 열을 이동합니다.
 */
export const TreeGrid = React.forwardRef(TreeGridInner) as <T>(
  props: TreeGridProps<T> & React.RefAttributes<HTMLDivElement>
) => React.ReactElement;
