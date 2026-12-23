import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";
import { runs, type ChartValue } from "./chart-math";
import { useDataProblem, useWidth } from "./chart-parts";

export interface SparklineProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children" | "color"> {
  /** Accessible name, such as "최근 8주 접수". */
  label: string;
  /** Values in order. null breaks the line. */
  data: readonly (number | null)[];
  /** Fills down to zero. Without it the line uses its own range and claims no quantity. */
  area?: boolean;
  /** neutral keeps the numbers of a table row first. */
  color?: "primary" | "neutral";
  /** Height in pixels. */
  height?: number;
  /** Dot on the last value. */
  endMarker?: boolean;
  /** Value with its unit for screen readers. */
  formatValue?: (value: number) => string;
}

const sparkline = cva("idsSparkline-root", {
  variants: { color: { primary: null, neutral: "idsSparkline-neutral" } },
});

/** A trend without axis, legend or tab stop. Each one has its own scale. */
export const Sparkline = React.forwardRef<HTMLSpanElement, SparklineProps>(function Sparkline(
  { label, data, area = false, color = "primary", height = 24, endMarker = true, formatValue, className, ...props }, ref,
) {
  const { locale, messages: { chart: text } } = useLocale();
  const [plotRef, width] = useWidth();
  const values = data.map((value): ChartValue => (Number.isFinite(value) ? value : null));
  useDataProblem("Sparkline", label, [
    data.some((value) => value != null && !Number.isFinite(value)) && "숫자가 아닌 값을 '없음'으로 표시합니다.",
  ]);
  const known = values.filter((value): value is number => value !== null);
  const format = (value: ChartValue) => (value === null ? text.noValue : formatValue?.(value) ?? value.toLocaleString(locale));
  const root = { ...props, ref, className: sparkline({ color, className }) };
  if (!known.length) return <span {...root}><span className="idsChart-note" style={{ minHeight: height }}>{text.noTrend}</span></span>;

  // Room for the dot, so the first and last values are never cut.
  const pad = 4;
  const low = area ? Math.min(0, ...known) : Math.min(...known);
  const range = (area ? Math.max(0, ...known) : Math.max(...known)) - low;
  const x = (index: number) => (values.length > 1 ? pad + ((width - 2 * pad) * index) / (values.length - 1) : width / 2);
  const y = (value: number) => (range ? height - pad - ((value - low) / range) * (height - 2 * pad) : area ? height - pad : height / 2);
  const point = (index: number) => `${x(index)} ${y(values[index] ?? 0)}`;
  const parts = runs(values);
  const last = values.reduce<number>((found, value, index) => (value === null ? found : index), 0);
  return (
    <span {...root} role="img" aria-label={`${label}: ${values.map(format).join(", ")}`}>
      <span ref={plotRef} className="idsSparkline-plot">
        <svg className="idsChart-svg" viewBox={width > 0 ? `0 0 ${width} ${height}` : undefined} style={{ height: width > 0 ? "auto" : height }} aria-hidden="true">
          {width > 2 * pad && (
            <>
              {area && parts.map((run) => (
                <path key={run[0]} className="idsChart-area" d={`M${x(run[0])} ${y(0)}${run.map((index) => `L${point(index)}`).join("")}L${x(run[run.length - 1])} ${y(0)}Z`} />
              ))}
              <path className="idsSparkline-line" d={parts.map((run) => run.map((index, i) => `${i ? "L" : "M"}${point(index)}`).join("")).join("")} />
              {/* A value between two gaps has no line, so it gets a dot of its own. */}
              {parts.map((run) => run.length === 1 && run[0] !== last && <circle key={run[0]} className="idsSparkline-dot" cx={x(run[0])} cy={y(values[run[0]] ?? 0)} r={1.5} />)}
              {(endMarker || parts[parts.length - 1].length === 1) && <circle className="idsSparkline-dot" cx={x(last)} cy={y(values[last] ?? 0)} r={3} />}
            </>
          )}
        </svg>
      </span>
    </span>
  );
});
