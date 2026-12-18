import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";
import { XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";

export interface ChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: Size;
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "danger";
  /** rounded follows --control-radius; pill rounds both ends. Defaults to rounded. */
  shape?: "rounded" | "pill";
  /** Shows a close button after the label. The chip body is then not a button. */
  closable?: boolean;
  /** Accessible name of the close button. */
  closeLabel?: string;
  /** Called when the close button is clicked. The caller removes the chip. */
  onClose?: React.MouseEventHandler<HTMLButtonElement>;
}

const chipClasses = cva("idsChip-root", {
  variants: {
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
      color = "neutral",
      shape = "rounded",
      closable = false,
      closeLabel,
      onClose,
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
    const classes = chipClasses({ color, shape, className });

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
    const closeName =
      closeLabel ??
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
          aria-label={closeName}
          onClick={onClose}
        >
          <XIcon />
        </button>
      </span>
    );
  }
);
