import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";
import { ChartGuides, ChartLegend, ChartPlot, rootStyle, useDataProblem, useSelection, useWidth } from "./chart-parts";
import { chartNumber } from "./chart-numbers";
import { axisLabels, niceScale, sumOf, textWidth } from "./chart-math";
import { ChartShapes } from "./ChartShapes";
import { chartTable, useChartExport } from "./ChartExport";
import type { ChartClassNames, ChartColors, ChartExportProps, ChartLegendAlign } from "./chart-types";

export type WaterfallChartItem = { id: string; label: string } & (
  | { type?: "change"; value: number }
  | { type: "start"; value: number }
  | { type: "total"; value?: never }
);

export interface WaterfallChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange">, ChartExportProps {
  label: string;
  /** A start, signed changes and computed totals. Start is optional and only valid first. */
  items: readonly WaterfallChartItem[];
  /** Total, increase and decrease, in order. */
  colors?: ChartColors;
  height?: number;
  maxBarSize?: number;
  grid?: boolean;
  legend?: "top" | "bottom" | "none";
  legendAlign?: ChartLegendAlign;
  valueLabels?: "auto" | "none";
  formatTick?: (value: number) => string;
  formatValue?: (value: number) => string;
  tooltip?: "axis" | "none";
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  motion?: boolean;
  classNames?: ChartClassNames;
}

const waterfall = cva("idsChart-root idsWaterfallChart-root");

function accumulate(items: readonly WaterfallChartItem[]) {
  let balance = 0;
  return items.map((item, index) => {
    const from = balance;
    const change = item.type !== "start" && item.type !== "total";
    if (change) balance = sumOf([from, item.value])!;
    else if (item.type === "start") balance = index === 0 ? item.value : NaN;
    const amount = change ? item.value : balance;
    return { from: change ? from : 0, to: balance, amount, change, slot: !change ? 1 : amount < 0 ? 3 : 2 };
  });
}

/** Floating changes between running totals. A subtotal never counts twice or resets the running value. */
export const WaterfallChart = React.forwardRef<HTMLDivElement, WaterfallChartProps>(function WaterfallChart({
  label, items, colors, height = 160, maxBarSize = 44, grid = true, legend = "top", legendAlign,
  valueLabels = "auto", formatTick, formatValue, tooltip = "axis", value, defaultValue, onValueChange,
  exportable, exportFormats, exportFileName, motion = true, className, classNames, style, "aria-describedby": describedBy, ...props
}, ref) {
  const { locale, messages: { chart: text } } = useLocale();
  const [plotRef, width, node] = useWidth();
  const [ruler, measured] = useWidth();
  const seen = React.useRef(false);
  const ids = items.map((item) => item.id), names = items.map((item) => item.label);
  const selection = useSelection(node, ids, tooltip !== "none", value, defaultValue, onValueChange);
  const { plain, control: exporter } = useChartExport(label, { exportable, exportFormats, exportFileName });
  const root = { ...props, ref, className: waterfall({ className }), style: rootStyle(colors, style) };
  const rows = accumulate(items);
  const invalid = rows.some(({ to }) => !Number.isFinite(to)) || new Set(ids).size !== ids.length;
  useDataProblem("WaterfallChart", label, [invalid && "시작값은 맨 앞에 한 번만 두고, 항목별로 고유한 id와 유한한 값을 지정하세요."]);
  if (invalid || !rows.length) return <div {...root}>{exporter(null)}<p className="idsChart-empty" style={{ minHeight: height }}>{text.noData}</p></div>;

  const totals = rows.map(({ to }) => to);
  const scale = niceScale(Math.min(0, ...totals), Math.max(0, ...totals), totals.every(Number.isInteger));
  const number = chartNumber(locale), tick = formatTick ?? number, full = formatValue ?? number;
  const em = measured || 12, left = Math.max(...scale.ticks.map((n) => textWidth(tick(n), em))) + em;
  const right = Math.max(left, width - 4), step = (right - left) / rows.length;
  const center = (index: number) => left + (index + 0.5) * step;
  const bar = Math.min(Math.max(1, maxBarSize), step * 0.62);
  const top = 1.7 * em, base = top + height;
  const y = (n: number) => base - (n - scale.min) / (scale.max - scale.min) * height;
  const labels = axisLabels({ short: names, full: names, center, width, em });
  const active = plain ? null : selection.index;
  const kinds = [text.total, text.increase, text.decrease];
  const amount = (index: number, format: (n: number) => string) => {
    const row = rows[index];
    return (row.change && row.amount > 0 ? "+" : "") + format(row.amount);
  };
  const numbers = valueLabels === "auto" ? rows.map((_, index) => amount(index, tick)) : [];
  const showNumbers = numbers.every((name) => textWidth(name, em) + 0.4 * em < step);
  const mark = (slot: number) => (
    <svg className="idsChart-svg idsChart-mark" width="10" height="10" aria-hidden="true">
      <rect className="idsWaterfallChart-bar" data-slot={slot} width="10" height="10" />
    </svg>
  );
  const values = rows.flatMap(({ from, to }) => [from, to]);
  const read = (index: number) => {
    const { slot, change, to, amount: delta } = rows[index];
    return [
      { key: "value", mark: mark(slot), label: change && !delta ? text.change : kinds[slot - 1], value: amount(index, full) },
      ...(change ? [{ key: "total", mark: null, label: text.total, value: full(to) }] : []),
    ];
  };
  return (
    <div {...root} data-legend={legend === "none" ? undefined : legend}>
      {legend !== "none" && <ChartLegend align={legendAlign} className={classNames?.legend}>
        {kinds.map((kind, index) => <span key={index} className="idsChart-key">{mark(index + 1)}{kind}</span>)}
      </ChartLegend>}
      {exporter(() => chartTable(text.categoryColumn, names, [
        { label: text.change, values: rows.map((row) => row.change ? row.amount : null) },
        { label: text.total, values: totals },
      ]))}
      <span className="idsChart-measure" aria-hidden="true"><span ref={ruler} className="idsChart-ruler" /></span>
      <ChartPlot
        ref={plotRef} label={label} className={classNames?.plot} tooltipClassName={classNames?.tooltip}
        chart={{ names, selection, text, details: null }} describedBy={describedBy} node={node} width={width} height={base + em * 3.6}
        itemAt={({ x }) => Math.floor((x - left) / (step || 1))}
        marks={(index) => ({ x: center(index) - bar / 2, y: 0, width: bar, height: base + 1.4 * em })}
        rows={read} describe={(index) => read(index).map((part) => part.label + " " + part.value).join(", ")}
      >
        {active !== null && <rect className="idsChart-band" x={center(active) - step / 2} y={1} width={step} height={base} />}
        <ChartGuides position={y} from={left} to={right} format={tick} scale={scale} grid={grid} />
        <ChartShapes motion={motion && !plain} ids={ids.flatMap((id) => [id + "-from", id + "-to"])} values={values} scale={scale} seen={seen}>
          {(drawn, _clip, shown) => rows.map(({ slot }, index) => {
            const start = y(drawn[index * 2]! * shown), end = y(drawn[index * 2 + 1]! * shown);
            const x = center(index) - bar / 2;
            return (
              <g key={ids[index]}>
                {index < rows.length - 1 && <line className="idsChart-reference" strokeDasharray="3 2" x1={x + bar} x2={x + step} y1={end} y2={end} />}
                <rect className="idsWaterfallChart-bar" data-slot={slot} x={x} y={Math.min(start, end)} width={bar} height={Math.abs(end - start)} />
              </g>
            );
          })}
        </ChartShapes>
        {showNumbers && numbers.map((name, index) => (
          <text key={ids[index]} className="idsChart-value" x={center(index)}
            y={y(rows[index].to)} dy={rows[index].amount < 0 ? "1.2em" : "-0.5em"} textAnchor="middle">{name}</text>
        ))}
        {labels.map(({ index, text: name, x }) => <text key={index} className="idsChart-axis" data-active={index === active || undefined}
          x={x} y={base} dy="3em" textAnchor="middle">{name}</text>)}
      </ChartPlot>
    </div>
  );
});
