import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";

export type SpinnerSize = "sm" | "md" | "lg" | "xl";

/** Diameter in px. Matches --_ids-spinner-size in spinner.css. */
export const spinnerSizes = { sm: 16, md: 24, lg: 32, xl: 48 } as const;

export interface SpinnerCommonProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * 높이. sm·md·lg·xl 순으로 16·24·32·48px입니다.
   * @defaultValue md
   */
  size?: "sm" | "md" | "lg" | "xl";
  /**
   * 표시 색. inherit은 주변 글자색을 따릅니다.
   * @defaultValue primary
   */
  color?: "primary" | "neutral" | "inverse" | "inherit";
  /**
   * 진행 중인 작업의 접근 가능한 이름.
   * @defaultValue 로딩 중
   */
  label?: string;
  /**
   * 한 주기의 시간(ms). 양의 유한수가 아니면 기본값을 씁니다.
   * @defaultValue 1000
   */
  speed?: number;
  /**
   * 처음 표시하기 전 대기 시간(ms). 기다리는 동안에도 자리를 유지합니다.
   * @defaultValue 0
   */
  delay?: number;
}

export const spinnerClasses = cva("idsSpinner-root", {
  variants: {
    size: {
      sm: "idsSpinner-sm",
      md: "idsSpinner-md",
      lg: "idsSpinner-lg",
      xl: "idsSpinner-xl",
    },
    color: {
      primary: "idsSpinner-primary",
      neutral: "idsSpinner-neutral",
      inverse: "idsSpinner-inverse",
      inherit: "idsSpinner-inherit",
    },
  },
});

/** What one shape draws inside the shared status element. */
export interface SpinnerShape {
  className: string;
  /** Private CSS values. undefined keeps the default of the size in spinner.css. */
  vars?: Record<`--_ids-spinner-${string}`, string | number | undefined>;
  children: React.ReactNode;
}

/** Limits a number to the range; anything but a finite number of 0 or more keeps the default. */
export function bounded(value: number | undefined, min: number, max: number) {
  return value !== undefined && Number.isFinite(value) && value >= 0
    ? Math.min(max, Math.max(min, value))
    : undefined;
}

export const px = (value: number | undefined) =>
  value === undefined ? undefined : `${Number(value.toFixed(2))}px`;

/**
 * The status element every shape shares. Spinner renders it directly as well, so
 * changing its variant keeps the element, its ref and an elapsed delay.
 */
export function SpinnerRoot({
  size = "md",
  color = "primary",
  label: labelProp,
  speed = 0,
  delay = 0,
  shape,
  rootRef,
  className,
  style,
  ...props
}: SpinnerCommonProps & { shape: SpinnerShape; rootRef: React.ForwardedRef<HTMLSpanElement> }) {
  const text = useLocale().messages.spinner;
  const delayed = Number.isFinite(delay) && delay > 0;
  return (
    <span
      {...props}
      ref={rootRef}
      role="status"
      aria-label={labelProp ?? text.loading}
      data-delayed={delayed || undefined}
      className={spinnerClasses({ size, color, className: [shape.className, className] })}
      style={{
        "--ids-spinner-duration": Number.isFinite(speed) && speed > 0 ? `${speed}ms` : undefined,
        animationDelay: delayed ? `${delay}ms` : undefined,
        ...shape.vars,
        ...style,
      } as React.CSSProperties}
    >
      {shape.children}
    </span>
  );
}
