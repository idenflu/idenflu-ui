import * as React from "react";
import { spinnerClasses, spinnerSizes, type SpinnerCommonProps, type SpinnerSize } from "./SpinnerRoot";

const strokeWidths = { sm: 2, md: 2.5, lg: 3, xl: 4 } as const;

export interface CircleOptions {
  size?: SpinnerSize;
  thickness?: number;
  track?: boolean;
}

/** The size's stroke width, or a custom one of up to a quarter of the diameter. */
export function strokeOf(size: SpinnerSize, thickness = 0) {
  return Number.isFinite(thickness) && thickness > 0
    ? Math.min(thickness, spinnerSizes[size] / 4)
    : strokeWidths[size];
}

export function SpinnerRing({
  size,
  strokeWidth = strokeWidths[size],
  track,
  dual,
}: { size: SpinnerSize; strokeWidth?: number; track?: boolean; dual?: boolean }) {
  const diameter = spinnerSizes[size];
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
}: Pick<SpinnerCommonProps, "size" | "color" | "className">) {
  return (
    <span aria-hidden="true" className={spinnerClasses({ size, color, className: ["idsSpinner-ring", className] })}>
      <SpinnerRing size={size} track />
    </span>
  );
}
