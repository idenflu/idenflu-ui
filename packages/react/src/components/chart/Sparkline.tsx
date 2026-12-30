import { chartNumber } from "./chart-numbers";
import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";
import { areaPath, linePath, runPoints, type ChartValue } from "./chart-math";
import { useDataProblem, useWidth } from "./chart-parts";
import { ChartShapes } from "./ChartShapes";
import type { ChartCurve } from "./chart-types";

export interface SparklineProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children" | "color"> {
  /** Accessible name, such as "최근 8주 접수". */
  label: string;
  /** Values in order. null breaks the line. */
  data: readonly (number | null)[];
  /** How the line gets from one value to the next. smooth stays between both values, step keeps a value until the next one. */
  curve?: ChartCurve;
  /** Fills down to zero. Without it the line uses its own range and claims no quantity. */
  area?: boolean;
  /** Match a chart series by number. primary uses the first color. neutral keeps the numbers of a row first. */
  color?: "primary" | "neutral" | "series-1" | "series-2" | "series-3" | "series-4";
  /** Height in pixels. */
  height?: number;
  /** Dot on the last value. */
  endMarker?: boolean;
  /** Value with its unit for screen readers. */
  formatValue?: (value: number) => string;
  /**
   * Moves the shapes when they first appear and when values change. false shows every change at once.
   * Reduced motion and print always do.
   */
  motion?: boolean;
}

const sparkline = cva("idsSparkline-root", {
  variants: { neutral: { true: "idsSparkline-neutral" } },
});

/** A trend without axis, legend or tab stop. Each one has its own scale. */
export const Sparkline = React.forwardRef<HTMLSpanElement, SparklineProps>(function Sparkline(
  { label, data, curve = "linear", area = false, color = "primary", height = 24, endMarker = true, formatValue, motion = true, className, ...props }, ref,
) {
  const { locale, messages: { chart: text } } = useLocale();
  const [plotRef, width] = useWidth();
  const seen = React.useRef(false);
  const values = data.map((value): ChartValue => (Number.isFinite(value) ? value : null));
  useDataProblem("Sparkline", label, [
    data.some((value) => value != null && !Number.isFinite(value)) && "숫자가 아닌 값을 '없음'으로 표시합니다.",
  ]);
  const known = values.filter((value): value is number => value !== null);
  const amount = formatValue ?? chartNumber(locale);
  const format = (value: ChartValue) => (value === null ? text.noValue : amount(value));
  const root = { ...props, ref, className: sparkline({ neutral: color === "neutral", className }) };
  const slot = color === "neutral" ? undefined : color === "primary" ? 1 : color.slice(-1);
  if (!known.length) return <span {...root}><span className="idsChart-note" style={{ minHeight: height }}>{text.noTrend}</span></span>;

  // Room for the dot, so the first and last values are never cut.
  const pad = 4;
  const low = area ? Math.min(0, ...known) : Math.min(...known);
  const high = area ? Math.max(0, ...known) : Math.max(...known);
  // Equal values run through the middle, or along zero under an area.
  const room = Math.abs(low) || 1;
  const scale = high > low ? { min: low, max: high } : { min: area ? low : low - room, max: low + room };
  const x = (index: number) => (values.length > 1 ? pad + ((width - 2 * pad) * index) / (values.length - 1) : width / 2);
  const y = (value: number) => height - pad - ((value - scale.min) / (scale.max - scale.min)) * (height - 2 * pad);
  return (
    <span {...root} role="img" aria-label={`${label}: ${values.map(format).join(", ")}`}>
      <span ref={plotRef} className="idsSparkline-plot">
        <svg className="idsChart-svg" data-slot={slot} viewBox={width > 0 ? `0 0 ${width} ${height}` : undefined} style={{ height: width > 0 ? "auto" : height }} aria-hidden="true">
          {width > 2 * pad && (
            // Another number of points or another gap is another line, which is drawn at once.
            <ChartShapes ids={values.map((value, index) => `${index}${value === null ? " gap" : ""}`)} {...{ motion, seen, values, scale }}>
              {(drawn, _clip, shown) => {
                const parts = runPoints(drawn, x, y);
                const lastPart = parts[parts.length - 1], last = lastPart[lastPart.length - 1];
                return (
                  <g opacity={shown < 1 ? shown : undefined}>
                    {area && parts.map((points, part) => <path key={part} className="idsChart-area" d={areaPath(points, y(0), curve)} />)}
                    <path className="idsSparkline-line" d={linePath(parts, curve)} />
                    {/* A value between two gaps has no line, so it gets a dot of its own. */}
                    {parts.map((points, part) => points.length === 1 && points[0] !== last && <circle key={part} className="idsSparkline-dot" cx={points[0].x} cy={points[0].y} r={1.5} />)}
                    {(endMarker || lastPart.length === 1) && <circle className="idsSparkline-dot" cx={last.x} cy={last.y} r={3} />}
                  </g>
                );
              }}
            </ChartShapes>
          )}
        </svg>
      </span>
    </span>
  );
});
