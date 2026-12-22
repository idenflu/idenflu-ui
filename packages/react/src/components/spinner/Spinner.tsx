import * as React from "react";
import { SpinnerRing, ringSizes, spinnerClasses } from "./SpinnerRing";
import { useLocale } from "../locale/LocaleProvider";

export interface SpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: "sm" | "md" | "lg" | "xl";
  /** Indicator color. Defaults to "primary". */
  color?: "primary" | "neutral" | "inverse" | "inherit";
  variant?: "ring" | "dual" | "dots" | "bars";
  label?: string;
  /** Milliseconds per cycle. Defaults to 1000. */
  speed?: number;
  /** Wait this many milliseconds before showing the indicator, reserving its space. */
  delay?: number;
  /** Ring and dual stroke width in px, capped at a quarter of the diameter. */
  thickness?: number;
  /** Show the background circle. On by default for ring, off for dual. */
  track?: boolean;
}

export const Spinner = React.forwardRef<
  HTMLSpanElement,
  SpinnerProps
>(function Spinner({
  size = "md",
  color = "primary",
  variant = "ring",
  label: labelProp,
  speed = 0,
  delay = 0,
  thickness = 0,
  track = variant === "ring",
  className,
  style,
  ...props
}, ref) {
  const text = useLocale().messages.spinner;
  const label = labelProp ?? text.loading;
  const marks = variant === "dots" || variant === "bars";
  const delayed = Number.isFinite(delay) && delay > 0;
  return (
    <span
      {...props}
      ref={ref}
      role="status"
      aria-label={label}
      data-delayed={delayed || undefined}
      className={spinnerClasses({ size, color, variant, className })}
      style={{
        "--spinner-duration": Number.isFinite(speed) && speed > 0 ? `${speed}ms` : undefined,
        animationDelay: delayed ? `${delay}ms` : undefined,
        ...style,
      } as React.CSSProperties}
    >
      {marks ? (
        <>
          <span aria-hidden="true" className="idsSpinner-mark" />
          <span aria-hidden="true" className="idsSpinner-mark" />
          <span aria-hidden="true" className="idsSpinner-mark" />
        </>
      ) : (
        <SpinnerRing
          size={size}
          dual={variant === "dual"}
          track={track}
          thickness={Number.isFinite(thickness) && thickness > 0 ? Math.min(thickness, ringSizes[size][0] / 4) : undefined}
        />
      )}
    </span>
  );
});
