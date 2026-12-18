import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";
import { XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";

export interface ChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: Size;
  variant?: "default";
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "danger";
  /** rounded follows --control-radius; pill rounds both ends. Defaults to rounded. */
  shape?: "rounded" | "pill";
  closable?: boolean;
  removeLabel?: string;
  onRemove?: React.MouseEventHandler<HTMLButtonElement>;
}

const chipClasses = cva("idsChip-root", {
  variants: {
    variant: {
      default: "idsChip-default",
    },
    color: {
      neutral: "idsChip-neutral",
      primary: "idsChip-primary",
      secondary: "idsChip-secondary",
      success: "idsChip-success",
      warning: "idsChip-warning",
      danger: "idsChip-danger",
    },
    shape: { rounded: null, pill: "idsChip-pill" },
  },
});

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  function Chip(
    {
      size = "md",
      variant = "default",
      color = "neutral",
      shape = "rounded",
      closable = false,
      removeLabel,
      onRemove,
      className,
      type = "button",
      children,
      dangerouslySetInnerHTML,
      disabled,
      onClick,
      onClickCapture,
      style,
      "aria-pressed": pressed,
      ...props
    },
    ref
  ) {
    const text = useLocale().messages.chip;
    const classes = chipClasses({ variant, color, shape, className });

    if (!closable) {
      return (
        <button
          {...props}
          ref={ref}
          type={type}
          disabled={disabled}
          aria-pressed={pressed}
          onClick={onClick}
          onClickCapture={onClickCapture}
          dangerouslySetInnerHTML={dangerouslySetInnerHTML}
          data-size={size}
          className={classes}
          style={style}
        >
          {children}
        </button>
      );
    }

    const label = typeof children === "string" ? children.trim() : "";
    const closeLabel =
      removeLabel ??
      props["aria-label"] ??
      (label ? text.removeLabel(label) : text.remove);

    return (
      <span
        className={`${classes} idsChip-closable`}
        data-size={size}
        style={style}
        aria-disabled={disabled}
      >
        <span
          className="idsChip-label"
          dangerouslySetInnerHTML={dangerouslySetInnerHTML}
        >
          {children}
        </span>
        <button
          {...props}
          ref={ref}
          type="button"
          disabled={disabled}
          className="idsChip-remove"
          aria-label={closeLabel}
          onClick={onRemove}
        >
          <XIcon />
        </button>
      </span>
    );
  }
);
