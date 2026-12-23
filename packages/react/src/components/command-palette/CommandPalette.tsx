import * as React from "react";
import { cva } from "class-variance-authority";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { Icon } from "../icon/Icon";
import { useLocale } from "../locale/LocaleProvider";
import { TextField } from "../text-field/TextField";

export interface CommandPaletteItem {
  /** Stable and unique across all groups. */
  id: string;
  label: string;
  group?: string;
  description?: string;
  icon?: React.ReactNode;
  keywords?: readonly string[];
}

export interface CommandPaletteProps extends FocusWithinProps {
  label: string;
  items: readonly CommandPaletteItem[];
  onSelect: (item: CommandPaletteItem) => void;
  placeholder?: string;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** Set to false if the caller has already filtered the items. */
  filter?: boolean;
  emptyText?: string;
  /**
   * 검색 입력의 id입니다. data-* 속성도 검색 입력에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
  className?: string;
}

const palette = cva("idsCommandPalette-root");
const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, "");

function groupResults(items: readonly CommandPaletteItem[], needle: string) {
  const groups = new Map<string, CommandPaletteItem[]>();
  for (const item of items) {
    const group = item.group ?? "";
    if (needle && ![item.label, group, item.description, ...(item.keywords ?? [])]
      .some((text) => text && normalize(text).includes(needle))) continue;
    const rows = groups.get(group);
    if (rows) rows.push(item);
    else groups.set(group, [item]);
  }
  return groups;
}

/** Inline command search. The caller owns dialog state, shortcuts and actions. */
export const CommandPalette = React.forwardRef<HTMLInputElement, CommandPaletteProps>(
  function CommandPalette({
    label, items, onSelect, placeholder, query, defaultQuery = "", onQueryChange,
    filter = true, emptyText, id, className, onFocus, onBlur, ...rest
  }, ref) {
    const { messages } = useLocale();
    const [text, setText] = useValue(query, defaultQuery, onQueryChange);
    const [cursor, setCursor] = React.useState<{ query: string; id: string }>();
    const input = React.useRef<HTMLInputElement>(null);
    const list = React.useRef<HTMLDivElement>(null);
    const selected = React.useRef<HTMLDivElement>(null);
    const listId = React.useId();
    const visit = focusWithin({ onFocus, onBlur });
    React.useImperativeHandle(ref, () => input.current!, []);

    const groups = groupResults(items, filter ? normalize(text) : "");
    // Keyboard order follows the rendered groups, even for interleaved input.
    const rows = Array.from(groups.values()).flat();
    const index = cursor?.query === text
      ? Math.max(0, rows.findIndex((row) => row.id === cursor.id))
      : 0;
    const current = rows[index];
    const optionId = (item: CommandPaletteItem) => listId + "-" + encodeURIComponent(item.id);

    useClientLayoutEffect(() => {
      const box = list.current;
      const row = selected.current;
      if (!box || !row) return;
      // Only scroll the list, never the host document or its dialog.
      const bounds = box.getBoundingClientRect();
      const item = row.getBoundingClientRect();
      if (!index) box.scrollTop = 0;
      else if (item.top < bounds.top) box.scrollTop += item.top - bounds.top;
      else if (item.bottom > bounds.bottom) box.scrollTop += item.bottom - bounds.bottom;
    }, [text, current?.id, index]);

    function handleKey(event: React.KeyboardEvent<HTMLInputElement>) {
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      if (event.key === "Enter") {
        event.preventDefault();
        if (current && !event.repeat) onSelect(current);
      } else if (current && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        event.preventDefault();
        const delta = event.key === "ArrowDown" ? 1 : -1;
        const next = rows[(index + delta + rows.length) % rows.length];
        setCursor({ query: text, id: next.id });
      }
    }

    return (
      <div className={palette({ className })} {...visit}>
        <TextField
          {...dataAttributes(rest)}
          ref={input}
          id={id}
          label={label}
          hideLabel
          prefix={<Icon name="search" />}
          prefixDecorative
          placeholder={placeholder ?? label}
          autoComplete="off"
          clearable
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={current ? optionId(current) : undefined}
          value={text}
          onChange={(event) => {
            setCursor(undefined);
            setText(event.target.value);
          }}
          onKeyDown={handleKey}
        />
        <div ref={list} id={listId} className="idsCommandPalette-list"
          role="listbox" aria-label={label}>
          {Array.from(groups, ([group, results]) => (
            <div key={group} role={group ? "group" : undefined} aria-label={group || undefined}>
              {group && <div className="idsCommandPalette-group" aria-hidden="true">{group}</div>}
              {results.map((row) => {
                const active = row === current;
                return (
                  <div
                    key={row.id}
                    ref={active ? selected : undefined}
                    className="idsCommandPalette-option"
                    role="option"
                    id={optionId(row)}
                    aria-selected={active}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      input.current?.focus({ preventScroll: true });
                      onSelect(row);
                    }}
                  >
                    {row.icon && <span aria-hidden="true">{row.icon}</span>}
                    <span>{row.label}</span>
                    {row.description && <span className="idsCommandPalette-description">{row.description}</span>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {!current && <div className="idsCommandPalette-empty" role="status">
          {emptyText ?? messages.select.noResults}
        </div>}
      </div>
    );
  }
);
