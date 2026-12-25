import * as React from 'react';
import { createDataGridResizes, getDataGridColumnWidthBounds as widthBounds, getDataGridResizeOverrides, getDataGridSavedWidths, isFluidDataGridColumn, resizeDataGridColumn, resolveDataGridColumnWidths, type DataGridColumnResizes, type DataGridColumnWidths } from './data-grid-sizing';
import type { DataGridColumn } from './data-grid-types';

/** Width of the checkbox column. */
const selectionWidth = 52;

export const isRtl = (element: Element) => element.ownerDocument.defaultView?.getComputedStyle(element).direction === 'rtl';

/** A column fixed to the end edge grows toward the start, so its separator is on that side. */
const fromCenter = (separator: HTMLElement) => {
  const own = separator.getBoundingClientRect(), header = separator.parentElement!.getBoundingClientRect();
  return own.left + own.right < header.left + header.right ? -1 : 1;
};

const region = (column: {pinned?: 'start' | 'end'}) => column.pinned ? column.pinned === 'end' ? 2 : 0 : 1;
/** Pinned columns go to their edge; within each edge and between them the given order stays. */
export const orderDataGridColumns = <T,>(columns: readonly DataGridColumn<T>[]) => [...columns].sort((a, b) => region(a) - region(b));

/**
 * Every column ID in the saved order. Repeated IDs count once and IDs of removed columns keep
 * their place, so a column that returns goes back to it. A new column follows the column before
 * it in `columns`.
 */
export function resolveDataGridColumnOrder(columnIds: readonly string[], order: readonly string[]) {
  const resolved = [...new Set(order)];
  columnIds.forEach((id, index) => {
    if (!resolved.includes(id)) resolved.splice(index ? resolved.indexOf(columnIds[index - 1]) + 1 : 0, 0, id);
  });
  return resolved;
}

/** Moves one ID next to another. Hidden columns stay beside their own neighbors. */
export function moveDataGridColumn(order: readonly string[], id: string, targetId: string, after: boolean) {
  const next = order.filter(value => value !== id);
  next.splice(next.indexOf(targetId) + (after ? 1 : 0), 0, id);
  return next;
}

/** The columns on screen, in display order. `ordered` holds the same columns as `columns`. */
export function visibleDataGridColumns<T>(columns: readonly DataGridColumn<T>[], hidden: readonly string[], ordered = columns) {
  const visible = ordered.filter(column => !hidden.includes(column.id));
  // Keep a usable table when defaults hide every column or the column set changes.
  if (!visible.length && columns.length) visible.push(columns[0]);
  return orderDataGridColumns(visible);
}

/** Widths, sticky offsets and resizing of the visible columns. */
export function useDataGridColumnLayout<T>(
  visibleColumns: readonly DataGridColumn<T>[], selectable: boolean, viewportWidth: number | undefined,
  columnWidths?: DataGridColumnWidths, defaultColumnWidths?: DataGridColumnWidths, onColumnWidthsChange?: (widths: Record<string, number>) => void,
) {
  const [internalResizes, setInternalResizes] = React.useState(() => createDataGridResizes(defaultColumnWidths));
  const committedResizes = React.useMemo(() => columnWidths ? createDataGridResizes(columnWidths) : internalResizes, [columnWidths, internalResizes]);
  // Widths while a separator is dragged. The app only hears about the result.
  const [draggedResizes, setDraggedResizes] = React.useState<DataGridColumnResizes | null>(null);
  const resizes = draggedResizes ?? committedResizes;
  const drag = React.useRef<{
    id:string; startX:number; startWidth:number; direction:number;
    resizes:DataGridColumnResizes; next:DataGridColumnResizes; leadingWidths:Array<readonly [string, number]>;
  } | null>(null);
  const leadingWidth = selectable ? selectionWidth : 0;
  const widths = React.useMemo(
    () => resolveDataGridColumnWidths(visibleColumns, viewportWidth, getDataGridResizeOverrides(resizes, visibleColumns), leadingWidth),
    [visibleColumns, viewportWidth, resizes, leadingWidth],
  );
  const widthById = new Map(visibleColumns.map((column, index) => [column.id, widths[index]]));
  const columnWidth = (column: DataGridColumn<T>) => widthById.get(column.id)!;
  const tableWidth = widths.reduce((sum, width) => sum + width, leadingWidth);
  // Distance of each pinned column from its own edge of the viewport.
  const offsets = new Map<string, number>();
  let pinnedWidth = leadingWidth, pinnedEndWidth = 0;
  for (const column of visibleColumns) if (column.pinned === 'start') { offsets.set(column.id, pinnedWidth); pinnedWidth += columnWidth(column); }
  for (const column of [...visibleColumns].reverse()) if (column.pinned === 'end') { offsets.set(column.id, pinnedEndWidth); pinnedEndWidth += columnWidth(column); }
  // Sticky columns must leave room to show every scrolling column at its minimum width.
  // Otherwise scrolling moves cells underneath them, so pinning is released until the
  // measured viewport is wide enough again. Column widths themselves never change.
  const scrollingMinWidth = visibleColumns.reduce((largest, column) => column.pinned ? largest : Math.max(largest, widthBounds(column).min), 0);
  const pinningReleased = pinnedWidth + pinnedEndWidth > 0 && viewportWidth !== undefined && viewportWidth - pinnedWidth - pinnedEndWidth < scrollingMinWidth;
  // Sticky positioning only pulls a cell back inside the end edge. When the columns leave space,
  // the distance from the start edge pushes it there as well.
  const slack = viewportWidth !== undefined && viewportWidth > tableWidth;
  const cellStyle = (column: DataGridColumn<T>): React.CSSProperties => {
    const offset = offsets.get(column.id), style: React.CSSProperties = {textAlign:column.align || 'start'};
    if (column.pinned === 'start') style.insetInlineStart = offset;
    if (column.pinned === 'end' && !pinningReleased) { style.insetInlineEnd = offset; if (slack) style.insetInlineStart = viewportWidth - offset! - columnWidth(column); }
    return style;
  };

  const widthsBefore = (columnIndex: number) => visibleColumns.slice(0, columnIndex).filter(isFluidDataGridColumn)
    .map(column => [column.id, columnWidth(column)] as const);
  const commitResizes = (next: DataGridColumnResizes) => {
    if (next === committedResizes) return;
    if (!columnWidths && !defaultColumnWidths && !onColumnWidthsChange) { setInternalResizes(next); return; }
    // Saved widths must describe the whole layout, so the screen uses exactly what is reported.
    const saved = getDataGridSavedWidths(next);
    if (!columnWidths) setInternalResizes(createDataGridResizes(saved));
    onColumnWidthsChange?.(saved);
  };
  const resetWidth = (column: DataGridColumn<T>) => {
    drag.current = null;
    setDraggedResizes(null);
    if (!committedResizes.has(column.id)) return;
    const next = new Map(committedResizes);
    next.delete(column.id);
    commitResizes(next);
  };
  const endDrag = () => {
    const end = drag.current;
    if (!end) return;
    drag.current = null;
    setDraggedResizes(null);
    if (end.next !== end.resizes) commitResizes(end.next);
  };
  // A separator that disappears with its column cannot report the end of its drag.
  React.useEffect(() => {
    if (!draggedResizes || visibleColumns.some(column => column.id === drag.current?.id)) return;
    drag.current = null;
    setDraggedResizes(null);
  }, [draggedResizes, visibleColumns]);

  /** Values and handlers of the separator at the end of a column header. */
  const resizeHandle = (column: DataGridColumn<T>, columnIndex: number): React.HTMLAttributes<HTMLElement> => {
    const bounds = widthBounds(column);
    return {
      'aria-valuenow': columnWidth(column), 'aria-valuemin': bounds.min, 'aria-valuemax': bounds.max,
      onDoubleClick: () => resetWidth(column),
      onKeyDown: event => {
        if (event.key === 'Enter') {
          event.preventDefault(); event.stopPropagation(); resetWidth(column); return;
        }
        const step = event.shiftKey ? 1 : 10;
        if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
          event.preventDefault(); event.stopPropagation();
          const startWidth = columnWidth(column);
          const width = event.key === 'Home' ? bounds.min : event.key === 'End' ? bounds.max : startWidth + (event.key === 'ArrowLeft' ? -step : step);
          commitResizes(resizeDataGridColumn(committedResizes, column, startWidth, width, widthsBefore(columnIndex)));
        }
      },
      onPointerDown: event => {
        if (event.button !== 0) return;
        event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture?.(event.pointerId);
        drag.current = {
          id:column.id, startX:event.clientX, startWidth:columnWidth(column), resizes:committedResizes, next:committedResizes,
          leadingWidths:widthsBefore(columnIndex),
          direction:column.pinned === 'end' ? fromCenter(event.currentTarget) : isRtl(event.currentTarget) ? -1 : 1,
        };
      },
      onPointerMove: event => {
        const start = drag.current;
        if (start?.id !== column.id) return;
        const width = start.startWidth + (event.clientX - start.startX) * start.direction;
        start.next = resizeDataGridColumn(start.resizes, column, start.startWidth, width, start.leadingWidths);
        setDraggedResizes(start.next);
      },
      onPointerUp: event => { endDrag(); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); },
      onPointerCancel: endDrag,
      onLostPointerCapture: endDrag,
    };
  };

  return {
    widths, columnWidth, cellStyle, tableWidth, pinnedWidth, pinnedEndWidth, pinningReleased, resizeHandle,
  };
}

export type DataGridColumnLayout<T> = ReturnType<typeof useDataGridColumnLayout<T>>;
