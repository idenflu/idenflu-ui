import * as React from "react";
import { cva } from "class-variance-authority";
import type { BarChartSeries } from "./BarChart";
import { axisLabels, legendPlace, linePath, runPoints, runs, slotCount, textWidth, valueScale, wrapLabel, type ChartValue, type Rect } from "./chart-math";
import { ChartGuides, ChartLegend, ChartPlot, markerPath, rootStyle, seriesColor, useChartData, useSlots, useWidth } from "./chart-parts";
import { BarPattern, BarShape, type BarLook } from "./ChartBar";
import { ChartShapes } from "./ChartShapes";
import type { ChartBaseProps, ChartCurve } from "./chart-types";
import type { LineChartSeries } from "./LineChart";

export interface ComboChartBarSeries<Key extends string = string> extends BarChartSeries<Key> {
  type: "bar";
  /** Value axis of the series. right adds a second axis, for another unit only. */
  axis?: "left" | "right";
}

export interface ComboChartLineSeries<Key extends string = string> extends LineChartSeries<Key> {
  type: "line";
  /** Value axis of the series. right adds a second axis, for another unit only. */
  axis?: "left" | "right";
}

export type ComboChartSeries<Key extends string = string> = ComboChartBarSeries<Key> | ComboChartLineSeries<Key>;

export interface ComboChartAxis {
  /** Unit or short name above the axis, such as "건" or "%". */
  label?: string;
  /** auto narrows the axis to the data and a pair sets both ends. An axis with bars always holds zero. */
  domain?: "zero" | "auto" | readonly [min: number, max: number];
  /** Value with its unit, for the tooltip and screen readers. */
  formatValue?: (value: number) => string;
  /** Short value on the axis. */
  formatTick?: (value: number) => string;
}

export interface ComboChartProps<T> extends Omit<ChartBaseProps<T>, "referenceLine"> {
  /** Bars and lines in the order of the legend. Lines are always drawn over the bars. */
  series: readonly ComboChartSeries<Extract<keyof T, string>>[];
  leftAxis?: ComboChartAxis;
  /** Used only while a series has `axis: "right"`. */
  rightAxis?: ComboChartAxis;
  /** How every line gets from one value to the next. */
  curve?: ChartCurve;
  /** Widest bar in pixels. */
  maxBarSize?: number;
}

const comboChart = cva("idsChart-root idsComboChart-root");
const noAxis: ComboChartAxis = {};

/** Bars and lines over the same categories, on one value axis or two. The ref points to the chart root. */
export const ComboChart = React.forwardRef(function ComboChart<T>(props: ComboChartProps<T>, ref: React.ForwardedRef<HTMLDivElement>) {
  const {
    label, data, categoryKey, series, leftAxis = noAxis, rightAxis = noAxis, curve = "linear", maxBarSize = 28, legend = "auto", legendAlign,
    grid = true, height: plotHeight = 150, motion = true, className, classNames, tooltip: _tooltip,
    // Read by useChartData. Listed here so they stay off the root element.
    formatCategory, formatCategoryTick, formatCategoryDetail, formatValue, formatTick: _formatTick, value, defaultValue, onValueChange,
    "aria-describedby": describedBy, colors, style, ...rest
  } = props;
  const isMuted = (item: ComboChartSeries) => item.type === "bar" && item.tone === "muted";
  const colored = series.filter((item) => !isMuted(item));
  const slotOf = useSlots(colored, slotCount);
  const chart = useChartData("ComboChart", props, series.map((item) => item.key), [
    colored.length > slotCount && `계열이 ${colored.length}개입니다. 색은 ${slotCount}개까지 구분되므로 나머지를 묶거나 차트를 나누세요.`,
  ]);
  const { text, ids, names, ticks, details, values, selection } = chart;
  const [plotRef, width, plotNode] = useWidth();
  const [rulerRef, measured] = useWidth();
  const [rootRef, rootWidth] = useWidth();
  const id = React.useId(), seen = React.useRef(false);
  const em = measured || 12;
  const root = { ...rest, ref, className: comboChart({ className }), style: rootStyle(colors, style) };
  if (!data.length || !series.length) {
    return <div {...root}><p className="idsChart-empty" style={{ minHeight: plotHeight }}>{text.noData}</p></div>;
  }

  const count = ids.length, active = selection.index;
  const isRight = (item: ComboChartSeries) => item.axis === "right";
  const dual = series.some(isRight);
  const axisOf = (right: boolean) => {
    const options = right ? rightAxis : leftAxis;
    const drawn = series.flatMap((item, column) => (isRight(item) !== right ? [] : [...(item.type === "bar" ? [0] : []), ...values[column].filter((value) => value !== null)]));
    const scale = valueScale(drawn, options.domain ?? "zero");
    const tick = options.formatTick ?? chart.formatTick;
    return {
      label: options.label, scale, tick, size: scale.max - scale.min, tickWidth: Math.max(...scale.ticks.map((value) => textWidth(tick(value), em))),
      full: (value: ChartValue) => (value === null || !options.formatValue ? chart.formatFull(value) : options.formatValue(value)),
    };
  };
  const left = axisOf(false), right = dual ? axisOf(true) : null;
  const axes = series.map((item) => (isRight(item) ? right! : left));
  const full = (column: number, index: number) => axes[column].full(values[column][index]);

  // The units stand above the numbers they belong to.
  const units = [left.label, right?.label].map((unit) => (unit ? wrapLabel(unit, Math.max(0, width / 2 - 0.5 * em), em)[0] : undefined));
  const top = (units.some(Boolean) ? 2.2 : 0.8) * em, base = top + plotHeight;
  const start = left.tickWidth + 0.9 * em, stop = width - (right ? right.tickWidth + 0.9 * em : 4);
  const step = Math.max(0, stop - start) / count;
  const center = (index: number) => start + (index + 0.5) * step;
  const y = (part: number) => base - part * plotHeight;
  const zero = axes.map(({ scale, size }) => -scale.min / size);

  const bars = series.flatMap((item, column) => (item.type === "bar" ? [column] : []));
  const lines = series.flatMap((item, column) => (item.type === "line" ? [column] : []));
  const lanes = Math.max(1, bars.length);
  const gap = lanes === 1 ? 0 : step >= 24 ? 4 : step >= 10 ? 1 : 0.5;
  const bar = Math.max(1, Math.min(maxBarSize, (step - Math.min(12, step * 0.35) - (lanes - 1) * gap) / lanes));
  const group = lanes * bar + (lanes - 1) * gap;
  const lane = (index: number, at: number) => center(index) - group / 2 + at * (bar + gap);
  const thin = width > 0 && bar < 4;

  const name = id.replace(/[^\w-]/g, "");
  const lookOf = (item: ComboChartSeries): BarLook => {
    const slot = isMuted(item) ? slotCount : slotOf(item.key);
    return slot === slotCount ? { tone: "muted" } : { tone: "emphasis", slot: slot + 1, pattern: slot ? `${name}-pattern-${slot + 1}` : undefined };
  };
  /** A line past the last color starts over, because a muted line would look like a guide. */
  const lineSlot = (item: ComboChartSeries) => slotOf(item.key) % slotCount;
  // The mark in the legend and the tooltip has the form of its series: a block for bars and a line with its point.
  const mark = (item: ComboChartSeries) => (item.type === "bar" ? (
    <svg className="idsChart-svg idsChart-mark" width="20" height="12" aria-hidden="true">
      <BarShape {...lookOf(item)} color={item.color} x={4} y={0} width={12} height={12} thin={thin} />
    </svg>
  ) : (
    <svg className="idsChart-svg idsChart-mark" width="20" height="12" aria-hidden="true" data-slot={lineSlot(item) + 1} data-dash={item.dash} style={seriesColor(item.color)}>
      <path className="idsLineChart-line" d="M0 6H20" />
      <path className="idsChart-marker" d={markerPath(lineSlot(item), 10, 6, 4)} />
    </svg>
  ));
  const sideName = (item: ComboChartSeries) => (isRight(item) ? text.rightAxis : text.leftAxis);
  /** Which numbers a series belongs to. One axis needs no name. */
  const axisName = (item: ComboChartSeries, column: number) => (dual ? [sideName(item), axes[column].label].filter(Boolean).join(" ") : "");
  const axesId = `${id}-axes`;

  const labels = axisLabels({ short: ticks, full: names, center, width, em });
  const detailLabels = details && labels.length === count ? axisLabels({ short: details, full: details, center, width, em }) : null;
  const showDetails = detailLabels?.length === count;
  // Bars of losses reach below zero, where the names keep clear of them.
  const total = base + (2 + (showDetails ? 1.35 : 0)) * em;
  // A bar of zero and a missing one look the same without a text.
  const blanks = bars.flatMap((column, at) => values[column].flatMap((value, index) => {
    if (value) return [];
    const written = value === null ? text.noValue : axes[column].tick(value);
    return textWidth(written, em) > (lanes === 1 ? step : bar + gap) ? [] : [{ key: `${ids[index]}-${series[column].key}`, value, written, x: lane(index, at) + bar / 2, y: y(zero[column]) - 0.5 * em }];
  }));
  const ends = lines.map((column) => new Set(runs(values[column]).flatMap((run) => [run[0], run[run.length - 1]])));
  const known = ids.map((_, index) => lines.some((column) => values[column][index] !== null));
  const from = center(known.indexOf(true)) - 8, to = center(known.lastIndexOf(true)) + 8;
  const place = legendPlace(legend, rootWidth, series.map((item, column) => `${item.label} ${axisName(item, column)}`), em);
  const marks = (index: number): Rect => {
    const half = Math.max(group / 2, 6);
    return { x: center(index) - half, y: top, width: 2 * half, height: plotHeight };
  };

  return (
    <div {...root} data-legend={legend === "none" ? undefined : place}>
      {legend !== "none" && (
        <ChartLegend align={legendAlign} className={classNames?.legend}>
          {series.map((item, column) => (
            <span className="idsChart-key" key={item.key}>
              {mark(item)}{item.label}{dual && <span className="idsComboChart-axisName">{axisName(item, column)}</span>}
            </span>
          ))}
        </ChartLegend>
      )}
      <span ref={rootRef} className="idsChart-measure" aria-hidden="true"><span ref={rulerRef} className="idsChart-ruler" /></span>
      {dual && <span id={axesId} hidden>{series.map((item, column) => `${item.label}, ${axisName(item, column)}`).join(". ")}</span>}
      <ChartPlot
        ref={plotRef}
        className={classNames?.plot}
        describedBy={[describedBy, dual && axesId].filter(Boolean).join(" ") || undefined}
        itemAt={(at) => Math.floor((at.x - start) / (step || 1))}
        height={total}
        node={plotNode}
        describe={(index) => series.map((item, column) => `${item.label} ${full(column, index)}`).join(", ")}
        rows={(index) => series.map((item, column) => ({
          key: item.key, mark: mark(item), label: dual ? `${item.label} · ${sideName(item)}` : item.label, value: full(column, index),
        }))}
        tooltipClassName={classNames?.tooltip}
        {...{ label, chart, marks, width }}
      >
        <defs>
          {bars.map((column) => {
            const { pattern, slot = 1 } = lookOf(series[column]);
            return pattern && <BarPattern key={pattern} id={pattern} slot={slot} />;
          })}
        </defs>
        {active !== null && <rect className="idsChart-band" x={center(active) - step / 2 + 1} width={Math.max(0, step - 2)} y={1} height={Math.max(0, base - 1)} />}
        <ChartGuides from={start} to={stop} scale={left.scale} grid={grid} format={left.tick} position={(tick) => y((tick - left.scale.min) / left.size)} />
        {/* Only the left axis has guides. Two sets of them would not meet and belong to no number. */}
        {right?.scale.ticks.map((tick) => {
          const at = Math.round(y((tick - right.scale.min) / right.size)) + 0.5;
          return (
            <g key={tick} data-axis="right">
              <line className="idsChart-baseline" x1={stop} x2={stop + 4} y1={at} y2={at} />
              <text className="idsChart-axis" x={stop} dx="0.6em" y={at} dy="0.35em">{right.tick(tick)}</text>
            </g>
          );
        })}
        {units.map((unit, side) => unit && (
          <text key={side} className="idsChart-axis" data-unit={side ? "right" : "left"} x={side ? width : 0} y={0.95 * em} textAnchor={side ? "end" : "start"}>{unit}</text>
        ))}
        <ChartShapes
          ids={series.flatMap((item) => ids.map((id) => JSON.stringify([item.key, id])))}
          // Parts of the plot height, so both axes move together: a bar from its zero, a point from the bottom.
          values={series.flatMap((item, column) => values[column].map((value) =>
            (value === null ? null : (item.type === "bar" ? value : value - axes[column].scale.min) / axes[column].size)))}
          scale={{ min: 0, max: 1 }}
          reveal={lines.length && known.includes(true) ? (shown) => `M${from} 0H${from + (to - from) * shown}V${total}H${from}Z` : undefined}
          {...{ motion, seen }}
        >
          {(drawn, clipPath, shown) => {
            const partOf = (column: number) => drawn.slice(column * count, (column + 1) * count);
            return (
              <>
                {bars.map((column, at) => {
                  const item = series[column];
                  return partOf(column).map((part, index) => {
                    if (!part) return null;
                    const tip = y(zero[column] + part * shown), foot = y(zero[column]);
                    return (
                      <BarShape
                        key={`${item.key}-${ids[index]}`} {...lookOf(item)} color={item.color} series={item.key} end={part < 0 ? "bottom" : "top"} thin={thin}
                        x={lane(index, at)} y={Math.min(tip, foot)} width={bar} height={Math.max(0.5, Math.abs(tip - foot))}
                      />
                    );
                  });
                })}
                {lines.map((column, at) => {
                  const item = series[column] as ComboChartLineSeries, slot = lineSlot(item), parts = partOf(column);
                  const path = linePath(runPoints(parts, center, y), curve);
                  return (
                    <g key={item.key} data-slot={slot + 1} data-series={item.key} data-dash={item.dash} style={seriesColor(item.color)}>
                      <path className="idsComboChart-casing" d={path} clipPath={clipPath} />
                      <path className="idsLineChart-line" d={path} clipPath={clipPath} />
                      {parts.map((part, index) => part !== null && (
                        <path
                          key={index}
                          className="idsChart-marker"
                          // Every value has its point until they would touch.
                          data-quiet={!(step >= 14 || index === active || ends[at].has(index)) || undefined}
                          d={markerPath(slot, center(index), y(part), index === active ? 5 : 4)}
                          clipPath={clipPath}
                        />
                      ))}
                    </g>
                  );
                })}
              </>
            );
          }}
        </ChartShapes>
        {blanks.map(({ key, value, written, x, y }) => (
          <text key={key} className={value === null ? "idsChart-axis" : "idsChart-value"} x={x} y={y} textAnchor="middle">{written}</text>
        ))}
        {labels.map(({ index, text: name, x }) => (
          <text key={index} className="idsChart-axis" data-active={index === active || undefined} x={x} y={base} dy="1.6em" textAnchor="middle">{name}</text>
        ))}
        {showDetails && detailLabels!.map(({ index, text: name, x }) => (
          <text key={index} className="idsChart-detail" x={x} y={base} dy="2.95em" textAnchor="middle">{name}</text>
        ))}
      </ChartPlot>
    </div>
  );
  // forwardRef drops type parameters, so the cast keeps ComboChart generic over its row type.
}) as unknown as <T>(props: ComboChartProps<T> & React.RefAttributes<HTMLDivElement>) => React.ReactElement | null;
