import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";
import { areaPath, linePath, runPoints, type ChartValue } from "./chart-math";
import { useDataProblem, useWidth } from "./chart-parts";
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
}

const sparkline = cva("idsSparkline-root", {
  variants: { neutral: { true: "idsSparkline-neutral" } },
});

/** A trend without axis, legend or tab stop. Each one has its own scale. */
export const Sparkline = React.forwardRef<HTMLSpanElement, SparklineProps>(function Sparkline(
  { label, data, curve = "linear", area = false, color = "primary", height = 24, endMarker = true, formatValue, className, ...props }, ref,
) {
  const { locale, messages: { chart: text } } = useLocale();
  const [plotRef, width] = useWidth();
  const values = data.map((value): ChartValue => (Number.isFinite(value) ? value : null));
  useDataProblem("Sparkline", label, [
    data.some((value) => value != null && !Number.isFinite(value)) && "숫자가 아닌 값을 '없음'으로 표시합니다.",
  ]);
  const known = values.filter((value): value is number => value !== null);
  const format = (value: ChartValue) => (value === null ? text.noValue : formatValue?.(value) ?? value.toLocaleString(locale));
  const root = { ...props, ref, className: sparkline({ neutral: color === "neutral", className }) };
  const slot = color === "neutral" ? undefined : color === "primary" ? 1 : color.slice(-1);
  if (!known.length) return <span {...root}><span className="idsChart-note" style={{ minHeight: height }}>{text.noTrend}</span></span>;

  // Room for the dot, so the first and last values are never cut.
  const pad = 4;
  const low = area ? Math.min(0, ...known) : Math.min(...known);
  const range = (area ? Math.max(0, ...known) : Math.max(...known)) - low;
  const x = (index: number) => (values.length > 1 ? pad + ((width - 2 * pad) * index) / (values.length - 1) : width / 2);
  const y = (value: number) => (range ? height - pad - ((value - low) / range) * (height - 2 * pad) : area ? height - pad : height / 2);
  const parts = runPoints(values, x, y);
  const lastPart = parts[parts.length - 1], last = lastPart[lastPart.length - 1];
  return (
    <span {...root} role="img" aria-label={`${label}: ${values.map(format).join(", ")}`}>
      <span ref={plotRef} className="idsSparkline-plot">
        <svg className="idsChart-svg" data-slot={slot} viewBox={width > 0 ? `0 0 ${width} ${height}` : undefined} style={{ height: width > 0 ? "auto" : height }} aria-hidden="true">
          {width > 2 * pad && (
            <>
              {area && parts.map((points, part) => <path key={part} className="idsChart-area" d={areaPath(points, y(0), curve)} />)}
              <path className="idsSparkline-line" d={linePath(parts, curve)} />
              {/* A value between two gaps has no line, so it gets a dot of its own. */}
              {parts.map((points, part) => points.length === 1 && points[0] !== last && <circle key={part} className="idsSparkline-dot" cx={points[0].x} cy={points[0].y} r={1.5} />)}
              {(endMarker || lastPart.length === 1) && <circle className="idsSparkline-dot" cx={last.x} cy={last.y} r={3} />}
            </>
          )}
        </svg>
      </span>
    </span>
  );
});
