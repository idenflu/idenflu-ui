import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { type Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { Spinner } from "../spinner/Spinner";

export type ButtonVariant = "default" | "outline" | "ghost";
export type ButtonColor = "primary" | "secondary" | "danger";
export type ButtonSize = Size;

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  color?: ButtonColor;
  size?: ButtonSize;
  fullWidth?: boolean;
  iconOnly?: boolean;
  loading?: boolean;
}

const buttonClasses = cva("idsControl idsButton-root", {
  variants: {
    variant: {
      default: "idsButton-default",
      outline: "idsButton-outline",
      ghost: "idsButton-ghost",
    },
    color: {
      primary: "idsButton-primary",
      secondary: "idsButton-secondary",
      danger: "idsButton-danger",
    },
    fullWidth: { true: "idsButton-fullWidth", false: null },
    iconOnly: { true: "idsButton-icon", false: null },
    loading: { true: "idsButton-loading", false: null },
  },
});

/**
 * Loading disables the button, and browsers then move its focus to the body.
 * A button that had focus when loading began takes it back when loading ends,
 * unless focus or a pointer went elsewhere meanwhile or the button is gone.
 */
function useLoadingFocus(
  button: React.RefObject<HTMLButtonElement | null>,
  focused: React.RefObject<boolean>,
  loading: boolean
) {
  const restore = React.useRef(false);
  useClientLayoutEffect(() => {
    const element = button.current;
    if (!element) return;
    const doc = element.ownerDocument;
    const idle = (active: Element | null) =>
      !active || active === doc.body || active === doc.documentElement;
    if (!loading) {
      if (restore.current && !element.disabled && idle(doc.activeElement))
        element.focus({ preventScroll: true });
      restore.current = false;
      focused.current = doc.activeElement === element;
      return;
    }
    restore.current =
      doc.activeElement === element ||
      (focused.current && idle(doc.activeElement));
    if (!restore.current) return;
    const moved = (event: Event) => {
      if (!element.contains(event.target as Node)) restore.current = false;
    };
    doc.addEventListener("focusin", moved, true);
    doc.addEventListener("pointerdown", moved, true);
    return () => {
      doc.removeEventListener("focusin", moved, true);
      doc.removeEventListener("pointerdown", moved, true);
    };
  }, [loading]);
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "default",
      color = "primary",
      size: sizeProp,
      fullWidth = false,
      iconOnly = false,
      loading = false,
      disabled,
      children,
      className,
      type = "button",
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) {
    const size = useControlSize(sizeProp);
    const element = React.useRef<HTMLButtonElement>(null);
    // Stays true only when loading disabled the button and took its focus. The
    // render-time copy is current even if that blur fires during the commit.
    const focused = React.useRef(false);
    const busy = React.useRef(loading);
    busy.current = loading;
    React.useImperativeHandle(ref, () => element.current!, []);
    useLoadingFocus(element, focused, loading);
    return (
      <button
        {...props}
        ref={element}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || props["aria-busy"]}
        data-size={size}
        className={buttonClasses({
          variant,
          color,
          fullWidth,
          iconOnly,
          loading,
          className,
        })}
        onFocus={(event) => {
          focused.current = true;
          onFocus?.(event);
        }}
        onBlur={(event) => {
          focused.current = busy.current && event.currentTarget.disabled;
          onBlur?.(event);
        }}
      >
        {loading ? (
          <>
            <span className="idsButton-loadingLabel">{children}</span>
            <Spinner
              size="sm"
              color="neutral"
              aria-hidden="true"
              className="idsButton-spinner"
            />
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);
