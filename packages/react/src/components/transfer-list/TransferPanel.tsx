import * as React from "react";
import { inertProps } from "../../shared/inert";
import { searchKey } from "../../shared/search-key";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useSearchText } from "../../shared/use-search-text";
import { useTypeahead } from "../../shared/use-typeahead";
import { useGroupMessages } from "../locale/locale-context";
import { enMessages, koMessages } from "../locale/transfer-list-messages";
import { Checkbox } from "../selection";
import { TextField } from "../text-field/TextField";
import type { TransferListClassNames, TransferListItem } from "./TransferList";

export type TransferSide = "source" | "target";

/** The item arrow keys start from. The index takes over once the value leaves the list. */
export interface ActiveItem {
  value: string | null;
  index: number;
}

export const activeIndexOf = (
  shown: readonly TransferListItem[],
  active: ActiveItem
) => {
  const index = shown.findIndex((item) => item.value === active.value);
  return index >= 0 ? index : Math.min(active.index, shown.length - 1);
};

/**
 * Search text of one list. Results follow `needle`, which waits while an input
 * method composes a letter no label can match yet.
 */
export function useListSearch(onNeedleChange: () => void) {
  const [query, setQuery] = React.useState("");
  const text = useSearchText(query);
  const change = (next: string, results: string) => {
    setQuery(next);
    if (searchKey(results) !== searchKey(text.text)) onNeedleChange();
  };
  return {
    query,
    needle: searchKey(text.text),
    clear: () => {
      text.release();
      setQuery("");
    },
    inputProps: {
      value: query,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        change(event.target.value, text.read(event)),
      onCompositionEnd: (event: React.CompositionEvent<HTMLInputElement>) => {
        text.release();
        change(event.currentTarget.value, event.currentTarget.value);
      },
    },
  };
}

interface TransferPanelProps {
  id: string;
  side: TransferSide;
  title: string;
  /** Every item on this side, and the ones the search leaves. */
  items: readonly TransferListItem[];
  shown: readonly TransferListItem[];
  checked: ReadonlySet<string>;
  active: ActiveItem;
  search: ReturnType<typeof useListSearch>;
  searchable: boolean;
  disabled: boolean;
  readOnly: boolean;
  /** Description ids added to the list, such as the error. */
  describedBy?: string;
  /** Shown after the counts below the list. */
  note?: string;
  classNames?: TransferListClassNames;
  /** Buttons at the end of the heading. */
  tools?: React.ReactNode;
  listRef: React.RefObject<HTMLDivElement | null>;
  onActiveChange: (active: ActiveItem) => void;
  onCheckedChange: (checked: ReadonlySet<string>) => void;
  /** Moves the checked items, or the current one when nothing is checked. */
  onMove: (current: TransferListItem | undefined) => void;
  /** Moves the same items one step within the target list. */
  onReorder?: (current: TransferListItem | undefined, step: -1 | 1) => void;
}

/** One of the two lists: heading, search, a multi-select listbox and its counts. */
export function TransferPanel({
  id,
  side,
  title,
  items,
  shown,
  checked,
  active,
  search,
  searchable,
  disabled,
  readOnly,
  describedBy,
  note,
  classNames,
  tools,
  listRef,
  onActiveChange,
  onCheckedChange,
  onMove,
  onReorder,
}: TransferPanelProps) {
  const text = useGroupMessages("transferList", koMessages, enMessages);
  const filtering = search.needle !== "";
  const typeahead = useTypeahead();
  // A fieldset around the component disables its buttons but not the list itself.
  const isLocked = () =>
    disabled || readOnly || !!listRef.current?.closest("fieldset:disabled");
  const summaryId = `${id}-${side}-summary`;
  const optionId = (index: number) => `${id}-${side}-${index}`;
  const activeIndex = activeIndexOf(shown, active);
  const enabled = shown.filter((item) => !item.disabled);
  const checkedShown = enabled.filter((item) => checked.has(item.value)).length;
  const allChecked = enabled.length > 0 && checkedShown === enabled.length;
  const empty = shown.length === 0;

  // Keyboard moves and reordering keep the current item inside the scroll area.
  useClientLayoutEffect(() => {
    const list = listRef.current;
    const option = list?.querySelector<HTMLElement>('[data-active="true"]');
    if (!list || !option || list.ownerDocument.activeElement !== list) return;
    const area = list.getBoundingClientRect();
    const bounds = option.getBoundingClientRect();
    if (bounds.top < area.top) list.scrollTop -= area.top - bounds.top;
    else if (bounds.bottom > area.bottom)
      list.scrollTop += Math.min(
        bounds.bottom - area.bottom,
        bounds.top - area.top
      );
  }, [activeIndex, shown[activeIndex]?.value]);

  const check = (values: readonly string[], on: boolean) => {
    const next = new Set(checked);
    for (const value of values) {
      if (on) next.add(value);
      else next.delete(value);
    }
    onCheckedChange(next);
  };
  const checkAll = () =>
    check(
      enabled.map((item) => item.value),
      !allChecked
    );
  const toggle = (index: number, from?: number) => {
    const item = shown[index];
    if (!item) return;
    onActiveChange({ value: item.value, index });
    if (isLocked()) return;
    if (from !== undefined)
      check(
        shown
          .slice(Math.min(from, index), Math.max(from, index) + 1)
          .filter((entry) => !entry.disabled)
          .map((entry) => entry.value),
        true
      );
    else if (!item.disabled) check([item.value], !checked.has(item.value));
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || event.nativeEvent.isComposing) return;
    const { key, shiftKey } = event;
    const command = event.ctrlKey || event.metaKey;
    const current = shown[activeIndex];
    const step = key === "ArrowUp" ? -1 : key === "ArrowDown" ? 1 : 0;
    if (event.altKey) {
      if (!step || !onReorder) return;
      event.preventDefault();
      if (!isLocked()) onReorder(current, step);
      return;
    }
    if (command) {
      if (key.toLowerCase() !== "a" || isLocked()) return;
      event.preventDefault();
      checkAll();
      return;
    }
    const next =
      key === "Home"
        ? 0
        : key === "End"
        ? shown.length - 1
        : step
        ? Math.max(0, Math.min(shown.length - 1, activeIndex + step))
        : typeahead.accepts(event)
        ? typeahead.find(
            event,
            shown.map((item) => item.label),
            activeIndex
          )
        : null;
    if (next !== null) {
      event.preventDefault();
      if (!shown[next]) return;
      if (shiftKey && (step || key === "Home" || key === "End"))
        toggle(next, activeIndex);
      else onActiveChange({ value: shown[next].value, index: next });
    } else if (key === " ") {
      event.preventDefault();
      if (!event.repeat) toggle(activeIndex);
    } else if (key === "Enter") {
      event.preventDefault();
      if (!event.repeat && !isLocked()) onMove(current);
    }
  };

  return (
    <div className="idsTransferList-panel" data-side={side}>
      <div className="idsTransferList-heading">
        {readOnly ? (
          <span className="idsTransferList-title">{title}</span>
        ) : (
          // No form owner: a native reset must not change what React shows, and
          // the box is never submitted.
          <Checkbox
            className="idsTransferList-title"
            form=""
            label={title}
            aria-label={text.checkAll(title, filtering)}
            checked={allChecked}
            indeterminate={checkedShown > 0 && !allChecked}
            disabled={disabled || enabled.length === 0}
            onChange={checkAll}
          />
        )}
        {tools}
      </div>
      {searchable && (
        <TextField
          form=""
          type="search"
          label={text.search(title)}
          hideLabel
          placeholder={text.searchPlaceholder}
          autoComplete="off"
          disabled={disabled}
          {...search.inputProps}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown" || event.nativeEvent.isComposing)
              return;
            event.preventDefault();
            listRef.current?.focus();
          }}
        />
      )}
      <div
        ref={listRef}
        id={`${id}-${side}`}
        // A listbox needs an option, so an empty list is a named group with a message.
        role={empty ? "group" : "listbox"}
        aria-label={title}
        aria-multiselectable={empty || readOnly ? undefined : true}
        aria-readonly={(!empty && readOnly) || undefined}
        aria-disabled={disabled || undefined}
        aria-describedby={
          [summaryId, describedBy].filter(Boolean).join(" ") || undefined
        }
        aria-activedescendant={
          empty || disabled ? undefined : optionId(activeIndex)
        }
        // A disabled list still scrolls, so the keyboard has to reach it.
        tabIndex={0}
        className={`idsTransferList-list${
          classNames?.list ? ` ${classNames.list}` : ""
        }`}
        onKeyDown={onKeyDown}
      >
        {empty ? (
          <p className="idsTransferList-empty">
            {filtering
              ? text.noResults
              : side === "source"
              ? text.emptySource
              : text.emptyTarget}
          </p>
        ) : (
          shown.map((item, index) => {
            const selected = checked.has(item.value);
            return (
              <div
                key={item.value}
                id={optionId(index)}
                role="option"
                aria-selected={readOnly ? undefined : selected}
                aria-disabled={disabled || item.disabled || undefined}
                data-active={index === activeIndex || undefined}
                className={`idsTransferList-item${
                  classNames?.item ? ` ${classNames.item}` : ""
                }`}
                onClick={(event) => {
                  if (!disabled)
                    toggle(index, event.shiftKey ? activeIndex : undefined);
                }}
              >
                {!readOnly && (
                  <Checkbox
                    size="sm"
                    label={null}
                    checked={selected}
                    disabled={disabled || item.disabled}
                    readOnly
                    tabIndex={-1}
                    aria-hidden="true"
                    {...inertProps}
                    form=""
                    data-ids-mark-only="true"
                    className="idsTransferList-check"
                  />
                )}
                <span className="idsTransferList-text">
                  <span className="idsTransferList-label">{item.label}</span>
                  {item.description && (
                    <span className="idsTransferList-description">
                      {item.description}
                    </span>
                  )}
                </span>
              </div>
            );
          })
        )}
      </div>
      <p id={summaryId} className="idsTransferList-summary">
        {text.summary({
          total: items.length,
          shown: filtering ? shown.length : undefined,
          checked: checked.size,
          hidden: checked.size - checkedShown,
        })}
        {note && ` ${note}`}
      </p>
    </div>
  );
}
