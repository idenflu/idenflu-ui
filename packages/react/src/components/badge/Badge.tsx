import * as React from "react";
import { cva } from "class-variance-authority";
import { type Size } from "../../shared/types";

/**
 * info marks ongoing, in-review and informational states and keeps the blue
 * status steps. primary follows the brand steps for explicit brand emphasis.
 */
export type BadgeColor =
  | "neutral"
  | "info"
  | "primary"
  | "success"
  | "warning"
  | "danger";
export type BadgeVariant = "default" | "fill";

type BadgeSpanProps = Omit<
  React.HTMLAttributes<HTMLSpanElement>,
  | `on${string}`
  | "children"
  | "color"
  | "tabIndex"
  | "contentEditable"
  | "draggable"
  | "dangerouslySetInnerHTML"
>;

type BadgeContentProps = {
  dot?: false;
  children?: React.ReactNode;
  variant?: BadgeVariant;
  /** rounded follows --control-radius; pill rounds both ends. Defaults to rounded. */
  shape?: "rounded" | "pill";
};

export type BadgeProps = BadgeSpanProps & {
  /** Inherits the surrounding size when omitted. */
  size?: Size;
  color?: BadgeColor;
  /** Caps a numeric child. A value above max renders as `${max}+`. */
  max?: number;
} & (
    | BadgeContentProps
    | { dot: true; children?: never; variant?: never; shape?: never }
  );

const badgeContent = (children: React.ReactNode, max: number | undefined) => {
  if (max === undefined || !Number.isFinite(max)) return children;
  const value =
    typeof children === "number"
      ? children
      : typeof children === "string" &&
        children.trim() !== "" &&
        Number.isFinite(Number(children))
      ? Number(children)
      : undefined;
  if (value === undefined || value <= max) return children;
  return `${max}+`;
};

const badgeClasses = cva("idsBadge-root", {
  variants: {
    color: {
      neutral: "idsBadge-neutral",
      info: "idsBadge-info",
      primary: "idsBadge-primary",
      success: "idsBadge-success",
      warning: "idsBadge-warning",
      danger: "idsBadge-danger",
    },
    variant: { default: "idsBadge-default", fill: "idsBadge-fill" },
    shape: { rounded: null, pill: "idsBadge-pill" },
    dot: { true: "idsBadge-dot", false: null },
  },
});

export const Badge = React.forwardRef<
  HTMLSpanElement,
  BadgeProps
>(function Badge({
  size,
  color = "neutral",
  variant = "default",
  shape = "rounded",
  dot = false,
  max,
  children,
  className,
  ...props
}, ref) {
  const spanProps = Object.fromEntries(
    Object.entries(props).filter(([name]) => !/^on[A-Z]/.test(name))
  );
  return (
    <span
      {...spanProps}
      ref={ref}
      tabIndex={undefined}
      contentEditable={undefined}
      draggable={undefined}
      dangerouslySetInnerHTML={undefined}
      {...(size === undefined ? {} : { "data-size": size })}
      className={badgeClasses({
        color,
        variant: dot ? null : variant,
        shape: dot ? null : shape,
        dot,
        className,
      })}
    >
      {dot ? null : badgeContent(children, max)}
    </span>
  );
});
