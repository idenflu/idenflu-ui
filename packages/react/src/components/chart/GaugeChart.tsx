import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";
import { ChartShapes } from "./ChartShapes";
import { chartNumber } from "./chart-numbers";
import { textWidth } from "./chart-math";
import type { ChartReferenceBand } from "./chart-types";

export interface GaugeChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "color"> {
  /** Name of the quantity being measured. */
  label: string;
  /** Raw reading. null is missing, and an out-of-range reading keeps its number. */
  value: number | null;
  min?: number;
  max?: number;
  /** A tick and a numeric target below the current reading. */
  target?: number;
  /** Ranges on an outer track. The last matching range supplies the visible status. */
  bands?: readonly ChartReferenceBand[];
  /** Maximum width in pixels. */
  size?: number;
  /** CSS color of the reading arc. */
  color?: string;
  formatValue?: (value: number) => string;
  motion?: boolean;
}

const gauge = cva("idsChart-root idsGaugeChart-root");
// Degrees clockwise from the top of the dial.
const rotation = (fraction: number) => fraction * 210 - 105;
const point = (fraction: number, radius: number) => {
  const angle = (rotation(fraction) - 90) * Math.PI / 180;
  return `${120 + radius * Math.cos(angle)} ${104 + radius * Math.sin(angle)}`;
};
const arc = (from: number, to: number, radius: number) => to > from
  ? `M${point(from, radius)}A${radius} ${radius} 0 ${(to - from) * 210 > 180 ? 1 : 0} 1 ${point(to, radius)}`
  : "";

/** A read-only meter. Exact numbers and the active band are available without color or a pointer. */
export const GaugeChart = React.forwardRef<HTMLDivElement, GaugeChartProps>(function GaugeChart({
  label, value, min = 0, max = 100, target, bands = [], size = 240, color, formatValue, motion = true, className, style, ...props
}, ref) {
  const { locale, messages: { chart: text } } = useLocale();
  const seen = React.useRef(false);
  const format = formatValue ?? chartNumber(locale);
  const root = { ...props, ref, className: gauge({ className }), style: { maxWidth: size, ...style } };
  if (value === null || !Number.isFinite(value) || !Number.isFinite(max - min) || max <= min) {
    return <div {...root} role="img" aria-label={`${label}, ${text.noValue}`}><span className="idsChart-empty">{label} · {text.noValue}</span></div>;
  }
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const part = (n: number) => (clamp(n) - min) / (max - min);
  const reading = format(value);
  const goal = target !== undefined && Number.isFinite(target) ? target : null;
  const note = goal === null ? "" : `${text.target} ${format(goal)}`;
  const ranges = bands.filter(({ from, to }) => Number.isFinite(from) && Number.isFinite(to) && to > from && from < max && to > min);
  const status = ranges.filter(({ from, to }) => value >= from && value <= to).pop()?.label;
  const bounds = [format(min), format(max)];
  const fit = (name: string, width: number, em: number) => Math.min(em, width / Math.max(1, textWidth(name, 1)));
  return (
    <div {...root} role="meter" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={clamp(value)}
      aria-valuetext={[reading, status, note].filter(Boolean).join(", ")}>
      <div className="idsGaugeChart-label">{label}</div>
      <svg viewBox="0 0 240 158" className="idsChart-svg" aria-hidden="true">
        <path d={arc(0, 1, 86)} className="idsGaugeChart-track" />
        {ranges.map(({ from, to, tone }, index) => (
          <path key={index} className="idsGaugeChart-zone" data-tone={tone} d={arc(part(from), part(to), 101)} />
        ))}
        <ChartShapes ids={["reading"]} values={[part(value)]} scale={{ min: 0, max: 1 }} motion={motion} seen={seen}>
          {([n], _clip, shown) => <path className="idsGaugeChart-reading" style={{ stroke: color }} d={arc(0, n! * shown, 86)} />}
        </ChartShapes>
        {goal !== null && goal >= min && goal <= max && (
          <rect className="idsGaugeChart-target" x="119" y="6" width="2" height="27" transform={`rotate(${rotation(part(goal))} 120 104)`} />
        )}
        <text x="120" y="98" textAnchor="middle" className="idsGaugeChart-value" style={{ fontSize: fit(reading, 134, 28) }}>{reading}</text>
        {note && <text x="120" y="119" textAnchor="middle" style={{ fontSize: fit(note, 118, 13) }}>{note}</text>}
        {bounds.map((name, index) => <text key={index} x={index ? 232 : 8} y="151" textAnchor={index ? "end" : "start"}
          style={{ fontSize: fit(name, 96, 12) }}>{name}</text>)}
      </svg>
      {status && <span className="idsGaugeChart-label">{status}</span>}
    </div>
  );
});
