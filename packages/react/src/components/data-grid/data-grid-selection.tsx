import * as React from 'react';
import { Button } from '../button/Button';
import type { DataGridMessages } from '../locale/messages';
import { Checkbox } from '../selection';
import { selectableDataGridRowIds } from './data-grid-rows';

/** The checkbox that selects every row: in the table header, or above the cards. */
const selectAllControl = ':is(thead, .idsDataGrid-cardBar) input[type="checkbox"]:not(:disabled)';
/** A control inside a row that handles its own press instead of selecting the row. */
const isRowControl = (target: Element) => !!target.closest('button,a[href],input,select,textarea,label,summary,[role="button"],[role="link"],[role="checkbox"],[role="combobox"],[role="switch"],[role="slider"],[role="spinbutton"],[contenteditable]:not([contenteditable="false"]),[data-grid-ignore-row-click]');

interface SelectionOptions<T> {
  rows: readonly T[];
  /** Rows of every page that match the criteria. */
  filteredRows: readonly T[];
  /** Rows of the current page. */
  shownRows: readonly T[];
  /** Rows of the current page in the order they are listed, without the ones in collapsed groups. */
  listedRows: readonly T[];
  getRowId: (row: T) => string;
  isRowSelectable?: (row: T) => boolean;
  selected: readonly string[];
  setSelected: (ids: readonly string[]) => void;
  selectable: boolean;
  selectOnRowClick: boolean;
  /** Offers to extend a selected page to every page of the result. */
  offersResults: boolean;
  /** Rows are one page of the server, so selected IDs outside them are kept unchecked. */
  remote: boolean;
  /** Rows are split into pages, so the header checkbox selects one page. */
  paginated: boolean;
  cards: boolean;
  blocked: boolean;
  rowLabel: (row: T) => string;
  toolbarSize: 'sm' | 'md' | 'lg';
  text: Required<DataGridMessages>;
}

/**
 * Selected row IDs, how the page, the result and a Shift range change them, and the checkboxes
 * and messages that the table and the cards show for them.
 */
export function useDataGridSelection<T>(
  root: React.RefObject<HTMLDivElement | null>,
  {rows, filteredRows, shownRows, listedRows, getRowId, rowLabel, isRowSelectable, selected, setSelected, selectable, selectOnRowClick, offersResults, remote, paginated, cards, blocked, toolbarSize, text}: SelectionOptions<T>,
) {
  const selectedSet = React.useMemo(() => {
    const valid = new Set(selectableDataGridRowIds(rows, getRowId, isRowSelectable));
    const known = remote && new Set(rows.map(getRowId));
    return new Set(selected.filter(value => valid.has(value) || (known && !known.has(value))));
  }, [selected, remote, rows, isRowSelectable, getRowId]);
  const selectableIds = React.useMemo(() => selectableDataGridRowIds(shownRows, getRowId, isRowSelectable), [shownRows, isRowSelectable, getRowId]);
  const selectedOnPage = React.useMemo(() => selectableIds.filter(value => selectedSet.has(value)).length, [selectableIds, selectedSet]);
  const allOnPage = selectableIds.length > 0 && selectedOnPage === selectableIds.length;
  // Every selectable matching row, including rows on other pages or outside a virtual window.
  const resultSelectableIds = React.useMemo(() => offersResults ? selectableDataGridRowIds(filteredRows, getRowId, isRowSelectable) : [], [offersResults, filteredRows, isRowSelectable, getRowId]);
  const selectedInResults = React.useMemo(() => resultSelectableIds.filter(value => selectedSet.has(value)).length, [resultSelectableIds, selectedSet]);
  const allResultsSelected = resultSelectableIds.length > 0 && selectedInResults === resultSelectableIds.length;

  // The row a Shift range starts from. Selecting many rows at once leaves no row to start from.
  const lastToggled = React.useRef<string | null>(null);
  const selectMany = (values: string[]) => {
    lastToggled.current = null;
    setSelected(values);
  };
  // With Shift, the selectable rows from the last toggled one take the state of this row too.
  const toggleRow = (rowId: string, range: boolean) => {
    const next = new Set(selectedSet), select = !next.has(rowId);
    // Rows that a collapsed group hides are never changed by a range drawn across it.
    const listed = !range ? [] : listedRows === shownRows ? selectableIds : selectableDataGridRowIds(listedRows, getRowId, isRowSelectable);
    const from = listed.findIndex(value => value === lastToggled.current), to = listed.indexOf(rowId);
    for (const value of from < 0 ? [rowId] : listed.slice(Math.min(from, to), Math.max(from, to) + 1)) {
      if (select) next.add(value); else next.delete(value);
    }
    lastToggled.current = rowId;
    setSelected([...next]);
  };
  const togglePage = () => {
    const next = new Set(selectedSet);
    for (const rowId of selectableIds) { if (allOnPage) next.delete(rowId); else next.add(rowId); }
    selectMany([...next]);
  };
  // Adds or removes only the current result; selections outside it remain untouched.
  const toggleResults = () => {
    if (!allResultsSelected) { selectMany([...new Set([...selectedSet, ...resultSelectableIds])]); return; }
    const results = new Set(resultSelectableIds);
    selectMany([...selectedSet].filter(value => !results.has(value)));
    root.current?.querySelector<HTMLElement>(selectAllControl)?.focus({preventScroll:true});
  };
  const clearSelection = () => {
    selectMany([]);
    const target = root.current?.querySelector<HTMLElement>(selectAllControl)
      || root.current?.querySelector<HTMLElement>('.idsDataGrid-search input') || root.current;
    target?.focus({preventScroll:true});
  };

  /** Selection by pressing the row itself, in the table and on a card. */
  const rowProps = (row: T) => {
    const rowId = getRowId(row);
    const rowClickable = selectable && selectOnRowClick && (!isRowSelectable || isRowSelectable(row));
    return {
      'data-grid-row-id': rowId,
      onDoubleClick: (event: React.MouseEvent<HTMLElement>) => {
        const target = event.target as Element;
        if (event.defaultPrevented || event.button !== 0 || isRowControl(target) ||
            target.closest('[data-grid-row-id]') !== event.currentTarget) return;
        const cell = target.closest('.idsDataGrid-cellContent, td[data-grid-column-id]');
        cell?.querySelector<HTMLButtonElement>(':scope > [data-grid-edit], :scope > .idsDataGrid-cellContent > [data-grid-edit]')?.click();
      },
      'data-selected': selectable && selectedSet.has(rowId) || undefined, 'data-row-selectable': rowClickable || undefined,
      onMouseDown: selectable ? (event: React.MouseEvent<HTMLElement>) => {
        // Shift+press would extend the text selection over the rows the click is about to select.
        const target = event.target as Element;
        if (!event.shiftKey || !target.closest('.idsDataGrid-selectCell, .idsDataGrid-cardSelect') && (!rowClickable || isRowControl(target))) return;
        event.preventDefault();
        event.currentTarget.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus({preventScroll:true});
      } : undefined,
      onClick: rowClickable ? (event: React.MouseEvent<HTMLElement>) => {
        if (event.defaultPrevented || event.button !== 0) return;
        if (isRowControl(event.target as Element)) return;
        const selection = event.currentTarget.ownerDocument.defaultView?.getSelection();
        if (!event.shiftKey && selection && !selection.isCollapsed && (event.currentTarget.contains(selection.anchorNode) || event.currentTarget.contains(selection.focusNode))) return;
        toggleRow(rowId, event.shiftKey);
        event.currentTarget.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus({preventScroll:true});
      } : undefined,
    };
  };

  const allLabel = paginated ? text.selectPage : text.selectResults;
  const total = resultSelectableIds.length, elsewhere = selectedSet.size - selectedOnPage;
  return {
    selectedSet, selectedOnPage, clearSelection, rowProps,
    checkbox: (row: T) => {
      const rowId = getRowId(row);
      return <Checkbox data-ids-mark-only="true" label={<span className="idsDataGrid-visuallyHidden">{text.selectRow(rowLabel(row))}</span>} checked={selectedSet.has(rowId)} disabled={!!isRowSelectable && !isRowSelectable(row)} onChange={event => toggleRow(rowId, (event.nativeEvent as MouseEvent).shiftKey)} />;
    },
    selectAll: selectable && <Checkbox data-ids-mark-only={!cards || undefined} label={cards ? allLabel : <span className="idsDataGrid-visuallyHidden">{allLabel}</span>} checked={allOnPage} indeterminate={selectedOnPage > 0 && !allOnPage} disabled={blocked || !selectableIds.length} onChange={togglePage} />,
    /** Says whether the page or the whole result is selected, and extends one to the other. */
    scope: remote ? selectable && selectedSet.size > 0 && <div className="idsDataGrid-selectionScope" role="group" aria-label={text.selectionScope}>
      <p aria-live="polite">{blocked ? text.selectedCount(selectedSet.size) : elsewhere > 0 ? text.selectedElsewhere(selectedOnPage, elsewhere) : text.pageSelected(selectedOnPage)}</p>
    </div> : total > selectableIds.length && (allOnPage || allResultsSelected) && <div className="idsDataGrid-selectionScope" role="group" aria-label={text.selectionScope}>
      <p aria-live="polite">{allResultsSelected ? text.allResultsSelected(total) : selectedInResults > selectedOnPage ? text.someResultsSelected(total, selectedInResults) : text.pageSelected(selectedOnPage)}</p>
      <Button variant="ghost" size={toolbarSize} onClick={toggleResults}>{allResultsSelected ? text.clearResultSelection : text.selectAllResults(total)}</Button>
    </div>,
  };
}
