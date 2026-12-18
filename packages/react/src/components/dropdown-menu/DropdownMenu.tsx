import * as React from "react";
import { cva } from "class-variance-authority";
import { type PopupAlign, usePopupPosition } from "../../shared/popup-position";
import { useEscapeLayer } from "../../shared/escape-layer";
import type { Size } from "../../shared/types";
import { Divider } from "../divider/Divider";

type TriggerProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  React.RefAttributes<HTMLButtonElement>;
export type DropdownMenuProps = {
  trigger: React.ReactElement<TriggerProps>;
  children: React.ReactNode;
  onSelect: (value: string) => void;
  label?: string;
  align?: PopupAlign;
  density?: Size;
};
export type DropdownMenuItemProps = {
  value: string;
  children: React.ReactNode;
  disabled?: boolean;
  icon?: React.ReactNode;
  color?: "default" | "danger";
};

const MenuContext = React.createContext<{
  density: Size;
  select: (value: string) => void;
} | null>(null);
const menuItemClasses = cva("idsDropdownMenu-item idsControl", {
  variants: {
    color: {
      default: null,
      danger: "idsDropdownMenu-danger",
    },
  },
});

/** Item icons are decorative; children provide the accessible name. */
export const DropdownMenuItem = React.forwardRef<
  HTMLButtonElement,
  DropdownMenuItemProps
>(function DropdownMenuItem({
  value,
  children,
  disabled,
  icon,
  color = "default",
}, ref) {
  const menu = React.useContext(MenuContext);
  return (
    <button
      ref={ref}
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={menuItemClasses({ color })}
      data-size={menu?.density ?? "md"}
      disabled={disabled}
      onClick={() => menu?.select(value)}
    >
      {icon && (
        <span className="idsDropdownMenu-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </button>
  );
});

export const DropdownMenuDivider = React.forwardRef<HTMLDivElement>(
  function DropdownMenuDivider(_props, ref) {
    return <Divider ref={ref} className="idsDropdownMenu-divider" />;
  }
);

export const DropdownMenu = React.forwardRef<
  HTMLDivElement,
  DropdownMenuProps
>(function DropdownMenu({
  trigger,
  children,
  onSelect,
  label,
  align = "start",
  density = "md",
}, ref) {
  const [open, setOpen] = React.useState(false);
  const wrap = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => wrap.current!, []);
  const button = React.useRef<HTMLButtonElement>(null);
  const menu = React.useRef<HTMLDivElement>(null);
  usePopupPosition(open, align, button, menu);
  const pendingFocusIndex = React.useRef<number | null>(null);
  useEscapeLayer(open, wrap, () => {
    setOpen(false);
    button.current?.focus();
  });
  const id = React.useId();
  const focusItem = (index: number) => {
    const all = menu.current?.querySelectorAll<HTMLButtonElement>(
      '[role="menuitem"]:not(:disabled)'
    );
    if (all?.length) all[(index + all.length) % all.length].focus();
  };
  React.useEffect(() => {
    if (!open) return;
    const index = pendingFocusIndex.current;
    pendingFocusIndex.current = null;
    if (index !== null) focusItem(index);
    const outside = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  // React 18 stores ref on the element; React 19 exposes it as a prop.
  const triggerRef =
    Number.parseInt(React.version, 10) >= 19
      ? trigger.props.ref
      : (trigger as unknown as { ref?: React.Ref<HTMLButtonElement> }).ref;
  const refCleanup = React.useRef<(() => void) | void>(undefined);
  const setTriggerRef = React.useCallback(
    (node: HTMLButtonElement | null) => {
      (button as React.RefObject<HTMLButtonElement | null>).current = node;
      if (typeof triggerRef === "function") {
        if (node) refCleanup.current = triggerRef(node);
        else if (refCleanup.current) {
          refCleanup.current();
          refCleanup.current = undefined;
        } else triggerRef(null);
      } else if (triggerRef)
        (triggerRef as React.RefObject<HTMLButtonElement | null>).current =
          node;
    },
    [triggerRef]
  );
  const triggerElement = React.cloneElement(trigger, {
    ref: setTriggerRef,
    "aria-haspopup": "menu",
    "aria-expanded": open,
    "aria-controls": id,
    onClick: (event) => {
      trigger.props.onClick?.(event);
      if (event.defaultPrevented) return;
      pendingFocusIndex.current = null;
      if (!open) button.current?.focus();
      setOpen((value) => !value);
    },
    onKeyDown: (event) => {
      trigger.props.onKeyDown?.(event);
      if (
        event.defaultPrevented ||
        (event.key !== "ArrowDown" && event.key !== "ArrowUp")
      )
        return;
      event.preventDefault();
      const index = event.key === "ArrowDown" ? 0 : -1;
      if (open) {
        focusItem(index);
      } else {
        pendingFocusIndex.current = index;
        setOpen(true);
      }
    },
  });
  return (
    <div
      className="idsDropdownMenu-root"
      ref={wrap}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setOpen(false);
      }}
    >
      {triggerElement}
      <div
        ref={menu}
        id={id}
        role="menu"
        aria-label={label}
        className="idsDropdownMenu-popup"
        data-align={align}
        hidden={!open}
        onKeyDown={(event) => {
          const all = [
            ...(menu.current?.querySelectorAll<HTMLButtonElement>(
              '[role="menuitem"]:not(:disabled)'
            ) || []),
          ];
          const index = all.indexOf(
            document.activeElement as HTMLButtonElement
          );
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            focusItem(
              event.key === "Home"
                ? 0
                : event.key === "End"
                ? -1
                : index + (event.key === "ArrowDown" ? 1 : -1)
            );
          }
        }}
      >
        <MenuContext.Provider
          value={{
            density,
            select: (value) => {
              setOpen(false);
              onSelect(value);
              button.current?.focus();
            },
          }}
        >
          {children}
        </MenuContext.Provider>
      </div>
    </div>
  );
});
