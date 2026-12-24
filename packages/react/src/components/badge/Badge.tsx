import * as React from "react";
import { cva } from "class-variance-authority";
import { type Size } from "../../shared/types";
import { overlayPosition, type BadgeAnchorOffset } from "./offset";

/**
 * 진행 중, 검토 중과 안내에는 브랜드를 바꿔도 파란 상태색을 유지하는 info를, 브랜드
 * 강조에는 브랜드 색을 따르는 primary를 사용합니다.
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
  /**
   * 숫자 높이나 점 지름을 sm·md·lg로 정합니다. 생략하면 Button 같은 컨트롤 안에서 그 크기를 따릅니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * 표시의 상태 색입니다. primary는 브랜드 색을 따르고, info는 브랜드를 바꿔도 파란 상태색을
   * 유지합니다.
   * @defaultValue 숫자와 대상에 붙인 점은 'danger', 그 밖에는 'neutral'
   */
  color?: BadgeColor;
  /**
   * 표시할 최댓값입니다. count나 숫자로 된 텍스트가 이 값보다 크면 최댓값 뒤에 +를 붙입니다.
   * @defaultValue undefined
   */
  max?: number;
};

type BadgeTextProps =
  | {
      /**
       * false이거나 생략하면 children을 텍스트 배지로 표시합니다.
       * @defaultValue false
       */
      dot?: false;
      count?: never;
      offset?: never;
      /**
       * 배지에 표시할 짧은 상태나 숫자입니다. 새 상태 표시에는 읽기 전용 Chip을 사용하세요.
       * @defaultValue undefined
       */
      children?: React.ReactNode;
      /**
       * default는 연한 배경, fill은 진한 배경입니다.
       * @defaultValue 'default'
       */
      variant?: BadgeVariant;
      /**
       * rounded는 --ids-control-radius를 따르고, pill은 양끝을 둥글게 합니다.
       * @defaultValue 'rounded'
       */
      shape?: "rounded" | "pill";
    }
  | {
      /**
       * children 없이 점만 표시합니다. 보조 기술에 의미가 전달되도록 옆에 상태 문구를 함께
       * 둡니다.
       */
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
   * 대상 모서리에서 떨어진 물리적 거리(px)입니다. top과 bottom, right와 left 중 하나씩
   * 지정하며 생략한 축은 0px입니다. 음수는 대상 바깥쪽으로 옮깁니다.
   * @defaultValue 숫자는 top -6 · right -4, 점은 top 0 · right 0
   */
  offset?: BadgeAnchorOffset;
  shape?: never;
} & (
  | {
      /**
       * 대상 오른쪽 위에 표시할 개수입니다. 0 이하이면 표시만 숨기고 대상은 유지합니다. 보조
       * 기술에는 전달하지 않으므로 대상의 이름에 개수를 포함하세요.
       */
      count: number;
      /**
       * count가 0보다 클 때 숫자 대신 점을 표시합니다.
       * @defaultValue false
       */
      dot?: boolean;
      /**
       * 개수를 붙일 대상입니다. 생략하면 숫자만 표시합니다.
       * @defaultValue undefined
       */
      children?: React.ReactNode;
      /**
       * 숫자 배경을 fill은 진하게, default는 연하게 표시합니다. 점은 항상 채운 형태입니다.
       * @defaultValue 'fill'
       */
      variant?: BadgeVariant;
    }
  | {
      /**
       * 대상 오른쪽 위에 점을 표시합니다. dot={hasUnread}처럼 값을 그대로 전달하면 점이
       * 생기거나 사라져도 대상을 다시 만들지 않아 포커스를 유지합니다.
       */
      dot: boolean;
      count?: never;
      /** 점을 붙일 대상 요소 하나입니다. */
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
