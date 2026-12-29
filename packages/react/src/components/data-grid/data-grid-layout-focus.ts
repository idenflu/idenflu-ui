import * as React from 'react';

/** Everything that can hold focus, except the Tab stop of a cut value, which cards do not have. */
const controls = ':is(a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]):not(.idsDataGrid-truncatedValue)';
const rows = '[data-grid-row-id]';
const values = '[data-grid-column-id]';
const filters = `:is(.idsDataGrid-filterRow, .idsDataGrid-cardFilters) ${values}`;

const all = (area: Element | null | undefined, selector: string) => [...(area?.querySelectorAll<HTMLElement>(selector) ?? [])];
const tabStops = (area: Element | null | undefined) => all(area, controls).filter(element => element.tabIndex >= 0);

/** The outermost match inside the grid, so a grid in a cell belongs to the row that shows it. */
function outermost(root: HTMLElement, element: Element, selector: string) {
  let match: HTMLElement | null = null;
  for (let next = element.closest<HTMLElement>(selector); next && next !== root && root.contains(next); next = next.parentElement?.closest<HTMLElement>(selector) ?? null) match = next;
  return match;
}

/**
 * The controls that can take over from the focused one, best first. The place of the old control
 * is read now; the returned function looks up the new ones once the other layout is in the document.
 */
function findSuccessors(root: HTMLElement, lost: HTMLElement): () => HTMLElement[] {
  /** The same control in another copy of its area. An item of a closed popup leads back to its trigger. */
  const same = (area: HTMLElement | null) => {
    const index = area ? all(area, controls).indexOf(lost) : -1;
    return (copy: HTMLElement | undefined) => {
      const found = all(copy, controls);
      return [...found.slice(0, index + 1).reverse(), ...found.slice(index + 1)].filter(element => element === found[index] || element.tabIndex >= 0);
    };
  };
  const row = outermost(root, lost, rows);
  if (row) {
    const id = row.dataset.gridRowId, value = outermost(root, lost, values), column = value?.dataset.gridColumnId;
    const sameValue = same(value);
    return () => {
      const next = all(root, rows).find(element => element.dataset.gridRowId === id && outermost(root, element, rows) === element);
      return [...value ? sameValue(all(next, values).find(element => element.dataset.gridColumnId === column)) : [], ...tabStops(next)];
    };
  }
  // The inputs of the header row, the summary of their criteria and the button that opens them above the cards.
  const filter = lost.closest<HTMLElement>(filters), chip = lost.closest<HTMLElement>('[data-ids-remove-filter]');
  if (filter || chip || lost.closest('[data-grid-filters]')) {
    const column = (filter ?? chip)?.dataset.gridColumnId, sameFilter = same(filter);
    return () => {
      const next = all(root, filters);
      return [...sameFilter(next.find(element => element.dataset.gridColumnId === column)), ...all(root, '[data-grid-filters]'), ...next.flatMap(tabStops)];
    };
  }
  const tool = lost.closest<HTMLElement>('[data-grid-export]')?.dataset.gridExport;
  if (tool) return () => [...all(root, `[data-grid-export="${tool}"]`), ...all(root, `[data-grid-export^="${tool.split(':')[0]}"]`), ...all(root, '[data-grid-export]')];
  const state = lost.closest<HTMLElement>('.idsDataGrid-state');
  if (state) {
    const sameAction = same(state);
    return () => sameAction(all(root, '.idsDataGrid-state')[0]);
  }
  if (lost.matches(':is(thead, .idsDataGrid-cardBar) input[type="checkbox"]')) return () => all(root, ':is(thead, .idsDataGrid-cardBar) input[type="checkbox"]');
  // Cards sort with one field, so the header of the sorted column answers for it.
  if (lost.closest('thead, .idsDataGrid-cardSort')) return () => [
    ...all(root, ':is([aria-sort="ascending"], [aria-sort="descending"]) .idsDataGrid-sort'), ...all(root, '.idsDataGrid-sort'),
    ...all(root, '.idsDataGrid-cardSort').flatMap(tabStops),
  ];
  return () => [];
}

/** Reads the focused control before the commit and returns what moves its focus afterwards. */
function captureFocus(root: HTMLElement | null, scroll: HTMLElement | null, leaveRow: () => void) {
  const lost = root?.ownerDocument.activeElement as HTMLElement | null | undefined;
  // The end of an edit returns focus to its edit button by itself.
  if (!root || !lost || lost === root || !root.contains(lost) || lost.closest('.idsDataGrid-editor')) return null;
  const { ownerDocument: document } = root;
  const successors = findSuccessors(root, lost);
  // Someone who scrolled away after a press keeps the place they are reading.
  const preventScroll = !lost.matches(':focus-visible');
  const caret = lost.matches('input, textarea') ? [(lost as HTMLInputElement).selectionStart, (lost as HTMLInputElement).selectionEnd] : [];
  return () => {
    if (lost.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
    // A disabled or hidden control refuses the focus, so the next one is tried.
    const next = successors().find(element => {
      element.focus({ preventScroll });
      return document.activeElement === element;
    });
    if (!next) scroll?.focus({ preventScroll });
    else if (caret[0] != null && next.matches('input, textarea') && (next as HTMLInputElement).selectionStart != null) (next as HTMLInputElement).setSelectionRange(caret[0], caret[1]);
    if (!next?.closest(rows)) leaveRow();
  };
}

interface LayoutFocusProps {
  /** Changes when controls move to another part of the document. */
  layout: string;
  /** Changes when only the export buttons turn into one menu or back, as a selection starts or ends. */
  exportLayout: boolean;
  rootRef: React.RefObject<HTMLDivElement | null>;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  /** Focus is no longer in a row. */
  leaveRow: () => void;
}

/**
 * Keeps focus in the grid when its width switches between the table and the cards, or between
 * export buttons and their menu. React builds the other layout from new elements, which would leave
 * focus on the document body. Focus outside the grid is never touched. It must be the last child of
 * the grid, and a class because no hook runs before React removes the old elements.
 */
export class DataGridLayoutFocus extends React.Component<LayoutFocusProps, object, (() => void) | null> {
  getSnapshotBeforeUpdate(previous: LayoutFocusProps) {
    const { layout, exportLayout, rootRef, scrollRef, leaveRow } = this.props;
    // The other controls of a selection move their focus themselves.
    const moved = previous.layout !== layout || (previous.exportLayout !== exportLayout
      && !!rootRef.current?.ownerDocument.activeElement?.closest('[data-grid-export]'));
    return !moved ? null : captureFocus(rootRef.current, scrollRef.current, leaveRow);
  }

  componentDidUpdate(_props: LayoutFocusProps, _state: object, restore: (() => void) | null) {
    restore?.();
  }

  render() {
    return null;
  }
}
