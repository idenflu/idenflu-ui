import * as React from "react";
import { cva } from "class-variance-authority";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { searchKey } from "../../shared/search-key";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { SearchIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";
import { TextField } from "../text-field/TextField";

export interface CommandPaletteItem {
  /**
   * 모든 그룹에서 고유한 식별자입니다. 검색 결과가 바뀌어도 같은 항목에는 같은 값을
   * 사용합니다.
   */
  id: string;
  /** 화면에 표시하고 검색하는 항목 이름입니다. */
  label: string;
  /**
   * 그룹 제목입니다. 같은 값의 항목을 모아 표시하며 검색에도 사용합니다. 생략하면 제목 없이
   * 표시합니다.
   * @defaultValue undefined
   */
  group?: string;
  /**
   * 이름 뒤에 표시하는 보조 문구입니다. 검색에도 사용합니다.
   * @defaultValue undefined
   */
  description?: string;
  /**
   * 이름 앞의 장식 아이콘입니다. 버튼이나 링크는 넣지 않습니다.
   * @defaultValue undefined
   */
  icon?: React.ReactNode;
  /**
   * 화면에 표시하지 않고 검색에만 사용하는 단어입니다.
   * @defaultValue undefined
   */
  keywords?: readonly string[];
}

export interface CommandPaletteClassNames {
  /** 검색 결과의 각 항목입니다. */
  option?: string;
  /** 항목에 지정한 보조 문구입니다. */
  description?: string;
}

export interface CommandPaletteProps extends FocusWithinProps {
  /** 검색 입력과 결과 목록의 접근 가능한 이름입니다. */
  label: string;
  /** 실행할 수 있는 항목입니다. 그룹은 처음 나온 순서대로 표시합니다. */
  items: readonly CommandPaletteItem[];
  /**
   * 항목을 클릭하거나 Enter로 실행하면 호출합니다. 창 닫기와 검색어 초기화는 앱에서
   * 처리합니다.
   */
  onSelect: (item: CommandPaletteItem) => void;
  /**
   * 검색어가 없을 때 입력에 표시할 문구입니다.
   * @defaultValue label
   */
  placeholder?: string;
  /**
   * 앱이 관리하는 검색어입니다. onQueryChange와 함께 사용합니다.
   * @defaultValue undefined
   */
  query?: string;
  /**
   * query를 생략했을 때의 처음 검색어입니다.
   * @defaultValue ''
   */
  defaultQuery?: string;
  /**
   * 입력하거나 지우기 버튼을 누르면 바뀐 검색어를 전달합니다.
   * @defaultValue undefined
   */
  onQueryChange?: (query: string) => void;
  /**
   * 공백과 대소문자를 무시하고 부분 일치로 찾습니다. 앱이 이미 검색한 결과를 전달할 때는
   * false로 지정합니다.
   * @defaultValue true
   */
  filter?: boolean;
  /**
   * 결과가 없을 때 표시하고 보조 기술에도 알리는 문구입니다.
   * @defaultValue LocaleProvider의 select.noResults 문구
   */
  emptyText?: string;
  /**
   * 검색 입력의 id입니다. data-* 속성도 검색 입력에 전달합니다.
   * @defaultValue 자동 생성 ID
   */
  id?: string;
  /**
   * 입력과 목록을 감싼 바깥 요소에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 검색 결과 항목과 보조 문구에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  classNames?: CommandPaletteClassNames;
}

const palette = cva("idsCommandPalette-root");

function groupResults(items: readonly CommandPaletteItem[], needle: string) {
  const groups = new Map<string, CommandPaletteItem[]>();
  for (const item of items) {
    const group = item.group ?? "";
    if (needle && ![item.label, group, item.description, ...(item.keywords ?? [])]
      .some((text) => text && searchKey(text).includes(needle))) continue;
    const rows = groups.get(group);
    if (rows) rows.push(item);
    else groups.set(group, [item]);
  }
  return groups;
}

/** 명령을 찾아 실행하는 검색 목록입니다. 창, 단축키와 실행할 동작은 앱에서 관리합니다. */
export const CommandPalette = React.forwardRef<HTMLInputElement, CommandPaletteProps>(
  function CommandPalette({
    label, items, onSelect, placeholder, query, defaultQuery = "", onQueryChange,
    filter = true, emptyText, id, className, classNames, onFocus, onBlur, ...rest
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

    const groups = groupResults(items, filter ? searchKey(text) : "");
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
          prefix={<SearchIcon />}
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
                    className={`idsCommandPalette-option${classNames?.option ? ` ${classNames.option}` : ""}`}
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
                    {row.description && <span className={`idsCommandPalette-description${classNames?.description ? ` ${classNames.description}` : ""}`}>{row.description}</span>}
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
