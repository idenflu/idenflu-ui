import * as React from "react";
import { cva } from "class-variance-authority";
import type { SpinnerProps } from "./Spinner";

export const ringSizes = {
  sm: [16, 2],
  md: [24, 2.5],
  lg: [32, 3],
  xl: [48, 4],
} as const;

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
    variant: {
      ring: "idsSpinner-ring",
      dual: "idsSpinner-dual",
      dots: "idsSpinner-dots",
      bars: "idsSpinner-bars",
    },
  },
});

export function SpinnerRing({
  size,
  dual,
  track = true,
  thickness: strokeWidth = ringSizes[size][1],
}: Pick<SpinnerProps, "track" | "thickness"> & { size: keyof typeof ringSizes; dual?: boolean }) {
  const [diameter] = ringSizes[size];
  const circle = { cx: diameter / 2, cy: diameter / 2, r: (diameter - strokeWidth) / 2 };
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="100%"
      height="100%"
      viewBox={`0 0 ${diameter} ${diameter}`}
      fill="none"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    >
      {track && <circle className="idsSpinner-track" {...circle} />}
      <g className="idsSpinner-wheel">
        <circle className="idsSpinner-arc" {...circle} pathLength={100} />
        {dual && <circle className="idsSpinner-arc" {...circle} pathLength={100} />}
      </g>
    </svg>
  );
}

// Button and DataGrid already announce their own loading state.
export function DecorativeRing({
  size = "md",
  color = "primary",
  className,
}: Pick<SpinnerProps, "size" | "color" | "className">) {
  return (
    <span aria-hidden="true" className={spinnerClasses({ size, color, variant: "ring", className })}>
      <SpinnerRing size={size} />
    </span>
  );
}
