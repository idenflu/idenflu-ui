import * as React from "react";
import { cva } from "class-variance-authority";
import { type Size } from "../../shared/types";
import { overlayPosition, type BadgeAnchorOffset } from "./offset";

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

type BadgeCommonProps = BadgeSpanProps & {
  /** Inherits the surrounding size when omitted. */
  size?: Size;
  /** Defaults to danger on a count or a dot over a target, else to neutral. */
  color?: BadgeColor;
  /** Caps count, or a numeric child of a text badge. A value above max renders as `${max}+`. */
  max?: number;
};

/** A text badge or, with dot, a standalone dot. Prefer a read-only Chip for new status text. */
type BadgeTextProps =
  | {
      dot?: false;
      count?: never;
      offset?: never;
      children?: React.ReactNode;
      variant?: BadgeVariant;
      /** rounded follows --control-radius; pill rounds both ends. Defaults to rounded. */
      shape?: "rounded" | "pill";
    }
  | {
      dot: true;
      count?: never;
      offset?: never;
      children?: never;
      variant?: never;
      shape?: never;
    };

/**
 * A count or dot over the top right corner of its target. The overlay is
 * hidden from assistive technology and ignores the pointer, so the target
 * keeps its own name, clicks and keyboard behaviour.
 */
type BadgeTargetProps = {
  /**
   * Physical offsets in pixels. Each axis of a given offset defaults to top or
   * right at 0px. When omitted, a dot sits at top 0px and right 0px and a
   * count at top -6px and right -4px so it covers less of the target.
   */
  offset?: BadgeAnchorOffset;
  shape?: never;
} & (
  | {
      /** Shown over the target. 0 or less hides the overlay and keeps the target mounted. */
      count: number;
      /** Shows a dot instead of the number while count is above 0. */
      dot?: boolean;
      /** The target the count is attached to. */
      children?: React.ReactNode;
      /** Defaults to fill. */
      variant?: BadgeVariant;
    }
  | {
      /**
       * Pass the boolean itself (dot={hasUnread}) so the target stays mounted
       * and keeps focus while the dot comes and goes.
       */
      dot: boolean;
      count?: never;
      /** The target element the dot is attached to. */
      children: React.ReactElement;
      variant?: never;
    }
);

export type BadgeProps = BadgeCommonProps & (BadgeTextProps | BadgeTargetProps);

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
    count: { true: "idsBadge-count", false: null },
  },
});

const anchorClasses = cva("idsBadge-anchor");

/* A count without an offset moves out of the corner so the target stays visible. */
const countOffset: BadgeAnchorOffset = { top: -6, right: -4 };

export const Badge = React.forwardRef<
  HTMLSpanElement,
  BadgeProps
>(function Badge({
  size,
  color,
  variant,
  shape = "rounded",
  dot,
  count,
  offset,
  max,
  children,
  className,
  ...props
}, ref) {
  const spanProps = {
    ...Object.fromEntries(
      Object.entries(props).filter(([name]) => !/^on[A-Z]/.test(name))
    ),
    tabIndex: undefined,
    contentEditable: undefined,
    draggable: undefined,
    dangerouslySetInnerHTML: undefined,
  };
  const sizeProps = size === undefined ? {} : { "data-size": size };
  const hasChildren =
    children !== undefined && children !== null && typeof children !== "boolean";
  /*
   * A count, an offset or dot={true} makes the children the target. So does an
   * explicit dot={false} around a single element: the wrapper then stays the
   * same while the dot comes and goes, and the target is not remounted.
   */
  const attached =
    count !== undefined ||
    offset !== undefined ||
    dot === true ||
    (dot === false && React.isValidElement(children));

  if (!attached) {
    return (
      <span
        {...spanProps}
        ref={ref}
        {...sizeProps}
        className={badgeClasses({
          color: color ?? "neutral",
          variant: variant ?? "default",
          shape,
          className,
        })}
      >
        {badgeContent(children, max)}
      </span>
    );
  }

  const countable = count !== undefined && count > 0;
  const showDot = dot === true && (count === undefined || countable);
  const capped =
    max !== undefined && Number.isFinite(max) && countable && count > max;
  const indicatorClass = (extra?: string) =>
    showDot
      ? badgeClasses({ color: color ?? (hasChildren ? "danger" : "neutral"), dot: true, className: extra })
      : badgeClasses({
          color: color ?? "danger",
          variant: variant ?? "fill",
          shape: "pill",
          count: true,
          className: extra,
        });
  const content = showDot ? null : capped ? `${max}+` : count;

  // Without a target the dot or count stands alone, as the dot always has.
  if (!hasChildren) {
    if (!showDot && !countable) return null;
    return (
      <span {...spanProps} ref={ref} {...sizeProps} className={indicatorClass(className)}>
        {content}
      </span>
    );
  }

  return (
    <span {...spanProps} ref={ref} className={anchorClasses({ className })}>
      {children}
      {(showDot || countable) && (
        <span
          className="idsBadge-overlay"
          aria-hidden="true"
          style={overlayPosition(
            offset ?? (showDot ? undefined : countOffset)
          )}
        >
          <span {...sizeProps} className={indicatorClass()}>
            {content}
          </span>
        </span>
      )}
    </span>
  );
});
