import * as React from "react";
import { cva } from "class-variance-authority";
import { KeyboardArrowDownIcon } from "../../icons";
import { useFormReset } from "../../shared/use-form-reset";
import { useValue } from "../../shared/use-value";

export interface TreeNode {
  value: string;
  label: React.ReactNode;
  href?: string;
  disabled?: boolean;
  children?: readonly TreeNode[];
}

export interface TreeProps {
  items: readonly TreeNode[];
  label: string;
  variant?: "tree" | "category";
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (values: string[]) => void;
  name?: string;
  /** Fills the current leaf row. The start line and text colour stay when false. */
  showSelectedBackground?: boolean;
  className?: string;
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
  },
});

export const Tree = ({
  items,
  label,
  variant = "tree",
  value,
  defaultValue = null,
  onValueChange,
  expanded,
  defaultExpanded = [],
  onExpandedChange,
  name,
  showSelectedBackground = true,
  className,
}: TreeProps) => {
  const [current, setCurrent, reset] = useValue<string | null>(
    value,
    defaultValue,
    (next) => {
      if (next !== null) onValueChange?.(next);
    }
  );
  const [opened, setOpened, resetOpened] = useValue<readonly string[]>(
    expanded,
    defaultExpanded,
    (next) => onExpandedChange?.([...next])
  );
  const root = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  useFormReset(root, () => {
    reset();
    resetOpened();
  });

  const nodes = (
    entries: readonly TreeNode[],
    isRoot = false
  ): React.ReactNode =>
    entries.map((item, index) => {
      if (item.children?.length) {
        if (isRoot && variant === "category") {
          const headingId = `${id}-category-${index}`;
          return (
            <div
              key={item.value}
              className="idsTree-categoryGroup"
              role="group"
              aria-labelledby={headingId}
            >
              <h3 id={headingId} className="idsTree-categoryLabel">
                {item.label}
              </h3>
              {nodes(item.children)}
            </div>
          );
        }

        const isOpen = opened.includes(item.value);
        return (
          <details key={item.value} className="idsTree-branch" open={isOpen}>
            <summary
              className="idsTree-summary"
              aria-disabled={item.disabled || undefined}
              onClick={(event) => {
                event.preventDefault();
                if (!item.disabled) {
                  setOpened(
                    isOpen
                      ? opened.filter((key) => key !== item.value)
                      : [...opened, item.value]
                  );
                }
              }}
            >
              <span className="idsTree-label">{item.label}</span>
              <KeyboardArrowDownIcon className="idsTree-indicator" />
            </summary>
            <div className="idsTree-children">{nodes(item.children)}</div>
          </details>
        );
      }

      if (item.href !== undefined) {
        return (
          <a
            key={item.value}
            className="idsTree-item"
            href={item.disabled ? undefined : item.href}
            role={item.disabled ? "link" : undefined}
            aria-disabled={item.disabled || undefined}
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
        <button
          key={item.value}
          type="button"
          className="idsTree-item"
          aria-current={current === item.value ? "true" : undefined}
          disabled={item.disabled}
          onClick={() => setCurrent(item.value)}
        >
          {item.label}
        </button>
      );
    });

  return (
    <div
      ref={root}
      className={treeClasses({ variant, showSelectedBackground, className })}
      role="group"
      aria-label={label}
      data-variant={variant}
      data-size="md"
    >
      {name && <input type="hidden" name={name} value={current ?? ""} />}
      {nodes(items, true)}
    </div>
  );
};
