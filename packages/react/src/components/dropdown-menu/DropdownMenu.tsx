import * as React from "react";
import { cva } from "class-variance-authority";
import { type PopupPlacement, usePopupPosition } from "../../shared/popup-position";
import { useEscapeLayer } from "../../shared/escape-layer";
import { dataAttributes } from "../../shared/forwarded-props";
import { useLinkElement } from "../../shared/use-link-element";
import { useOutsidePress } from "../../shared/use-outside-press";
import { useTriggerRef } from "../../shared/use-trigger-ref";
import { useValue } from "../../shared/use-value";
import type { Size } from "../../shared/types";
import { Divider } from "../divider/Divider";

type TriggerProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  React.RefAttributes<HTMLButtonElement>;
export type DropdownMenuProps = {
  trigger: React.ReactElement<TriggerProps>;
  children: React.ReactNode;
  /** Called with the value of a chosen DropdownMenuItem. Links navigate on their own. */
  onSelect?: (value: string) => void;
  label?: string;
  /** Opens below the trigger at its start, center or end edge and flips above when needed. */
  placement?: PopupPlacement;
  /** Height of every menu item: sm, md or lg. Defaults to md. */
  size?: Size;
  /** Shows the menu while true. Leave it out to let the menu keep its own state. */
  open?: boolean;
  /** Initial state when open is left out. Defaults to false. */
  defaultOpen?: boolean;
  /** Called when the trigger, a selection, Escape, an outside press or leaving focus opens or closes the menu. */
  onOpenChange?: (open: boolean) => void;
  /**
   * 트리거를 감싼 바깥 요소의 id입니다. data-* 속성도 같은 요소에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
};
export type DropdownMenuItemProps = {
  value: string;
  children: React.ReactNode;
  disabled?: boolean;
  icon?: React.ReactNode;
  color?: "default" | "danger";
  /**
   * 메뉴 항목 button의 id입니다. data-* 속성도 같은 요소에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
};
export interface DropdownMenuLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "color"> {
  /**
   * 링크 이름 앞에 표시하는 장식 아이콘입니다. 의미는 children으로 전달합니다.
   * @defaultValue undefined
   */
  icon?: React.ReactNode;
  /**
   * 앱의 라우터가 제공하는 링크 요소입니다. 주소는 이 요소에 지정합니다. 이
   * 요소는 전달받은 className, 이벤트와 ref를 실제 a 요소에 연결해야 합니다.
   * 생략하면 href로 a 요소를 만듭니다.
   * @defaultValue undefined
   * @example
   * ```tsx
   * import { Link } from 'react-router';
   *
   * <DropdownMenuLink render={<Link to="history" />}>변경 이력</DropdownMenuLink>
   * ```
   */
  render?: React.ReactElement;
}

const MenuContext = React.createContext<{
  size: Size;
  select: (value: string) => void;
  close: () => void;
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
  id,
  ...props
}, ref) {
  const menu = React.useContext(MenuContext);
  return (
    <button
      {...dataAttributes(props)}
      id={id}
      ref={ref}
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={menuItemClasses({ color })}
      data-size={menu?.size ?? "md"}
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

/**
 * An item that goes to another page. The browser or the router follows it, so
 * it opens in a new tab and copies its address like any link.
 */
export const DropdownMenuLink = React.forwardRef<
  HTMLAnchorElement,
  DropdownMenuLinkProps
>(function DropdownMenuLink(
  { icon, render, className, children, onClick, onKeyDown, onKeyUp, ...props },
  ref
) {
  const menu = React.useContext(MenuContext);
  const spacePressed = React.useRef(false);
  const label =
    children === undefined
      ? (render?.props as React.PropsWithChildren | undefined)?.children
      : children;
  return useLinkElement(
    render,
    {
      ...props,
      role: "menuitem",
      tabIndex: -1,
      className: `${menuItemClasses()} idsDropdownMenu-link${
        className ? ` ${className}` : ""
      }`,
      "data-size": menu?.size ?? "md",
      onClick: (event) => {
        onClick?.(event);
        menu?.close();
      },
      // Space chooses a menu item, but the browser only follows links with Enter.
      onKeyDown: (event) => {
        onKeyDown?.(event);
        if (event.key !== " " || event.defaultPrevented) return;
        event.preventDefault();
        spacePressed.current = true;
      },
      onKeyUp: (event) => {
        onKeyUp?.(event);
        const pressed = spacePressed.current;
        spacePressed.current = false;
        if (event.key === " " && pressed) event.currentTarget.click();
      },
      children: icon ? (
        <>
          <span className="idsDropdownMenu-icon" aria-hidden="true">
            {icon}
          </span>
          {label}
        </>
      ) : (
        label
      ),
    },
    ref
  );
});

/** Item label for typeahead, without the decorative icon. */
const itemText = (item: HTMLElement) =>
  [...item.childNodes]
    .filter(
      (node) =>
        !(node as Partial<HTMLElement>).classList?.contains(
          "idsDropdownMenu-icon"
        )
    )
    .map((node) => node.textContent)
    .join("")
    .trim()
    .toLocaleLowerCase();

export const DropdownMenuDivider = React.forwardRef<HTMLDivElement>(
  function DropdownMenuDivider(props, ref) {
    return (
      <Divider
        {...dataAttributes(props)}
        ref={ref}
        className="idsDropdownMenu-divider"
      />
    );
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
  placement = "bottom-start",
  size = "md",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  id,
  ...props
}, ref) {
  const [open, updateOpen] = useValue(controlledOpen, defaultOpen, onOpenChange);
  // Blur and other close paths also run while closed; report only real changes.
  const setOpen = (next: boolean) => {
    if (next !== open) updateOpen(next);
  };
  const wrap = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => wrap.current!, []);
  const button = React.useRef<HTMLButtonElement>(null);
  const menu = React.useRef<HTMLDivElement>(null);
  usePopupPosition(open, placement, button, menu);
  const pendingFocusIndex = React.useRef<number | null>(null);
  useEscapeLayer(open, wrap, () => {
    setOpen(false);
    button.current?.focus();
  });
  const menuId = React.useId();
  const triggerId = trigger.props.id ?? `${menuId}-trigger`;
  const keyboardClick = React.useRef(false);
  const typeahead = React.useRef<{
    text: string;
    timer?: ReturnType<typeof setTimeout>;
  }>({ text: "" });
  React.useEffect(() => () => clearTimeout(typeahead.current.timer), []);
  const enabledItems = () => [
    ...(menu.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not(:disabled)'
    ) || []),
  ];
  const focusItem = (index: number) => {
    const all = enabledItems();
    if (all.length) all[(index + all.length) % all.length].focus();
  };
  /** Moves to the next enabled item whose label starts with the typed text. */
  const typeTo = (key: string, all: HTMLElement[], index: number) => {
    const search = typeahead.current;
    clearTimeout(search.timer);
    search.text += key.toLocaleLowerCase();
    search.timer = setTimeout(() => {
      search.text = "";
    }, 500);
    // Repeating one character cycles through the items that start with it.
    const chars = [...search.text];
    const repeated = chars.every((char) => char === chars[0]);
    const query = repeated ? chars[0] : search.text;
    // A longer query keeps the current item while it still matches.
    const start = index < 0 ? 0 : index + (repeated ? 1 : 0);
    const match = all
      .map((_, offset) => all[(start + offset) % all.length])
      .find((item) => itemText(item).startsWith(query));
    match?.focus();
  };
  React.useEffect(() => {
    typeahead.current.text = "";
    if (!open) return;
    const index = pendingFocusIndex.current;
    pendingFocusIndex.current = null;
    if (index !== null) focusItem(index);
  }, [open]);
  useOutsidePress(open, wrap, "pointerdown", () => setOpen(false));
  const setTriggerRef = useTriggerRef(trigger, button);
  const triggerElement = React.cloneElement(trigger, {
    ref: setTriggerRef,
    id: label ? trigger.props.id : triggerId,
    "aria-haspopup": "menu",
    "aria-expanded": open,
    "aria-controls": menuId,
    onClick: (event) => {
      trigger.props.onClick?.(event);
      // Enter and Space activate the button with a click whose detail is 0.
      const fromKeyboard = keyboardClick.current && event.detail === 0;
      keyboardClick.current = false;
      if (event.defaultPrevented) return;
      pendingFocusIndex.current = fromKeyboard && !open ? 0 : null;
      if (!open) button.current?.focus();
      setOpen(!open);
    },
    onKeyDown: (event) => {
      trigger.props.onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.key === "Enter" || event.key === " ") {
        keyboardClick.current = true;
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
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
      {...dataAttributes(props)}
      id={id}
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
        id={menuId}
        role="menu"
        aria-label={label}
        aria-labelledby={label ? undefined : triggerId}
        className="idsDropdownMenu-popup"
        data-placement={placement}
        hidden={!open}
        onKeyDown={(event) => {
          const all = enabledItems();
          const index = all.indexOf(document.activeElement as HTMLElement);
          if (
            event.key.length === 1 &&
            event.key !== " " &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey &&
            !event.nativeEvent.isComposing
          ) {
            typeTo(event.key, all, index);
          } else if (
            ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
          ) {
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
            size,
            select: (value) => {
              setOpen(false);
              onSelect?.(value);
              button.current?.focus();
            },
            close: () => {
              setOpen(false);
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
