import * as React from "react";
import { cva } from "class-variance-authority";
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
import { useSearchText } from "../../shared/use-search-text";
import { useValue } from "../../shared/use-value";
import { KeyboardArrowDownIcon, XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";
import { NativeSelect } from "../select/NativeSelect";
import type { SelectClassNames } from "../select/Select";
import { Tree, type TreeNode } from "../tree/Tree";

/**
 * A node of TreeSelect. Values must be unique across the whole tree and stable.
 * Nodes with children are branches that open and close; only leaves can be selected.
 */
export interface TreeSelectNode {
  /** Selection, expansion and form value. Use a non-empty value. */
  value: string;
  /** Text shown in the tree and in the selected path. Search matches it. */
  label: string;
  /** A disabled leaf cannot be selected and a disabled branch cannot open. */
  disabled?: boolean;
  children?: readonly TreeSelectNode[];
}

export interface TreeSelectProps extends FocusWithinProps, LabelPositionProps {
  items: readonly TreeSelectNode[];
  label: string;
  /** Keep the label accessible while hiding it visually. */
  hideLabel?: boolean;
  /** Value of the selected leaf. '' means no selection. */
  value?: string;
  defaultValue?: string;
  /** Called once with the leaf value after a selection, or '' after clearing. Browsing and search never call it. */
  onValueChange?: (value: string) => void;
  /** Branches open when the list first opens. Opening the list also reveals the selected leaf. */
  defaultExpanded?: readonly string[];
  /**
   * 트리거 버튼의 id이며 라벨과 설명을 연결하는 기준입니다.
   * @defaultValue 자동 생성
   */
  id?: string;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Content of the mark beside a required label. Overrides LocaleProvider requiredMark; false or null hides it. Visual only: required still decides validation. Defaults to the LocaleProvider mark, then the field.required text. */
  requiredMark?: React.ReactNode;
  placeholder?: string;
  /** Show a button in the field that resets the selection to ''. Hidden while empty, disabled or read-only. Defaults to false. */
  clearable?: boolean;
  helperText?: React.ReactNode;
  error?: React.ReactNode;
  size?: Size;
  /** Input area style. fill uses a filled background with a transparent border until hover or focus. Defaults to "default". */
  variant?: "default" | "fill";
  /** Added to the outer field that holds the label, selection area and messages. */
  className?: string;
  /** Classes for inner elements. Supported keys: label, trigger, popup, helperText, error. */
  classNames?: Omit<SelectClassNames, "option">;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}

const rootClasses = cva("idsControl idsSelect-root idsTreeSelect-root", {
  variants: {
    open: { true: "idsSelect-open" },
    variant: { default: null, fill: "idsSelect-fill" },
  },
});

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
      const match = node.label.toLocaleLowerCase().includes(needle);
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
  const lower = label.toLocaleLowerCase();
  const start = lower.indexOf(needle);
  // Case mapping changes the length of a few characters; leave those labels unmarked.
  if (start < 0 || lower.length !== label.length) return label;
  const end = start + needle.length;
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
/** A treeitem without aria-expanded is a leaf. Disabled leaves are left to Tree. */
const isLeaf = (element: HTMLElement) =>
  element.getAttribute("role") === "treeitem" &&
  !element.hasAttribute("aria-expanded") &&
  element.getAttribute("aria-disabled") !== "true";

/**
 * Single selection from hierarchical data. The field follows Select; the popup holds a
 * search box and a Tree. Browsing, expanding and searching never change the value:
 * Enter, Space or a click on a leaf selects it, closes the popup and returns focus
 * to the field. Escape closes the popup and keeps the previous value.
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
    // The leaf that received a Space keydown and selects on its keyup.
    const spaceTarget = React.useRef<HTMLElement | null>(null);

    const index = React.useMemo(() => indexTree(items), [items]);
    const entry = selected ? index.get(selected) : undefined;
    const current = entry && !hasChildren(entry.node) ? entry : undefined;
    const ancestorLabels = current?.ancestors.map((node) => node.label) ?? [];
    const pathText = current
      ? [...ancestorLabels, current.node.label].join(` ${separator} `)
      : "";
    const validValue =
      current && !current.node.disabled ? current.node.value : "";

    const needle = searchText.text.trim().toLocaleLowerCase();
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
      // Reveal the selected leaf; the rest of the browsing expansion stays as it was.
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

    // Opening moves focus to the search box. Scroll the selected leaf into view.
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
        hasChildren(target.node)
      )
        return;
      if (next !== selected) setSelected(next);
      closePopup(true);
    };
    // Search results start at the first selectable match; browsing starts at the
    // selected leaf. Otherwise the tree's own tab stop takes focus.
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
        className={`idsSelect-field${hideLabel ? " idsField-labelHidden" : ""}${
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
          className={rootClasses({ open, variant })}
          data-size={size}
          data-readonly={readOnly ? "" : undefined}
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
            className={`idsSelect-trigger${triggerClass}`}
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
            <span data-select-label className="idsSelect-valueContent">
              {current ? (
                <span className="idsSelect-valueText idsTreeSelect-path">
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
                <span className="idsSelect-valueText" data-placeholder="">
                  {placeholder}
                </span>
              )}
            </span>
            <KeyboardArrowDownIcon className="idsSelect-chevron" />
          </button>
          {clearable && (
            <button
              type="button"
              tabIndex={0}
              className="idsField-action idsSelect-valueClear"
              aria-label={text.clearSelection(label)}
              hidden={!canClear}
              onClick={clearSelection}
            >
              <XIcon className="idsSelect-clearIcon" />
            </button>
          )}
          <PopupLayer
            open={open}
            anchorRef={trigger}
            popupRef={popup}
            scrollAreaRef={scrollArea}
            matchAnchorWidth
            onAnchorHidden={onAnchorHidden}
            className={`idsSelect-popup idsTreeSelect-popup${popupClass}`}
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
            <div className="idsField-group idsSelect-popupSearch">
              <input
                ref={search}
                className="idsField-input idsSelect-popupInput"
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
                  <XIcon className="idsSelect-clearIcon" />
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
                if (event.key === " " && isLeaf(item)) {
                  // Space selects a leaf on keyup like a native button. Moving focus to the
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
              )}
            </div>
            {open && !treeItems.length && (
              <p className="idsSelect-empty" role="status">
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
