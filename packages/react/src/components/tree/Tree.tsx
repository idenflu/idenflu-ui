import * as React from "react";
import { cva } from "class-variance-authority";
import { KeyboardArrowDownIcon } from "../../icons";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useFormReset } from "../../shared/use-form-reset";
import { useTypeahead } from "../../shared/use-typeahead";
import { useValue } from "../../shared/use-value";
import type { Size } from "../../shared/types";
import { SelectableBranchesContext } from "./selectable-branches";

export interface TreeNode {
  /** 항목을 구분하는 값입니다. 트리 전체에서 고유해야 합니다. */
  value: string;
  /** 항목에 표시할 이름입니다. 글자를 입력해 이동할 때도 사용합니다. */
  label: React.ReactNode;
  /**
   * 이동할 주소입니다. 지정하면 하위 항목이 없는 항목을 링크로 표시합니다.
   * @defaultValue undefined
   */
  href?: string;
  /**
   * 펼치기와 선택을 막습니다. 키보드 포커스는 받을 수 있습니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 하위 항목입니다. 있으면 펼치고 접는 그룹이 되며 선택할 수 없습니다.
   * @defaultValue undefined
   */
  children?: readonly TreeNode[];
}

export interface TreeClassNames {
  /** 펼침 버튼과 하위 목록을 묶는 가지입니다. */
  branch?: string;
  /** 가지를 펼치고 접는 항목입니다. */
  summary?: string;
  /** 펼침 항목의 이름입니다. */
  label?: string;
  /** 가지의 하위 목록입니다. */
  children?: string;
  /** 하위 목록이 없는 항목이나 링크입니다. */
  item?: string;
  /** category 모드의 분류별 묶음입니다. */
  categoryGroup?: string;
  /** category 모드의 분류 이름입니다. */
  categoryLabel?: string;
}

export interface TreeProps extends FocusWithinProps {
  /** 트리에 표시할 항목입니다. */
  items: readonly TreeNode[];
  /** 트리의 접근 가능한 이름입니다. */
  label: string;
  /**
   * category이면 하위 항목이 있는 최상위 항목을 접을 수 없는 그룹 제목으로 표시합니다.
   * @defaultValue 'tree'
   */
  variant?: "tree" | "category";
  /**
   * 앱이 관리하는 현재 항목의 값입니다. null이면 선택이 없습니다.
   * @defaultValue undefined
   */
  value?: string | null;
  /**
   * value를 생략했을 때 처음 선택할 항목의 값입니다.
   * @defaultValue null
   */
  defaultValue?: string | null;
  /**
   * 하위 항목이 없는 항목을 클릭하거나 Enter·Space로 실행하면 그 값을 전달합니다. 링크를 새
   * 탭으로 열 때는 호출하지 않습니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string) => void;
  /**
   * 앱이 관리하는 펼친 그룹의 값 목록입니다.
   * @defaultValue undefined
   */
  expanded?: readonly string[];
  /**
   * expanded를 생략했을 때 처음 펼칠 그룹의 값 목록입니다.
   * @defaultValue []
   */
  defaultExpanded?: readonly string[];
  /**
   * 그룹을 펼치거나 접으면 펼친 그룹의 전체 목록을 전달합니다.
   * @defaultValue undefined
   */
  onExpandedChange?: (values: string[]) => void;
  /**
   * 처음 표시할 때와 현재 항목이 바뀔 때 그 항목의 상위 그룹을 펼칩니다. 사용자가 접은 그룹은 현재 항목이 다시
   * 바뀔 때까지 접어 둡니다. `expanded`를 직접 제어하면 `onExpandedChange`로 펼칠 목록만 전달합니다.
   * @defaultValue false
   */
  expandToCurrent?: boolean;
  /**
   * 트리 바깥 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 폼에 현재 항목의 값을 제출할 이름입니다.
   * @defaultValue undefined
   */
  name?: string;
  /**
   * 현재 항목의 행 전체에 배경을 표시합니다. false여도 시작 쪽 선과 글자색은 유지합니다.
   * @defaultValue true
   */
  showSelectedBackground?: boolean;
  /**
   * 항목의 높이를 sm·md·lg로 정합니다.
   * @defaultValue 'md'
   */
  size?: Size;
  /**
   * 트리 바깥 요소에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 가지, 하위 목록, 항목과 분류에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  classNames?: TreeClassNames;
}

const treeClasses = cva("idsTree-root idsControl", {
  variants: {
    variant: {
      tree: null,
      category: "idsTree-category",
    },
    showSelectedBackground: {
      true: "idsTree-selectedBackground",
      false: null,
    },
    selectableBranches: { true: "idsTree-selectableBranches" },
  },
});

/** A treeitem the arrow keys can reach: its ancestors are expanded. */
interface VisibleItem {
  node: TreeNode;
  /** The enclosing branch, or null at the top level and directly under a category heading. */
  parent: string | null;
  branch: boolean;
  open: boolean;
}

const hasChildren = (node: TreeNode) => !!node.children?.length;

/** Branches that must be open to show `value`, or null while the items do not contain it. */
function branchesTo(
  items: readonly TreeNode[],
  value: string | null,
  headings: boolean
): string[] | null {
  for (const node of items) {
    if (node.value === value) return [];
    const path = node.children && branchesTo(node.children, value, false);
    // A category heading always shows its items.
    if (path) return headings ? path : [node.value, ...path];
  }
  return null;
}

/** Adds the missing values, or returns the same list when there are none. */
function withValues(list: readonly string[], values: readonly string[] | null) {
  const missing = values?.filter((value) => !list.includes(value));
  return missing?.length ? [...list, ...missing] : list;
}

/**
 * WAI-ARIA 트리 뷰 방식의 탐색 메뉴입니다. 하위 항목이 있으면 펼치는 그룹, 없으면 링크나
 * 선택 항목이 됩니다. Tab으로는 한 항목에만 들어가고 방향키, Home, End와 글자 입력으로
 * 보이는 항목 사이를 이동합니다.
 */
export const Tree = React.forwardRef<HTMLDivElement, TreeProps>(function Tree({
  items,
  label,
  variant = "tree",
  value,
  defaultValue = null,
  onValueChange,
  expanded,
  defaultExpanded = [],
  onExpandedChange,
  expandToCurrent = false,
  id: idProp,
  name,
  showSelectedBackground = true,
  size = "md",
  className,
  classNames,
  onFocus,
  onBlur,
  ...rest
}, ref) {
  const selectableBranches = React.useContext(SelectableBranchesContext);
  const [current, setCurrent, reset] = useValue<string | null>(
    value,
    defaultValue,
    (next) => {
      if (next !== null) onValueChange?.(next);
    }
  );
  const currentPath = (value: string | null) =>
    expandToCurrent ? branchesTo(items, value, variant === "category") : null;
  const initialExpanded = React.useRef(defaultExpanded);
  const [opened, setOpened, resetOpened] = useValue<readonly string[]>(
    expanded,
    withValues(defaultExpanded, currentPath(current)),
    (next) => onExpandedChange?.([...next])
  );
  // The current item whose groups were opened, so a group the user closes stays closed.
  const revealed = React.useRef<string | null>(null);
  useClientLayoutEffect(() => {
    if (expandToCurrent && revealed.current === current) return;
    const path = currentPath(current);
    revealed.current = path && current;
    const next = withValues(opened, path);
    if (next !== opened) setOpened(next);
  }, [expandToCurrent, current, items, variant]);
  const [active, setActive] = React.useState<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const elements = React.useRef(new Map<string, HTMLElement>());
  const typeahead = useTypeahead();
  const id = React.useId();
  useFormReset(root, () => {
    const next = reset();
    resetOpened(withValues(initialExpanded.current, currentPath(next)));
  });

  const visible: VisibleItem[] = [];
  const collect = (
    entries: readonly TreeNode[],
    parent: string | null,
    isRoot: boolean
  ) => {
    for (const node of entries) {
      if (hasChildren(node) && isRoot && variant === "category") {
        collect(node.children!, null, false);
        continue;
      }
      const branch = hasChildren(node);
      const open = branch && opened.includes(node.value);
      visible.push({ node, parent, branch, open });
      if (open) collect(node.children!, node.value, false);
    }
  };
  collect(items, null, true);

  const isVisible = (candidate: string | null) =>
    candidate !== null && visible.some((item) => item.node.value === candidate);
  // The last focused item keeps the tab stop. Otherwise Tab enters at the current item.
  const tabbable = isVisible(active)
    ? active
    : isVisible(current)
    ? current
    : (visible.find((item) => !item.node.disabled) ?? visible[0])?.node.value;

  const register = (key: string) => (element: HTMLElement | null) => {
    if (element) elements.current.set(key, element);
    else elements.current.delete(key);
  };
  const focusItem = (item: VisibleItem | undefined) => {
    if (item) elements.current.get(item.node.value)?.focus();
  };
  const setOpen = (key: string, open: boolean) => {
    if (opened.includes(key) === open) return;
    setOpened(open ? [...opened, key] : opened.filter((item) => item !== key));
  };
  const itemProps = (node: TreeNode, level: number) => ({
    ref: register(node.value),
    role: "treeitem",
    "aria-level": level,
    "aria-disabled": node.disabled || undefined,
    tabIndex: node.value === tabbable ? 0 : -1,
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      if (event.target === event.currentTarget) setActive(node.value);
    },
  });

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.nativeEvent.isComposing
    )
      return;
    const index = visible.findIndex(
      (item) => elements.current.get(item.node.value) === event.target
    );
    if (index < 0) return;
    const item = visible[index];
    const { node } = item;
    const element = event.target as HTMLElement;
    const link = !item.branch && node.href !== undefined;
    switch (event.key) {
      case "ArrowDown":
        focusItem(visible[index + 1]);
        break;
      case "ArrowUp":
        focusItem(visible[index - 1]);
        break;
      case "Home":
        focusItem(visible[0]);
        break;
      case "End":
        focusItem(visible[visible.length - 1]);
        break;
      case "ArrowRight":
        if (!item.branch) break;
        // The first child directly follows an expanded branch in the visible order.
        if (item.open) focusItem(visible[index + 1]);
        else if (!node.disabled) setOpen(node.value, true);
        break;
      case "ArrowLeft":
        if (item.branch && item.open && !node.disabled) setOpen(node.value, false);
        else if (item.parent !== null)
          focusItem(visible.find((entry) => entry.node.value === item.parent));
        break;
      case "Enter":
      case " ":
        // Enter on a link keeps the browser's own activation, including its history entry.
        if (link && event.key === "Enter") return;
        if (node.disabled) break;
        if (item.branch && !selectableBranches) setOpen(node.value, !item.open);
        else if (link) element.click();
        else setCurrent(node.value);
        break;
      case "*": {
        const siblings = visible.filter(
          (entry) =>
            entry.parent === item.parent &&
            entry.branch &&
            !entry.open &&
            !entry.node.disabled
        );
        if (siblings.length)
          setOpened([...opened, ...siblings.map((entry) => entry.node.value)]);
        break;
      }
      default: {
        if (!typeahead.accepts(event)) return;
        const names = visible.map(
          ({ node }) => elements.current.get(node.value)?.textContent ?? ""
        );
        focusItem(visible[typeahead.find(event, names, index)]);
      }
    }
    event.preventDefault();
  };

  let order = 0;
  const nodes = (
    entries: readonly TreeNode[],
    level: number,
    isRoot = false
  ): React.ReactNode =>
    entries.map((item) => {
      const key = `${id}-${order++}`;
      if (hasChildren(item)) {
        if (isRoot && variant === "category") {
          const labelId = `${key}-label`;
          // A group inside a tree may contain only treeitems. The visible category label
          // names the group through aria-labelledby and stays out of the accessibility tree,
          // so assistive technology announces it once when focus enters the group.
          return (
            <div
              key={item.value}
              className={`idsTree-categoryGroup${classNames?.categoryGroup ? ` ${classNames.categoryGroup}` : ""}`}
              role="group"
              aria-labelledby={labelId}
            >
              <div id={labelId} className={`idsTree-categoryLabel${classNames?.categoryLabel ? ` ${classNames.categoryLabel}` : ""}`} aria-hidden="true">
                {item.label}
              </div>
              {nodes(item.children!, level)}
            </div>
          );
        }

        const isOpen = opened.includes(item.value);
        return (
          <div key={item.value} className={`idsTree-branch${classNames?.branch ? ` ${classNames.branch}` : ""}`}>
            <div
              {...itemProps(item, level)}
              className={`idsTree-summary${classNames?.summary ? ` ${classNames.summary}` : ""}`}
              aria-expanded={isOpen}
              aria-current={selectableBranches && current === item.value ? "true" : undefined}
              aria-owns={`${key}-group`}
              aria-labelledby={`${key}-label`}
              onClick={(event) => {
                if (item.disabled) return;
                if (selectableBranches && !(event.target as Element).closest(".idsTree-indicator")) setCurrent(item.value);
                else setOpen(item.value, !isOpen);
              }}
            >
              <span id={`${key}-label`} className={`idsTree-label${classNames?.label ? ` ${classNames.label}` : ""}`}>
                {item.label}
              </span>
              <KeyboardArrowDownIcon className="idsTree-indicator" />
            </div>
            <div
              id={`${key}-group`}
              className={`idsTree-children${classNames?.children ? ` ${classNames.children}` : ""}`}
              role="group"
              hidden={!isOpen}
            >
              {nodes(item.children!, level + 1)}
            </div>
          </div>
        );
      }

      if (item.href !== undefined) {
        return (
          <a
            key={item.value}
            {...itemProps(item, level)}
            className={`idsTree-item${classNames?.item ? ` ${classNames.item}` : ""}`}
            href={item.disabled ? undefined : item.href}
            aria-current={current === item.value ? "page" : undefined}
            onClick={(event) => {
              if (item.disabled) {
                event.preventDefault();
                return;
              }
              if (event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
                setCurrent(item.value);
              }
            }}
          >
            {item.label}
          </a>
        );
      }

      return (
        <div
          key={item.value}
          {...itemProps(item, level)}
          className={`idsTree-item${classNames?.item ? ` ${classNames.item}` : ""}`}
          aria-current={current === item.value ? "true" : undefined}
          onClick={() => {
            if (!item.disabled) setCurrent(item.value);
          }}
        >
          {item.label}
        </div>
      );
    });

  return (
    <div
      {...dataAttributes(rest)}
      ref={root}
      id={idProp}
      className={treeClasses({ variant, showSelectedBackground, selectableBranches, className })}
      role="tree"
      aria-label={label}
      data-variant={variant}
      data-size={size}
      onKeyDown={onKeyDown}
      {...focusWithin({ onFocus, onBlur })}
    >
      {name && <input type="hidden" name={name} value={current ?? ""} />}
      {nodes(items, 1, true)}
    </div>
  );
});
