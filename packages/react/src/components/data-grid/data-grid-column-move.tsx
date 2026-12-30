import * as React from 'react';
import { DragHandleIcon } from '../../icons';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';
import type { DataGridMessages } from '../locale/messages';
import type { DataGridColumnPlace } from './data-grid-column-coordinates';
import { isRtl } from './data-grid-column-layout';
import type { DataGridColumn } from './data-grid-types';

/** Pointer travel that turns a press on a header into a move instead of a sort. */
const dragThreshold = 6;
/** Distance from an edge of the scroll area where a drag keeps scrolling. */
const scrollEdge = 40;

interface Move {
  id: string;
  /** Position among the visible columns after a drop. */
  to: number;
  keyboard: boolean;
}

/**
 * Moving a visible column by dragging its header or with its handle and the arrow keys. The
 * table keeps its order and marks the new position until the drop, so a cancelled move
 * changes nothing.
 */
export function useDataGridColumnMove<T>(
  enabled: boolean, scroll: React.RefObject<HTMLDivElement | null>, columns: readonly DataGridColumn<T>[], text: Required<DataGridMessages>,
  onMove: (id: string, targetId: string, after: boolean) => void, places: readonly DataGridColumnPlace[],
) {
  const [move, setMove] = React.useState<Move | null>(null);
  const [message, setMessage] = React.useState('');
  const press = React.useRef<{id: string; pointer: number; startX: number; x: number; moving: boolean} | null>(null);
  const dropped = React.useRef<Move | null>(null);
  const ignoreClick = React.useRef(false);
  const indexOf = (id: string) => columns.findIndex(column => column.id === id);
  const headerOf = (id: string) => [...(scroll.current?.querySelectorAll<HTMLElement>('[data-grid-column]') ?? [])].find(element => element.dataset.gridColumn === id);
  /** Center of a column on screen. A column outside the rendered ones is found by its coordinates. */
  const centerOf = (id: string, rtl: boolean) => {
    const header = headerOf(id), box = header?.getBoundingClientRect();
    if (box) return box.left + box.width / 2;
    const place = places[indexOf(id)], table = scroll.current?.querySelector('table')?.getBoundingClientRect();
    if (!table || !place) return undefined;
    const center = place.start + place.width / 2;
    return rtl ? table.right - center : table.left + center;
  };
  /** The position of the first column on the same edge, and those columns. Pinning never changes by a move. */
  const sameEdge = (id: string) => {
    const pinned = columns[indexOf(id)]?.pinned;
    return [columns.findIndex(column => column.pinned === pinned), columns.filter(column => column.pinned === pinned)] as const;
  };

  const point = (id: string, to: number, keyboard: boolean) => {
    if (move?.id === id && move.to === to && move.keyboard === keyboard) return;
    setMove({id, to, keyboard});
    if (!keyboard) return;
    setMessage(text.movePosition(columns[indexOf(id)].header, to + 1, columns.length));
    const target = columns[to].id, element = scroll.current, header = headerOf(target);
    if (header) header.scrollIntoView?.({block:'nearest', inline:'nearest'});
    // Scrolling to its coordinates renders the header of a column that is not in the document yet.
    else if (element) element.scrollLeft = (isRtl(element) ? -1 : 1) * Math.max(0, places[to].start + places[to].width / 2 - element.clientWidth / 2);
  };
  const cancel = () => {
    press.current = null;
    if (move) setMessage(text.moveKept(columns[indexOf(move.id)]?.header ?? ''));
    setMove(null);
  };
  const drop = () => {
    press.current = null;
    if (!move) return;
    const from = indexOf(move.id);
    if (from < 0 || move.to === from) { cancel(); return; }
    dropped.current = move;
    setMove(null);
    onMove(move.id, columns[move.to].id, move.to > from);
  };
  // The app may refuse the order, so the result is read from the columns it kept.
  useClientLayoutEffect(() => {
    const result = dropped.current;
    if (!result || move) return;
    dropped.current = null;
    const index = indexOf(result.id), column = columns[index];
    if (!column) return;
    setMessage(index === result.to ? text.moved(column.header, index + 1, columns.length) : text.moveKept(column.header));
    // Moving a header in the document can drop the focus of its handle.
    const active = scroll.current?.ownerDocument.activeElement;
    if (result.keyboard && (!active || active.tagName === 'BODY')) headerOf(result.id)?.querySelector<HTMLElement>('[data-grid-move]')?.focus();
  });
  // A column that disappears can no longer end its move.
  const lost = !!move && (!enabled || indexOf(move.id) < 0 || move.to >= columns.length);
  React.useEffect(() => { if (lost) { press.current = null; setMove(null); } }, [lost]);

  /** Marks the position under the pointer: after every column whose center it has passed. */
  const follow = () => {
    const start = press.current;
    if (!start || indexOf(start.id) < 0) return;
    const rtl = !!scroll.current && isRtl(scroll.current);
    const [first, others] = sameEdge(start.id);
    point(start.id, first + others.filter(column => {
      const center = centerOf(column.id, rtl);
      return column.id !== start.id && center !== undefined && (start.x > center) !== rtl;
    }).length, false);
  };
  // Handlers of the document and of animation frames see the latest render.
  const latest = React.useRef({follow, cancel});
  React.useEffect(() => { latest.current = {follow, cancel}; });
  const dragging = !!move && !move.keyboard;
  React.useEffect(() => {
    const element = scroll.current, view = element?.ownerDocument.defaultView;
    if (!dragging || !element || !view) return;
    let frame = 0;
    const step = () => {
      const box = element.getBoundingClientRect(), x = press.current?.x ?? box.left + box.width / 2, before = element.scrollLeft;
      if (x < box.left + scrollEdge) element.scrollLeft -= 8;
      else if (x > box.right - scrollEdge) element.scrollLeft += 8;
      if (element.scrollLeft !== before) latest.current.follow();
      frame = view.requestAnimationFrame(step);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // A dialog around the grid stays open.
      event.preventDefault();
      event.stopPropagation();
      ignoreClick.current = true;
      latest.current.cancel();
    };
    frame = view.requestAnimationFrame(step);
    view.addEventListener('keydown', escape, true);
    return () => { view.cancelAnimationFrame(frame); view.removeEventListener('keydown', escape, true); };
  }, [dragging, scroll]);

  if (!enabled) return undefined;
  return {
    message,
    /** The column that is being moved. */
    movingId: move?.id,
    headerProps: (column: DataGridColumn<T>, index: number): React.ThHTMLAttributes<HTMLTableCellElement> => {
      const from = move ? indexOf(move.id) : -1;
      return {
        ...{'data-grid-column':column.id, 'data-moving':move?.id === column.id || undefined, 'data-drop':move?.to === index && from !== index ? index > from ? 'after' : 'before' : undefined},
        onPointerDown: event => {
          const target = event.target as Element;
          ignoreClick.current = false;
          // Touch scrolls the table from the header, so it moves columns by the handle only.
          if (event.button === 0 && !target.closest('.idsDataGrid-resize, .idsDataGrid-menu') && (event.pointerType !== 'touch' || target.closest('[data-grid-move]'))) {
            press.current = {id:column.id, pointer:event.pointerId, startX:event.clientX, x:event.clientX, moving:false};
          }
        },
        onPointerMove: event => {
          const start = press.current;
          if (start?.pointer !== event.pointerId) return;
          start.x = event.clientX;
          if (!start.moving) {
            if (Math.abs(start.x - start.startX) < dragThreshold) return;
            start.moving = true;
            event.currentTarget.setPointerCapture?.(event.pointerId);
          }
          follow();
        },
        onPointerUp: () => {
          if (press.current?.moving) { ignoreClick.current = true; drop(); }
          press.current = null;
          // The click of this press follows at once. A later one comes from the keyboard.
          if (ignoreClick.current) setTimeout(() => { ignoreClick.current = false; });
        },
        onPointerCancel: () => { if (press.current?.moving) cancel(); press.current = null; },
        // A touched handle loses its implicit capture when the header takes over.
        onLostPointerCapture: event => { if (event.target === event.currentTarget && press.current?.moving) cancel(); },
        // The click that ends a drag must not sort the column.
        onClickCapture: event => { if (ignoreClick.current) { event.preventDefault(); event.stopPropagation(); } },
      };
    },
    /** Picks the column up and drops it with a press, so assistive technology can do the same. */
    handle: (column: DataGridColumn<T>, index: number, helpId: string) => {
      const held = !!move?.keyboard && move.id === column.id;
      return <button type="button" className="idsDataGrid-move" data-grid-move="true" aria-label={text.moveColumn(column.header)} aria-describedby={helpId} aria-pressed={held}
        onClick={event => { event.currentTarget.focus(); if (held) drop(); else point(column.id, index, true); }}
        onBlur={() => { if (held) cancel(); }}
        onKeyDown={event => {
          const {key} = event;
          // Holding Enter would pick up and drop again and again.
          if (key === 'Enter' && event.repeat) { event.preventDefault(); return; }
          if (!held || !['Escape', 'ArrowLeft', 'ArrowRight'].includes(key)) return;
          event.preventDefault();
          event.stopPropagation();
          if (key === 'Escape') { cancel(); return; }
          const [first, {length}] = sameEdge(column.id);
          point(column.id, Math.max(first, Math.min(first + length - 1, move.to + ((key === 'ArrowRight') === isRtl(event.currentTarget) ? -1 : 1))), true);
        }}><DragHandleIcon /></button>;
    },
  };
}

export type DataGridColumnMove<T> = NonNullable<ReturnType<typeof useDataGridColumnMove<T>>>;
