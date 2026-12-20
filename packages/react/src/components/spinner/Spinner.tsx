import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";

export interface SpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: "sm" | "md" | "lg";
  /** Indicator color. Defaults to "primary". */
  color?: "primary" | "neutral" | "inverse";
  variant?: "ring" | "dual" | "dots" | "bars";
  label?: string;
  speed?: number;
}

const spinnerClasses = cva("idsSpinner-root", {
  variants: {
    size: {
      sm: "idsSpinner-sm",
      md: "idsSpinner-md",
      lg: "idsSpinner-lg",
    },
    color: {
      primary: "idsSpinner-primary",
      neutral: "idsSpinner-neutral",
      inverse: "idsSpinner-inverse",
    },
    variant: {
      ring: "idsSpinner-ring",
      dual: "idsSpinner-dual",
      dots: "idsSpinner-dots",
      bars: "idsSpinner-bars",
    },
  },
});

export const Spinner = React.forwardRef<
  HTMLSpanElement,
  SpinnerProps
>(function Spinner({
  size = "md",
  color = "primary",
  variant = "ring",
  label: labelProp,
  speed,
  className,
  style,
  ...props
}, ref) {
  const text = useLocale().messages.spinner;
  const label = labelProp ?? text.loading;
  const marks = variant === "dots" || variant === "bars";
  const duration =
    speed !== undefined && Number.isFinite(speed) && speed > 0
      ? `${speed}ms`
      : "1200ms";
  return (
    <span
      {...props}
      ref={ref}
      role="status"
      aria-label={label}
      className={spinnerClasses({ size, color, variant, className })}
      style={
        { "--spinner-duration": duration, ...style } as React.CSSProperties
      }
    >
      {marks && (
        <>
          <span aria-hidden="true" className="idsSpinner-mark" />
          <span aria-hidden="true" className="idsSpinner-mark" />
          <span aria-hidden="true" className="idsSpinner-mark" />
        </>
      )}
    </span>
  );
});
