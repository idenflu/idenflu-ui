import * as React from "react";
import { NovaSpinner, type NovaSpinnerProps } from "../nova-spinner/NovaSpinner";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";

export interface SpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: "sm" | "md" | "lg";
  /**
   * Indicator color. Defaults to "primary". With variant="nova", primary uses the
   * NOVA brand palette and neutral or inverse use NovaSpinner's matching variant.
   */
  color?: "primary" | "neutral" | "inverse";
  variant?: "ring" | "dual" | "dots" | "bars" | "nova";
  label?: string;
  speed?: number;
}

type SpinnerColor = NonNullable<SpinnerProps["color"]>;
const novaVariants: Record<SpinnerColor, NonNullable<NovaSpinnerProps["variant"]>> = {
  primary: "brand",
  neutral: "neutral",
  inverse: "inverse",
};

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
      nova: "idsSpinner-nova",
    },
  },
});

export const Spinner = ({
  size = "md",
  color = "primary",
  variant = "ring",
  label: labelProp,
  speed,
  className,
  style,
  ...props
}: SpinnerProps) => {
  const text = useLocale().messages.spinner;
  const label = labelProp ?? text.loading;
  if (variant === "nova")
    return (
      <NovaSpinner
        {...props}
        size={{ sm: 16, md: 24, lg: 32 }[size]}
        variant={Object.prototype.hasOwnProperty.call(novaVariants, color) ? novaVariants[color] : "brand"}
        label={label}
        speed={speed}
        className={className}
        style={style}
      />
    );
  const marks = variant === "dots" || variant === "bars";
  const duration =
    speed !== undefined && Number.isFinite(speed) && speed > 0
      ? `${speed}ms`
      : "1200ms";
  return (
    <span
      {...props}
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
};
