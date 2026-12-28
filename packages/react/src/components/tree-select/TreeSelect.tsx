import * as React from "react";
import { selectClasses, selectSlots } from "../select/select-styles";
import { useInheritedControlSize } from "../../shared/control-size";
import { useEscapeLayer } from "../../shared/escape-layer";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { PopupLayer } from "../../shared/PopupLayer";
import { RequiredMark } from "../../shared/RequiredMark";
import type { LabelPositionProps } from "../../shared/field-types";
import type { Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useFormReset } from "../../shared/use-form-reset";
import { useOutsidePress } from "../../shared/use-outside-press";
import { searchKey, searchRange } from "../../shared/search-key";
import { useSearchText } from "../../shared/use-search-text";
import { useValue } from "../../shared/use-value";
import { KeyboardArrowDownIcon, XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";
import { NativeSelect } from "../select/NativeSelect";
import type { SelectClassNames } from "../select/Select";
import { SelectableBranchesContext } from "../tree/selectable-branches";
import { Tree, type TreeNode } from "../tree/Tree";

/**
 * TreeSelect의 계층 항목입니다. value는 트리 전체에서 고유하고 안정적이어야 합니다.
 * 하위 항목이 있으면 펼치고 접는 가지가 되고, 없으면 선택할 수 있는 말단 항목이 됩니다.
 * 가지는 selectableParents를 켰을 때만 선택할 수 있습니다.
 */
export interface TreeSelectNode {
  /** 선택, 펼침과 폼 제출에 사용하는 값입니다. 비어 있지 않은 문자열을 사용합니다. */
  value: string;
  /** 트리와 선택한 경로에 표시하는 문구이며 검색 대상입니다. */
  label: string;
  /**
   * 말단 항목은 고를 수 없고 가지는 고르거나 펼칠 수 없습니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 하위 항목입니다. 빈 배열이면 말단 항목으로 봅니다.
   * @defaultValue undefined
   */
  children?: readonly TreeSelectNode[];
}

export interface TreeSelectProps extends FocusWithinProps, LabelPositionProps {
  /** 필드에서 고를 계층 데이터입니다. */
  items: readonly TreeSelectNode[];
  /** 필드의 이름입니다. 트리거, 팝업과 트리의 접근 가능한 이름에도 사용합니다. */
  label: string;
  /**
   * 화면에서 라벨을 숨기고 접근 가능한 이름은 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 선택한 항목의 value입니다. 지정하면 앱이 선택을 제어하며, 빈 문자열은
   * 선택하지 않은 상태입니다.
   * @defaultValue undefined
   */
  value?: string;
  /**
   * 앱이 제어하지 않을 때의 처음 선택값입니다. 폼을 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue ''
   */
  defaultValue?: string;
  /**
   * 항목을 고르면 그 value를, 선택을 지우면 빈 문자열을 한 번 전달합니다.
   * 탐색과 검색으로는 호출하지 않습니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string) => void;
  /**
   * 하위 항목이 있는 가지도 선택할 수 있게 합니다. 가지의 이름을 누르거나 Enter·Space를 누르면 선택하고,
   * 화살표 아이콘이나 좌우 방향키로 펼치고 접습니다. 가지를 골라도 하위 항목은 함께 선택하지 않습니다.
   * @defaultValue false
   */
  selectableParents?: boolean;
  /**
   * 처음 열 때 펼쳐 둘 가지의 value 목록입니다. 목록을 열면 선택한 항목의 상위 가지도
   * 함께 펼칩니다.
   * @defaultValue []
   */
  defaultExpanded?: readonly string[];
  /**
   * 트리거 버튼의 id이며 라벨과 설명을 연결하는 기준입니다.
   * @defaultValue 자동 생성
   */
  id?: string;
  /**
   * FormData에 넣을 이름입니다. 생략하면 폼에 제출하지 않습니다.
   * @defaultValue undefined
   */
  name?: string;
  /**
   * 필드를 조작할 수 없게 하고 FormData에서 제외합니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 선택을 바꿀 수 없지만 포커스할 수 있고 폼에 제출합니다.
   * @defaultValue false
   */
  readOnly?: boolean;
  /**
   * 선택이 없으면 제출을 막고 라벨 옆에 필수 표시를 추가합니다.
   * @defaultValue false
   */
  required?: boolean;
  /**
   * 필수 라벨 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다 우선하며
   * false나 null은 표시를 숨깁니다. 필수 검증에는 영향을 주지 않습니다.
   * @defaultValue LocaleProvider의 requiredMark, 없으면 현재 언어의 필수 문구
   */
  requiredMark?: React.ReactNode;
  /**
   * 선택한 값이 없을 때 표시하는 안내입니다. label을 대신하지 않습니다.
   * @defaultValue 현재 언어의 select.placeholder 문구
   */
  placeholder?: string;
  /**
   * 필드 안에 선택을 지우는 버튼을 표시합니다. 값이 없거나 disabled, readOnly이면
   * 숨깁니다.
   * @defaultValue false
   */
  clearable?: boolean;
  /**
   * 필드 아래에 표시하고 설명으로 연결하는 도움말입니다.
   * @defaultValue undefined
   */
  helperText?: React.ReactNode;
  /**
   * 필드 아래에 표시하는 외부 오류이며 내부 필수 오류보다 우선합니다. undefined,
   * null, false, 빈 문자열은 오류가 없는 것으로 봅니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
  /**
   * 트리거와 트리 항목의 높이와 여백입니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * 입력 영역의 스타일입니다. fill은 채운 배경과 얇은 하단선을 사용하고 전체 테두리는
   * 호버에서 표시합니다. 팝업의 스타일은 바꾸지 않습니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
  /**
   * 라벨, 선택 영역, 문구를 감싼 바깥 요소에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. label, trigger, popup, helperText, error 키를
   * 사용합니다.
   * @defaultValue undefined
   */
  classNames?: Omit<SelectClassNames, "option">;
  /**
   * 외부 설명의 id입니다. 내부 도움말과 오류에 이어서 연결합니다.
   * @defaultValue undefined
   */
  "aria-describedby"?: string;
  /**
   * 외부에서 지정하는 오류 상태입니다. 내부 오류가 있으면 true가 우선합니다.
   * @defaultValue undefined
   */
  "aria-invalid"?: boolean | "true" | "false";
}

const separator = "›";

interface IndexEntry {
  node: TreeSelectNode;
  ancestors: readonly TreeSelectNode[];
}

interface SearchResult {
  items: readonly TreeSelectNode[];
  /** Branches that contain a match. They open while the search lasts. */
  expanded: readonly string[];
  /** Matching values in the order the tree shows them. */
  matches: readonly string[];
}

const hasChildren = (node: TreeSelectNode) => !!node.children?.length;

function indexTree(items: readonly TreeSelectNode[]) {
  const index = new Map<string, IndexEntry>();
  const visit = (
    nodes: readonly TreeSelectNode[],
    ancestors: readonly TreeSelectNode[]
  ) => {
    for (const node of nodes) {
      if (!index.has(node.value)) index.set(node.value, { node, ancestors });
      if (hasChildren(node)) visit(node.children!, [...ancestors, node]);
    }
  };
  visit(items, []);
  return index;
}

/**
 * Keeps the matches and their ancestors. A matching branch keeps all of its children so
 * they can still be chosen. Disabled branches cannot open, so their children are not searched.
 */
function searchTree(
  items: readonly TreeSelectNode[],
  needle: string
): SearchResult {
  const expanded: string[] = [];
  const matches: string[] = [];
  const visit = (nodes: readonly TreeSelectNode[]): TreeSelectNode[] => {
    const kept: TreeSelectNode[] = [];
    for (const node of nodes) {
      const match = searchKey(node.label).includes(needle);
      if (match) matches.push(node.value);
      const children =
        hasChildren(node) && !node.disabled ? visit(node.children!) : [];
      if (children.length) expanded.push(node.value);
      if (match) kept.push(node);
      else if (children.length) kept.push({ ...node, children });
    }
    return kept;
  };
  return { items: visit(items), expanded, matches };
}

function highlight(label: string, needle: string): React.ReactNode {
  const range = searchRange(label, needle);
  if (!range) return label;
  const [start, end] = range;
  return (
    <>
      {label.slice(0, start)}
      <span className="idsTreeSelect-match">{label.slice(start, end)}</span>
      {label.slice(end)}
    </>
  );
}

/**
 * Tree nodes whose labels carry the node value for focus lookups. A search match
 * names its ancestors to assistive technology, because results with the same name
 * differ only by their path.
 */
function toTreeNodes(
  nodes: readonly TreeSelectNode[],
  needle: string,
  matches: ReadonlySet<string> | null,
  ancestors: readonly string[] = []
): TreeNode[] {
  return nodes.map((node) => {
    const matched = matches?.has(node.value) ?? false;
    return {
      value: node.value,
      disabled: node.disabled,
      label: (
        <span className="idsTreeSelect-label" data-value={node.value}>
          {matched ? highlight(node.label, needle) : node.label}
          {matched && ancestors.length > 0 && (
            <span className="idsTreeSelect-context">
              {`, ${ancestors.join(` ${separator} `)}`}
            </span>
          )}
        </span>
      ),
      children: hasChildren(node)
        ? toTreeNodes(node.children!, needle, matches, [
            ...ancestors,
            node.label,
          ])
        : undefined,
    };
  });
}

const isVisible = (element: HTMLElement) => !element.closest("[hidden]");
/** A treeitem without aria-expanded is a leaf. Disabled items are left to Tree. */
const isSelectable = (element: HTMLElement, selectableParents: boolean) =>
  element.getAttribute("role") === "treeitem" &&
  (selectableParents || !element.hasAttribute("aria-expanded")) &&
  element.getAttribute("aria-disabled") !== "true";

/**
 * Single selection from hierarchical data. The field follows Select; the popup holds a
 * search box and a Tree. Browsing, expanding and searching never change the value:
 * Enter, Space or a click on a leaf selects it, closes the popup and returns focus
 * to the field. With selectableParents a branch does the same. Escape closes the popup and keeps the previous value.
 */
export const TreeSelect = React.forwardRef<HTMLButtonElement, TreeSelectProps>(
  function TreeSelect(
    {
      items,
      label,
      hideLabel = false,
      labelPosition = "top",
      value,
      defaultValue = "",
      onValueChange,
      selectableParents = false,
      defaultExpanded = [],
      id: idProp,
      name,
      disabled,
      readOnly,
      required,
      requiredMark,
      placeholder: placeholderProp,
      clearable = false,
      helperText,
      error,
      size: sizeProp,
      variant,
      className,
      classNames,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) {
    const size = useInheritedControlSize(sizeProp);
    const text = useLocale().messages.select;
    const placeholder = placeholderProp ?? text.placeholder;
    const generatedId = React.useId();
    const id = idProp ?? generatedId;
    const triggerId = idProp ?? `${id}-trigger`;
    const visit = focusWithin({ onFocus, onBlur });
    const labelLeft = labelPosition === "left" && !hideLabel;
    const popupId = `${id}-popup`;
    const treeId = `${id}-tree`;
    const root = React.useRef<HTMLDivElement>(null);
    const trigger = React.useRef<HTMLButtonElement>(null);
    const popup = React.useRef<HTMLDivElement>(null);
    const scrollArea = React.useRef<HTMLDivElement>(null);
    const search = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => trigger.current!, []);

    const [selected, setSelected, resetSelected] = useValue(
      value,
      defaultValue,
      onValueChange
    );
    const initialExpanded = React.useRef(defaultExpanded);
    const [expanded, setExpanded] =
      React.useState<readonly string[]>(defaultExpanded);
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState("");
    const searchText = useSearchText(query);
    // Branches the user opens or closes during one search. A new search starts from its matches.
    const [searchExpansion, setSearchExpansion] = React.useState<{
      needle: string;
      expanded: readonly string[];
    } | null>(null);
    const [attempted, setAttempted] = React.useState(false);
    // Counts clear-button activations so the commit that applies one can restore focus.
    const [clearRequest, setClearRequest] = React.useState(0);
    // Whether focus entered the open popup, so focus lost with a removed item can return.
    const focusInPopup = React.useRef(false);
    // The item that received a Space keydown and selects on its keyup.
    const spaceTarget = React.useRef<HTMLElement | null>(null);

    const index = React.useMemo(() => indexTree(items), [items]);
    const entry = selected ? index.get(selected) : undefined;
    const current = entry && (selectableParents || !hasChildren(entry.node)) ? entry : undefined;
    const ancestorLabels = current?.ancestors.map((node) => node.label) ?? [];
    const pathText = current
      ? [...ancestorLabels, current.node.label].join(` ${separator} `)
      : "";
    const validValue =
      current && !current.node.disabled ? current.node.value : "";

    const needle = searchKey(searchText.text);
    const result = React.useMemo(
      () => (open && needle ? searchTree(items, needle) : null),
      [open, items, needle]
    );
    const treeItems = React.useMemo(
      () =>
        open
          ? toTreeNodes(
              result ? result.items : items,
              needle,
              result ? new Set(result.matches) : null
            )
          : [],
      [open, items, result, needle]
    );
    const shownExpanded = result
      ? searchExpansion?.needle === needle
        ? searchExpansion.expanded
        : result.expanded
      : expanded;

    const requiredInvalid = Boolean(
      attempted && required && !readOnly && !validValue
    );
    const externalError = hasFieldError(error);
    const message = externalError
      ? error
      : requiredInvalid
      ? text.required
      : null;
    const invalid =
      message != null || ariaInvalid === true || ariaInvalid === "true";
    const describedBy =
      [
        ariaDescribedBy,
        helperText != null && `${id}-help`,
        message != null && `${id}-error`,
      ]
        .filter(Boolean)
        .join(" ") || undefined;

    const treeItemOf = (target: string) =>
      [
        ...(scrollArea.current?.querySelectorAll<HTMLElement>(
          ".idsTreeSelect-label"
        ) ?? []),
      ]
        .find((element) => element.dataset.value === target)
        ?.closest<HTMLElement>('[role="treeitem"]') ?? null;

    const openPopup = () => {
      if (disabled || readOnly) return;
      // Reveal the selected item; the rest of the browsing expansion stays as it was.
      const reveal =
        current?.ancestors
          .filter((node) => !node.disabled && !expanded.includes(node.value))
          .map((node) => node.value) ?? [];
      if (reveal.length) setExpanded([...expanded, ...reveal]);
      setQuery("");
      searchText.release();
      setSearchExpansion(null);
      setOpen(true);
    };
    const closePopup = (restoreFocus = false) => {
      setOpen(false);
      setQuery("");
      searchText.release();
      setSearchExpansion(null);
      focusInPopup.current = false;
      spaceTarget.current = null;
      if (restoreFocus) trigger.current?.focus();
    };
    useEscapeLayer(open, root, () => closePopup(true));
    useOutsidePress(open, root, "pointerdown", () => closePopup());

    React.useEffect(() => {
      if (!disabled && !readOnly) return;
      if (
        readOnly &&
        popup.current?.contains(popup.current.ownerDocument.activeElement)
      )
        trigger.current?.focus();
      closePopup();
      setAttempted(false);
    }, [disabled, readOnly]);

    useFormReset(root, () => {
      resetSelected();
      setExpanded(initialExpanded.current);
      closePopup();
      setAttempted(false);
    });

    // Opening moves focus to the search box. Scroll the selected item into view.
    React.useEffect(() => {
      if (open) search.current?.focus({ preventScroll: true });
    }, [open]);
    useClientLayoutEffect(() => {
      const area = scrollArea.current;
      const item = open && current ? treeItemOf(current.node.value) : null;
      if (!area || !item || !isVisible(item)) return;
      const areaBounds = area.getBoundingClientRect();
      const itemBounds = item.getBoundingClientRect();
      if (itemBounds.top < areaBounds.top)
        area.scrollTop += itemBounds.top - areaBounds.top;
      else if (itemBounds.bottom > areaBounds.bottom)
        area.scrollTop += itemBounds.bottom - areaBounds.bottom;
    }, [open]);
    // A focused item that leaves the tree, for example when the app replaces items,
    // drops focus to the document. Keep it in the popup at the search box.
    useClientLayoutEffect(() => {
      if (!open || !focusInPopup.current) return;
      const owner = root.current?.ownerDocument;
      const focused = owner?.activeElement;
      if (owner && (!focused || focused === owner.body))
        search.current?.focus({ preventScroll: true });
    });

    const canClear = !disabled && !readOnly && Boolean(current);
    const clearSelection = () => {
      if (!canClear) return;
      setClearRequest((count) => count + 1);
      setSelected("");
    };
    useClientLayoutEffect(() => {
      const field = root.current;
      if (!clearRequest || current || !field) return;
      // The clear button is now hidden. Replace only the focus it loses, never
      // focus the user or the parent already moved elsewhere.
      const owner = field.ownerDocument,
        focused = owner.activeElement;
      if (focused && focused !== owner.body && !field.contains(focused)) return;
      trigger.current?.focus();
    }, [clearRequest]);

    const showResults = () => {
      setSearchExpansion(null);
      if (scrollArea.current) scrollArea.current.scrollTop = 0;
    };
    const changeQuery = (next: string) => {
      setQuery(next);
      searchText.release();
      showResults();
    };
    const choose = (next: string) => {
      const target = index.get(next);
      if (
        disabled ||
        readOnly ||
        !target ||
        target.node.disabled ||
        (!selectableParents && hasChildren(target.node))
      )
        return;
      if (next !== selected) setSelected(next);
      closePopup(true);
    };
    // Search results start at the first selectable match; browsing starts at the
    // selected item. Otherwise the tree's own tab stop takes focus.
    const focusTree = () => {
      let target: HTMLElement | null = null;
      if (result) {
        const first =
          result.matches.find((match) => !index.get(match)?.node.disabled) ??
          result.matches[0];
        if (first !== undefined) target = treeItemOf(first);
      } else if (current) target = treeItemOf(current.node.value);
      if (!target || !isVisible(target))
        target =
          scrollArea.current?.querySelector<HTMLElement>(
            '[role="treeitem"][tabindex="0"]'
          ) ?? null;
      target?.focus();
    };
    const onAnchorHidden = () => {
      const focused = popup.current?.contains(
        popup.current.ownerDocument.activeElement
      );
      closePopup();
      if (focused) trigger.current?.focus({ preventScroll: true });
    };

    const triggerClass = classNames?.trigger ? ` ${classNames.trigger}` : "";
    const popupClass = classNames?.popup ? ` ${classNames.popup}` : "";

    return (
      <div
        className={`${selectSlots.field}${hideLabel ? " idsField-labelHidden" : ""}${
          labelLeft ? " idsField-horizontal idsControl" : ""
        }${className ? ` ${className}` : ""}`}
        data-size={labelLeft ? size ?? "md" : undefined}
      >
        <label
          className={`idsField-label${
            classNames?.label ? ` ${classNames.label}` : ""
          }`}
          htmlFor={triggerId}
        >
          {label}
          {required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </label>
        <div
          ref={root}
          data-open={open || undefined}
          className={selectClasses({ variant })}
          data-size={size}
          data-readonly={readOnly ? true : undefined}
          onFocus={visit.onFocus}
          onBlur={(event) => {
            visit.onBlur?.(event);
            // Tab past the tree or any other move out of the field closes the popup.
            if (
              open &&
              event.relatedTarget &&
              !event.currentTarget.contains(event.relatedTarget as Node)
            )
              closePopup();
          }}
        >
          <NativeSelect
            name={name}
            required={required && !readOnly}
            disabled={disabled}
            value={validValue}
            controlRef={trigger}
            onInvalid={() => setAttempted(true)}
          >
            <option value="">{placeholder}</option>
            {current && (
              <option
                value={current.node.value}
                disabled={current.node.disabled}
              >
                {pathText}
              </option>
            )}
          </NativeSelect>
          <button
            {...dataAttributes(rest)}
            id={triggerId}
            ref={trigger}
            type="button"
            // Safari focuses a clicked button, here or in the list, only when it has a tabindex.
            tabIndex={0}
            className={`${selectSlots.trigger}${triggerClass}`}
            role="combobox"
            aria-label={`${label}: ${pathText || placeholder}`}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={popupId}
            aria-required={(required && !readOnly) || undefined}
            aria-readonly={readOnly || undefined}
            aria-describedby={describedBy}
            aria-invalid={invalid || ariaInvalid}
            disabled={disabled}
            // Focus is in the popup while it is open, so closing from the field returns it here.
            onClick={() => (open ? closePopup(true) : openPopup())}
            onKeyDown={(event) => {
              if (readOnly || event.ctrlKey || event.metaKey) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                if (open) search.current?.focus();
                else openPopup();
              }
            }}
          >
            <span data-select-label className={selectSlots.valueContent}>
              {current ? (
                <span className={`${selectSlots.valueText} idsTreeSelect-path`}>
                  {ancestorLabels.length > 0 && (
                    <>
                      <span className="idsTreeSelect-ancestors">
                        {ancestorLabels.join(` ${separator} `)}
                      </span>
                      <span
                        className="idsTreeSelect-separator"
                        aria-hidden="true"
                      >
                        {separator}
                      </span>
                    </>
                  )}
                  <span className="idsTreeSelect-leaf">
                    {current.node.label}
                  </span>
                </span>
              ) : (
                <span className={selectSlots.valueText} data-placeholder="true">
                  {placeholder}
                </span>
              )}
            </span>
            <KeyboardArrowDownIcon className={selectSlots.chevron} />
          </button>
          {clearable && (
            <button
              type="button"
              tabIndex={0}
              className={`idsField-action ${selectSlots.valueClear}`}
              aria-label={text.clearSelection(label)}
              hidden={!canClear}
              onClick={clearSelection}
            >
              <XIcon className={selectSlots.clearIcon} />
            </button>
          )}
          <PopupLayer
            open={open}
            anchorRef={trigger}
            popupRef={popup}
            scrollAreaRef={scrollArea}
            matchAnchorWidth
            onAnchorHidden={onAnchorHidden}
            data-size={size ?? "md"}
            className={`idsControl ${selectSlots.popup} idsTreeSelect-popup${popupClass}`}
            id={popupId}
            role="dialog"
            aria-label={label}
            onFocus={() => {
              focusInPopup.current = true;
            }}
            onMouseDown={(event) => {
              const target = event.target as Element;
              if (target.closest("input")) return;
              // Within the tree the pressed item takes focus as in Tree, so closing the
              // branch around the focused item cannot drop focus to the document.
              const focused = event.currentTarget.ownerDocument.activeElement;
              if (
                target.closest('[role="treeitem"]') &&
                focused?.getAttribute("role") === "treeitem" &&
                event.currentTarget.contains(focused)
              )
                return;
              // Otherwise presses keep focus where it is, so the search text stays
              // editable after opening a branch.
              event.preventDefault();
            }}
          >
            <div className={`idsField-group ${selectSlots.popupSearch}`}>
              <input
                ref={search}
                className={`idsField-input ${selectSlots.popupInput}`}
                type="search"
                autoComplete="off"
                aria-label={text.search(label)}
                aria-controls={treeId}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  // Results kept during a composition keep their branches and scroll position.
                  if (searchText.read(event) !== searchText.text) showResults();
                }}
                onCompositionEnd={(event) => {
                  if (event.currentTarget.value !== searchText.text)
                    changeQuery(event.currentTarget.value);
                }}
                onKeyDown={(event) => {
                  // Keys pressed while an input method composes text, including Safari's
                  // Enter that ends the composition (keyCode 229), belong to the input method.
                  if (
                    event.nativeEvent.isComposing ||
                    event.nativeEvent.keyCode === 229
                  )
                    return;
                  if (event.key === "ArrowDown" || event.key === "Enter") {
                    event.preventDefault();
                    focusTree();
                  }
                }}
              />
              {query && (
                <button
                  type="button"
                  tabIndex={0}
                  className="idsField-action"
                  aria-label={text.clearSearch}
                  onClick={() => {
                    changeQuery("");
                    search.current?.focus();
                  }}
                >
                  <XIcon className={selectSlots.clearIcon} />
                </button>
              )}
            </div>
            <div
              ref={scrollArea}
              id={treeId}
              className="idsTreeSelect-tree"
              onKeyDownCapture={(event) => {
                if (
                  event.altKey ||
                  event.ctrlKey ||
                  event.metaKey ||
                  event.nativeEvent.isComposing
                )
                  return;
                const item = event.target as HTMLElement;
                if (event.key === " " && isSelectable(item, selectableParents)) {
                  // Space selects on keyup like a native button. Moving focus to the
                  // field during keydown would let the keyup activate the field again.
                  event.preventDefault();
                  spaceTarget.current = item;
                } else if (event.key === "ArrowUp") {
                  // ArrowUp on the first visible item returns to the search box.
                  const first = [
                    ...event.currentTarget.querySelectorAll<HTMLElement>(
                      '[role="treeitem"]'
                    ),
                  ].find(isVisible);
                  if (first && first === item) {
                    event.preventDefault();
                    search.current?.focus();
                  }
                }
              }}
              onKeyUp={(event) => {
                const item = event.target as HTMLElement;
                if (event.key !== " " || spaceTarget.current !== item) return;
                spaceTarget.current = null;
                const target = item.querySelector<HTMLElement>(
                  ".idsTreeSelect-label"
                )?.dataset.value;
                if (target !== undefined) choose(target);
              }}
            >
              {treeItems.length > 0 && (
                <SelectableBranchesContext.Provider value={selectableParents}>
                  <Tree
                    label={label}
                    items={treeItems}
                    value={current?.node.value ?? null}
                    expanded={shownExpanded}
                    onExpandedChange={(next) => {
                      if (result) setSearchExpansion({ needle, expanded: next });
                      else setExpanded(next);
                    }}
                    onValueChange={choose}
                    size={size ?? "md"}
                  />
                </SelectableBranchesContext.Provider>
              )}
            </div>
            {open && !treeItems.length && (
              <p className={selectSlots.empty} role="status">
                {text.noResults}
              </p>
            )}
          </PopupLayer>
        </div>
        {helperText != null && (
          <p
            id={`${id}-help`}
            className={`idsField-helper${
              classNames?.helperText ? ` ${classNames.helperText}` : ""
            }`}
          >
            {helperText}
          </p>
        )}
        {message != null && (
          <p
            id={`${id}-error`}
            className={`idsField-helper idsField-error${
              classNames?.error ? ` ${classNames.error}` : ""
            }`}
            role={!externalError && requiredInvalid ? "alert" : undefined}
          >
            {message}
          </p>
        )}
      </div>
    );
  }
);
