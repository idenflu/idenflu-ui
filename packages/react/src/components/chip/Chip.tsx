import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";
import { XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";

/**
 * info marks ongoing, in-review and informational states and keeps the blue
 * status steps. primary follows the brand steps for explicit brand emphasis.
 */
export type ChipColor =
  | "neutral"
  | "info"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger";

/** soft is a tinted background, outline a bordered transparent one, fill a solid one. */
export type ChipVariant = "soft" | "outline" | "fill";

/**
 * Props of a Chip that renders a button: one that selects (onClick,
 * onClickCapture or aria-pressed), removes (closable or onClose) or sets a
 * native button attribute such as type, form, name or value. Pass
 * type="button" to keep a button without a handler. Without any of them the
 * Chip is a read-only span and takes ChipDisplayProps.
 */
export interface ChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** A read-only Chip inherits the surrounding size when omitted. Others default to md. */
  size?: Size;
  color?: ChipColor;
  /**
   * Changes the appearance only. A read-only Chip defaults to soft; a
   * selectable or closable Chip keeps its bordered default when omitted.
   */
  variant?: ChipVariant;
  /** rounded follows --control-radius; pill rounds both ends. Defaults to rounded. */
  shape?: "rounded" | "pill";
  /**
   * Shows a close button after the label. The chip body is then not a button.
   * Defaults to true when onClose is set.
   */
  closable?: boolean;
  /** Accessible name of the close button. */
  closeLabel?: string;
  /** Called when the close button is clicked. The caller removes the chip. */
  onClose?: React.MouseEventHandler<HTMLButtonElement>;
}

/** Props of a read-only Chip, which renders a span outside the tab order. */
export interface ChipDisplayProps
  extends Omit<
      React.HTMLAttributes<HTMLSpanElement>,
      | "color"
      | "onClick"
      | "onClickCapture"
      | "aria-pressed"
      | "tabIndex"
      | "contentEditable"
    >,
    Pick<ChipProps, "size" | "color" | "variant" | "shape"> {
  /** Dims the Chip and sets aria-disabled. */
  disabled?: boolean;
  onClick?: never;
  onClickCapture?: never;
  "aria-pressed"?: never;
  closable?: false;
  onClose?: never;
}

/*
 * The read-only signature comes first so its ref resolves to the span. The
 * button signature stays last: React.ComponentProps<typeof Chip> reads it.
 */
type ChipComponent = {
  (
    props: ChipDisplayProps & React.RefAttributes<HTMLSpanElement>
  ): React.ReactElement | null;
  (
    props: ChipProps & React.RefAttributes<HTMLButtonElement>
  ): React.ReactElement | null;
  displayName?: string;
};

const chipClasses = cva("idsChip-root", {
  variants: {
    color: {
      neutral: "idsChip-neutral",
      info: "idsChip-info",
      primary: "idsChip-primary",
      secondary: "idsChip-secondary",
      success: "idsChip-success",
      warning: "idsChip-warning",
      danger: "idsChip-danger",
    },
    variant: {
      soft: "idsChip-soft",
      outline: "idsChip-outline",
      fill: "idsChip-fill",
    },
    shape: { rounded: null, pill: "idsChip-pill" },
  },
});

/* Native attributes that only a button takes. Setting one keeps the Chip a button. */
const buttonOnly = [
  "type",
  "form",
  "formAction",
  "formEncType",
  "formMethod",
  "formNoValidate",
  "formTarget",
  "name",
  "value",
] as const;

export const Chip = React.forwardRef<
  HTMLButtonElement | HTMLSpanElement,
  ChipProps
>(function Chip(
  {
    size,
    color = "neutral",
    variant,
    shape = "rounded",
    closable,
    closeLabel,
    onClose,
    className,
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

  if (closable ?? onClose !== undefined) {
    const label = typeof children === "string" ? children.trim() : "";
    const closeName =
      closeLabel ??
      props["aria-label"] ??
      (label ? text.removeLabel(label) : text.remove);

    return (
      <span
        className={`${chipClasses({ color, variant, shape, className })} idsChip-closable`}
        data-size={size ?? "md"}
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
          // Safari focuses a clicked button only when it has a tabindex.
          tabIndex={0}
          {...props}
          ref={ref as React.Ref<HTMLButtonElement>}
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

  if (
    onClick ||
    onClickCapture ||
    pressed !== undefined ||
    buttonOnly.some((name) => props[name] !== undefined)
  ) {
    return (
      <button
        {...props}
        ref={ref as React.Ref<HTMLButtonElement>}
        type={props.type ?? "button"}
        disabled={disabled}
        aria-pressed={pressed}
        onClick={onClick}
        onClickCapture={onClickCapture}
        dangerouslySetInnerHTML={dangerouslySetInnerHTML}
        data-size={size ?? "md"}
        className={chipClasses({ color, variant, shape, className })}
        style={style}
      >
        {children}
      </button>
    );
  }

  // Read-only: a span that stays outside the tab order and inherits the surrounding size.
  return (
    <span
      {...(props as React.HTMLAttributes<HTMLSpanElement>)}
      ref={ref as React.Ref<HTMLSpanElement>}
      tabIndex={undefined}
      contentEditable={undefined}
      aria-disabled={disabled || undefined}
      dangerouslySetInnerHTML={dangerouslySetInnerHTML}
      {...(size === undefined ? {} : { "data-size": size })}
      className={chipClasses({
        color,
        variant: variant ?? "soft",
        shape,
        className,
      })}
      style={style}
    >
      {children}
    </span>
  );
}) as ChipComponent;
