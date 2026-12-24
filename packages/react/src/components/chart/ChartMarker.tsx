import * as React from "react";
import { cva } from "class-variance-authority";
import { markerPath, markerShapes, seriesColor } from "./chart-parts";
import type { ChartMarkerShape } from "./chart-types";

export interface ChartMarkerProps extends Omit<React.SVGAttributes<SVGSVGElement>, "children" | "color"> {
  /** Use dash for the fifth item of a pie or proportion bar. */
  marker: ChartMarkerShape | "dash";
  /** Any CSS color instead of the color of the shape. */
  color?: string;
}

const chartMarker = cva("idsChart-svg idsChart-mark idsChartMarker-root");

/** The marker of a series beside its name in an app's own list or table. Decorative: the name is the text. */
export const ChartMarker = React.forwardRef<SVGSVGElement, ChartMarkerProps>(function ChartMarker(
  { marker, color, className, style, ...props }, ref,
) {
  const slot = marker === "dash" ? markerShapes.length : markerShapes.indexOf(marker);
  return (
    <svg
      width="12"
      height="12"
      aria-hidden="true"
      {...props}
      ref={ref}
      className={chartMarker({ className })}
      data-slot={slot + 1}
      style={{ ...seriesColor(color), ...style }}
    >
      <path className="idsChart-marker" d={markerPath(slot, 6, 6, 4.5)} />
    </svg>
  );
});
