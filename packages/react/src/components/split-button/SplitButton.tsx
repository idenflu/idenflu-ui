import * as React from "react";
import { cva } from "class-variance-authority";
import { KeyboardArrowDownIcon } from "../../icons";
import { ButtonGroupContext } from "../../shared/button-group";
import { useControlSize } from "../../shared/control-size";
import type { PopupPlacement } from "../../shared/popup-position";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { Button, type ButtonProps } from "../button/Button";
import { DropdownMenu } from "../dropdown-menu/DropdownMenu";
import { IconButton } from "../icon-button/IconButton";
import { enMessages, koMessages } from "../locale/split-button-messages";
import { useGroupMessages } from "../locale/locale-context";

/** default는 채운 버튼, soft는 옅은 배경, outline은 테두리 버튼입니다. */
export type SplitButtonVariant = "default" | "soft" | "outline";

export interface SplitButtonClassNames {
  /** 기본 작업 버튼입니다. */
  action?: string;
  /** 추가 작업 메뉴를 여는 버튼입니다. */
  trigger?: string;
  /** 메뉴 항목을 감싼 팝업입니다. */
  popup?: string;
}

export interface SplitButtonProps
  extends Omit<ButtonProps, "variant" | "iconOnly" | "fullWidth" | "onSelect"> {
  /** 기본 작업의 이름입니다. */
  children: React.ReactNode;
  /** 메뉴에 놓을 DropdownMenuItem, DropdownMenuLink, DropdownMenuDivider입니다. */
  menu: React.ReactNode;
  /**
   * 메뉴의 DropdownMenuItem을 고르면 항목의 value를 전달합니다. 기본 작업은 실행하지
   * 않습니다.
   * @defaultValue undefined
   */
  onSelect?: (value: string) => void;
  /**
   * 메뉴 버튼의 접근 가능한 이름입니다. 생략하면 문자열 children 뒤에 '추가 작업'을
   * 붙이고, children이 문자열이 아니면 '추가 작업'을 씁니다.
   * @defaultValue undefined
   */
  menuLabel?: string;
  /**
   * 메뉴 버튼 아래에서 메뉴를 맞출 위치입니다.
   * @defaultValue 'bottom-end'
   */
  menuPlacement?: PopupPlacement;
  /**
   * 두 버튼에 함께 적용할 외형입니다.
   * @defaultValue 'default'
   */
  variant?: SplitButtonVariant;
  /**
   * 컨테이너 너비를 채우고 남는 너비를 기본 작업 버튼에 줍니다.
   * @defaultValue false
   */
  fullWidth?: boolean;
  /**
   * 기본 작업 버튼에 스피너를 표시하고 두 버튼을 모두 비활성화합니다. 열린 메뉴는
   * 닫습니다. 요청이 끝나면 false로 되돌려 다시 시도할 수 있게 합니다.
   * @defaultValue false
   */
  loading?: boolean;
  /**
   * 두 버튼을 감싼 바깥 요소에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * action, trigger, popup 키로 내부 요소에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  classNames?: SplitButtonClassNames;
}

const splitButtonClasses = cva("idsSplitButton-root", {
  variants: {
    variant: {
      default: "idsSplitButton-default",
      soft: "idsSplitButton-soft",
      outline: "idsSplitButton-outline",
    },
    fullWidth: { true: "idsSplitButton-fullWidth", false: null },
  },
});

/**
 * A busy split button disables its menu button, which drops focus to the body.
 * The action button restores its own focus, so this one covers the menu side:
 * focus returns there unless it or a pointer went elsewhere meanwhile.
 */
function useMenuFocus(
  area: React.RefObject<HTMLElement | null>,
  trigger: React.RefObject<HTMLButtonElement | null>,
  loading: boolean
) {
  const inMenu = React.useRef(false);
  const restore = React.useRef(false);
  useClientLayoutEffect(() => {
    const button = trigger.current;
    if (!button) return;
    const doc = button.ownerDocument;
    const active = doc.activeElement;
    const idle = !active || active === doc.body || active === doc.documentElement;
    if (!loading) {
      if (restore.current && !button.disabled && idle) button.focus({ preventScroll: true });
      restore.current = false;
      return;
    }
    // Focus on an item of the closing menu counts as the menu button's.
    restore.current =
      inMenu.current && (idle || !!area.current?.contains(active));
    if (!restore.current) return;
    const moved = (event: Event) => {
      if (!area.current?.contains(event.target as Node)) restore.current = false;
    };
    doc.addEventListener("focusin", moved, true);
    doc.addEventListener("pointerdown", moved, true);
    return () => {
      doc.removeEventListener("focusin", moved, true);
      doc.removeEventListener("pointerdown", moved, true);
    };
  }, [loading]);
  return inMenu;
}

/** A primary action beside a menu of related actions. ref and native props go to the action button. */
export const SplitButton = React.forwardRef<HTMLButtonElement, SplitButtonProps>(
  function SplitButton(
    {
      children,
      menu,
      onSelect,
      menuLabel,
      menuPlacement = "bottom-end",
      variant = "default",
      color = "primary",
      size: sizeProp,
      fullWidth = false,
      loading = false,
      disabled = false,
      className,
      classNames,
      ...props
    },
    ref
  ) {
    const group = React.useContext(ButtonGroupContext);
    const size = useControlSize(group?.size ?? sizeProp);
    const text = useGroupMessages("splitButton", koMessages, enMessages);
    const blocked = disabled || loading;
    const [open, setOpen] = React.useState(false);
    if (open && blocked) setOpen(false);
    const area = React.useRef<HTMLSpanElement>(null);
    const trigger = React.useRef<HTMLButtonElement>(null);
    const inMenu = useMenuFocus(area, trigger, loading);
    const busy = React.useRef(loading);
    busy.current = loading;
    return (
      <ButtonGroupContext.Provider value={null}>
        <div role="group" className={splitButtonClasses({ variant, fullWidth, className })}>
          <Button
            {...props}
            ref={ref}
            variant={variant}
            color={color}
            size={size}
            loading={loading}
            disabled={disabled}
            className={`idsSplitButton-action${classNames?.action ? ` ${classNames.action}` : ""}`}
          >
            {children}
          </Button>
          <span
            ref={area}
            className="idsSplitButton-menu"
            onFocus={() => {
              inMenu.current = true;
            }}
            onBlur={(event) => {
              // Disabling the button or hiding its menu while busy blurs without a new target.
              if (busy.current && !event.relatedTarget) return;
              inMenu.current = event.currentTarget.contains(event.relatedTarget as Node | null);
            }}
          >
            <DropdownMenu
              size={size}
              placement={menuPlacement}
              open={open && !blocked}
              onOpenChange={setOpen}
              onSelect={onSelect}
              classNames={{ popup: classNames?.popup }}
              trigger={
                <IconButton
                  ref={trigger}
                  label={
                    menuLabel ??
                    (typeof children === "string" ? text.menu(children) : text.menuUnnamed)
                  }
                  variant={variant}
                  color={color}
                  size={size}
                  disabled={blocked}
                  className={`idsSplitButton-trigger${classNames?.trigger ? ` ${classNames.trigger}` : ""}`}
                >
                  <KeyboardArrowDownIcon />
                </IconButton>
              }
            >
              {menu}
            </DropdownMenu>
          </span>
        </div>
      </ButtonGroupContext.Provider>
    );
  }
);
