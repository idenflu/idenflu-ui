import * as React from "react";
import { cva } from "class-variance-authority";
import { axisLabels, freePlace, legendPlace, near, niceScale, slotCount, sumOf, textWidth, wrapLabel, type ChartValue, type Rect } from "./chart-math";
import { ChartGuides, ChartLegend, ChartPlot, rootStyle, seriesColor, useChartData, useSlots, useWidth } from "./chart-parts";
import { BarPattern, BarShape, BarStrip, barPath, barSpacing, type BarLook } from "./ChartBar";
import { chartTable, useChartExport } from "./ChartExport";
import { ReferenceKey, ReferenceMarks, references } from "./ChartReferences";
import { ChartShapes } from "./ChartShapes";
import { ChartKey, ChartRangeControls, ShowAllSeries, togglePadding, useSeriesView } from "./chart-view";
import type { ChartBaseProps, ChartReferences, ChartExportProps, ChartViewClassNames, ChartViewProps } from "./chart-types";

export interface BarChartSeries<Key extends string = string> {
  /** Property of each row that holds the value. null means no data, unlike 0. */
  key: Key;
  label: string;
  /** muted is the quantity the emphasized series is compared with. The others get up to four colors in order. */
  tone?: "emphasis" | "muted";
  /** Any CSS color instead of the default one. */
  color?: string;
}

export interface BarChartProps<T> extends ChartBaseProps<T>, ChartReferences, ChartViewProps, ChartExportProps {
  classNames?: ChartViewClassNames;
  series: readonly BarChartSeries<Extract<keyof T, string>>[];
  /** Direction the bars grow. horizontal suits long names and rankings. */
  orientation?: "vertical" | "horizontal";
  /** Stacks parts that add up to one total, which is written at the end. */
  stacked?: boolean;
  /** Draws a 1px outline and lightens the muted fill. */
  bordered?: boolean;
  /** Widest bar in pixels. */
  maxBarSize?: number;
  /** auto leaves out numbers that would touch. */
  valueLabels?: "auto" | "none";
  /** Category values that are still being counted. */
  incompleteKeys?: readonly string[];
}

const barChart = cva("idsChart-root idsBarChart-root", {
  variants: { bordered: { true: "idsBarChart-bordered", false: null } },
});

interface Bar {
  series: number;
  /** Values the bar spans, from the baseline side to its end. */
  from: number;
  to: number;
  /** Space left before the next part of a stack. */
  gap: boolean;
  /** Only the end of a stack takes the corner radius. */
  outer: boolean;
}

/** Bars of one category from the baseline out. A stack keeps gains and losses on their own side. */
function barsOf(values: readonly ChartValue[], stacked: boolean): Bar[] {
  if (!stacked) return values.flatMap((value, series) => (value ? [{ series, from: 0, to: value, gap: false, outer: true }] : []));
  const ends = { up: 0, down: 0 };
  const bars = values.flatMap((value, series): Bar[] => {
    if (!value) return [];
    const side = value > 0 ? "up" : "down", from = ends[side];
    ends[side] += value;
    return [{ series, from, to: ends[side], gap: true, outer: false }];
  });
  for (const end of [ends.up, ends.down]) {
    const last = bars.find((bar) => bar.to === end);
    if (last) { last.gap = false; last.outer = true; }
  }
  return bars;
}

/** A text beside or inside the bars. */
interface Written {
  index: number;
  /** The series, or null for a total and for a category without any value. */
  column: number | null;
  value: ChartValue;
  text: string;
  box: Rect;
  /** Side of the box where the text starts. */
  anchor: "start" | "middle" | "end";
  inside?: boolean;
}

/** Compares quantities per category from a common zero. The ref points to the chart root. */
export const BarChart = React.forwardRef(function BarChart<T>(props: BarChartProps<T>, ref: React.ForwardedRef<HTMLDivElement>) {
  const {
    label, data, categoryKey, series: allSeries, orientation = "vertical", stacked = false, bordered = false, maxBarSize,
    valueLabels = "auto", legend = "auto", legendAlign, grid = true, referenceLine, referenceLines, referenceBands, incompleteKeys, height, motion = true, className, classNames,
    legendToggle = false, hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange, rangeSelection = false,
    exportable, exportFormats, exportFileName,
    tooltip: _tooltip,
    // Read by useChartData. Listed here so they stay off the root element.
    formatCategory, formatCategoryTick, formatCategoryDetail, formatValue, formatTick: _formatTick, value, defaultValue, onValueChange,
    range: _range, defaultRange: _defaultRange, onRangeChange: _onRangeChange,
    "aria-describedby": describedBy, colors, style, ...rest
  } = props;
  const across = orientation === "horizontal";
  const emphasized = allSeries.filter((item) => item.tone !== "muted");
  const slotOf = useSlots(emphasized, slotCount);
  const { plain, control: exporter } = useChartExport(label, { exportable, exportFormats, exportFileName });
  const view = useSeriesView(allSeries, { hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange }, plain);
  const [plotRef, width, plotNode] = useWidth();
  const chart = useChartData("BarChart", plotNode, props, allSeries.map((item) => item.key), [
    emphasized.some((item) => slotOf(item.key) === slotCount && !item.color)
      && `강조 계열이 ${emphasized.length}개입니다. 기본 색은 ${slotCount}개까지 구분하고 나머지는 비교 계열의 색으로 표시하므로 계열을 묶거나 차트를 나누세요.`,
    across && !!(rangeSelection || props.range || props.defaultRange) && "가로 막대는 구간을 확대하지 않고 모든 항목을 표시합니다.",
  ], !across);
  const { text, ids, names, ticks, details, formatTick, formatFull, selection, range } = chart;
  const series = view.columns.map((column) => allSeries[column]), values = view.columns.map((column) => chart.values[column]);
  const [rulerRef, measured] = useWidth();
  const [rootRef, rootWidth] = useWidth();
  const id = React.useId(), seen = React.useRef(false);
  // Server markup has no measured text, so it reserves the height of a 12px caption.
  const em = measured || 12;
  const count = ids.length;
  const root = { ...rest, ref, className: barChart({ bordered, className }), style: rootStyle(colors, style) };
  if (!count || !allSeries.length) {
    return <div {...root}>{exporter(null)}<p className="idsChart-empty" style={{ minHeight: height ?? 150 }}>{text.noData}</p></div>;
  }

  const limits = references({ referenceLines, referenceBands });
  const reference = referenceLine && Number.isFinite(referenceLine.value) ? referenceLine : null;
  const pending = new Set(incompleteKeys);
  const incomplete = (index: number) => pending.has(ids[index]);
  const anyIncomplete = ids.some((_, index) => incomplete(index));
  const name = id.replace(/[^\w-]/g, "");
  // A series past the last color looks like a muted one, so no color stands for two series.
  const lookOf = (item: BarChartSeries): BarLook => {
    const slot = item.tone === "muted" ? slotCount : slotOf(item.key);
    return slot === slotCount ? { tone: "muted" } : { tone: "emphasis", slot: slot + 1, pattern: slot ? `${name}-pattern-${slot + 1}` : undefined };
  };
  const mark = (item: BarChartSeries, thin = false) => (
    <svg className="idsChart-svg idsChart-mark" width="10" height="10" aria-hidden="true">
      <BarShape {...lookOf(item)} color={item.color} x={0} y={0} width={10} height={10} thin={thin} />
    </svg>
  );
  // Hidden series stay in a legend that can bring them back.
  const listed = legendToggle ? allSeries : series;
  const place = legendPlace(legend, rootWidth - (legendToggle ? togglePadding : 0), [
    ...listed.map((item) => item.label), ...(reference ? [reference.label] : []), ...(anyIncomplete ? [text.incompleteHint] : []),
    ...(legendToggle ? [text.showAllSeries] : []),
  ], em);
  const legendProps = { align: legendAlign, className: classNames?.legend, label: legendToggle && legend !== "none" ? text.seriesGroup(label) : undefined };
  const keys = (thin = false) => (
    <>
      {listed.map((item) => <ChartKey key={item.key} name={item.key} label={item.label} view={legendToggle ? view : undefined}>{mark(item, thin)}</ChartKey>)}
      {legendToggle && <ShowAllSeries hidden={series.length < allSeries.length} onShow={view.showAll}>{text.showAllSeries}</ShowAllSeries>}
    </>
  );
  const patterns = [...new Map(listed.map((item) => { const look = lookOf(item); return [look.pattern, look.slot] as const; }))];
  const measure = <span ref={rootRef} className="idsChart-measure" aria-hidden="true"><span ref={rulerRef} className="idsChart-ruler" /></span>;
  const rangeId = `${id}-range`;
  const rangeControls = !across && <ChartRangeControls id={rangeId} controls={rangeSelection} names={chart.allNames} className={classNames?.range} {...{ range, label, text }} />;
  if (!series.length) {
    return (
      <div {...root} data-legend={legend === "none" ? undefined : place}>
        {legend !== "none" && <ChartLegend {...legendProps}>{keys()}</ChartLegend>}
        {exporter(null)}
        {measure}
        {/* As high as the plot with its axis names, so the legend stays under the pointer. */}
        <p className="idsChart-empty" style={{ minHeight: `calc(${height ?? 150}px + 3.7em)` }}>{text.allSeriesHidden}</p>
        {rangeControls}
      </div>
    );
  }

  const rows = ids.map((_, index) => series.map((_, item) => values[item][index]));
  const bars = rows.map((row) => barsOf(row, stacked));
  const drawn = [0, ...bars.flat().map((bar) => bar.to), ...(reference ? [reference.value] : []), ...limits.values];
  const observed = values.flat().filter((item): item is number => item !== null);
  const scale = niceScale(Math.min(...drawn), Math.max(...drawn), [...observed, ...drawn].every(Number.isInteger));
  const negative = scale.min < 0;

  const lanes = stacked ? 1 : series.length;
  const summed = stacked && series.length > 1;
  // At this density not even a single digit fits. Avoid measuring thousands of omitted labels.
  const dense = !across && width > 0 && width / count < em * 0.6 && count > 100;
  const totals = summed ? rows.map(sumOf) : [];
  // The number at the end of a bar is the value of the axis there. A stack has an end for its gains and one for its losses.
  const ends = dense ? [] : rows.flatMap((row, index) => {
    const end = (value: ChartValue, column: number | null = null) => {
      const written = value === null ? text.noValue : formatTick(value);
      return { index, column, value, text: written, width: textWidth(written, em) };
    };
    if (row.every((item) => item === null)) return [end(null)];
    if (!summed) return row.map(end);
    const sides = [row.filter((item) => item! > 0), row.filter((item) => item! < 0)].filter((side) => side.length);
    return sides.length ? sides.map((side) => end(sumOf(side))) : [end(0)];
  });
  const numbers = ends.filter((item) => item.value !== null);
  const longest = Math.max(0, ...ends.map((item) => item.width));
  const longestNumber = Math.max(0, ...numbers.map((item) => item.width));
  const showNumbers = valueLabels === "auto";

  // Space around the plot, then the band of each category and the bars inside it.
  const nameWidth = across ? Math.min(width * 0.4, Math.max(...ticks.map((tick) => textWidth(tick, em)))) : 0;
  const numberSpace = across && showNumbers ? longest + 0.8 * em : 0;
  const left = across
    ? nameWidth + 0.8 * em + (negative ? numberSpace : 0)
    : (Math.max(...scale.ticks.map((tick) => textWidth(formatTick(tick), em))) + 0.9 * em);
  const right = width - (across ? Math.max(numberSpace, 1.6 * em) : 4);
  const top = across && !reference ? 0.4 * em : 1.7 * em;
  const thickness = maxBarSize ?? (lanes === 1 ? 20 : 14);
  const rowSize = lanes * thickness + (lanes - 1) * 2 + 14;
  const plotHeight = height ?? (across ? count * rowSize : 150);
  const base = top + plotHeight;
  const step = across ? plotHeight / count : Math.max(0, right - left) / count;
  const outerGap = Math.min(across ? 14 : 12, step * 0.35);
  const usualGap = lanes === 1 ? 0 : across ? 2 : step >= 24 ? 4 : step >= 10 ? 1 : 0.5;
  const { gap: tightGap, size: laneSize } = barSpacing(step, lanes, outerGap, usualGap, rangeSelection && !across);
  const limit = maxBarSize ?? (across ? thickness : stacked ? 40 : Math.min(40, Math.max(28, longest)));
  const room = stacked && !across ? step * 0.45 : laneSize;
  const bar = Math.min(Math.max(1, limit), room);
  // Bars of a group move apart when only that makes room for their numbers, and stay clearly closer than the next group.
  const crowded = showNumbers && lanes > 1 && (across ? bar + tightGap < 1.15 * em : step >= 24 && bar + tightGap < longestNumber + 1);
  const wideGap = (across ? 1.15 * em : longestNumber + 0.4 * em) - bar;
  const innerGap = crowded && 1.5 * wideGap <= step - lanes * bar - (lanes - 1) * wideGap ? wideGap : tightGap;

  const position = (number: number) => {
    const part = (number - scale.min) / (scale.max - scale.min);
    return across ? left + part * (right - left) : base - part * plotHeight;
  };
  const center = (index: number) => (across ? top : left) + (index + 0.5) * step;
  const lane = (index: number, item: number) =>
    center(index) + (stacked ? -bar / 2 : (item - lanes / 2) * (bar + innerGap) + innerGap / 2);
  const frame = (index: number, { series: item, from, to, gap }: Bar): Rect => {
    const start = Math.min(position(from), position(to)), full = Math.abs(position(to) - position(from));
    // The gap comes out of the part nearer the baseline, so a small part on top keeps its real size.
    const cut = gap && full > 2 ? 1 : 0, size = Math.max(0.5, full - cut);
    return across
      ? { x: start + (to < from ? cut : 0), y: lane(index, item), width: size, height: bar }
      : { x: lane(index, item), y: start + (to > from ? cut : 0), width: bar, height: size };
  };

  // Axis names. The state of an unfinished item joins its name when every name still fits.
  const note = (name: string, index: number) => (incomplete(index) ? `${name} · ${text.incomplete}` : name);
  const axis = { full: names, center, width, em };
  const noted = across ? null : axisLabels({ ...axis, short: ticks.map(note) });
  const noteOnAxis = !!noted && noted.length === count && noted.every((item) => item.text === note(ticks[item.index], item.index));
  const labels = across ? null : noteOnAxis ? noted! : axisLabels({ ...axis, short: ticks });
  const detailLabels = details && labels?.length === count ? axisLabels({ ...axis, short: details, full: details }) : null;
  const showDetails = !!detailLabels && detailLabels.length === count;
  const nameEvery = across ? Math.max(1, Math.ceil((1.5 * em) / step)) : 1;
  const nameLine = negative && !across ? 2.5 : 1.6;
  const total = base + (nameLine + 0.4 + (showDetails ? 1.35 : 0)) * em;
  const shownTicks = across && scale.ticks.some((tick, index) => index > 0 &&
    position(tick) - position(scale.ticks[index - 1]) < (textWidth(formatTick(tick), em) + textWidth(formatTick(scale.ticks[index - 1]), em)) / 2 + 0.5 * em);

  const drawnBars = dense && !reference ? [] : bars.flatMap((list, index) => list.map((entry) => frame(index, entry)));
  /** The place of a text at the end of its bar. `shift` moves it along the categories. */
  const atEnd = ({ width: size, ...item }: (typeof ends)[number], shift = 0): Written => {
    const end = position(item.value ?? 0), down = (item.value ?? 0) < 0;
    const middle = (item.column === null ? center(item.index) : lane(item.index, item.column) + bar / 2) + shift;
    return across
      ? { ...item, anchor: down ? "end" : "start", box: { x: down ? end - 0.4 * em - size : end + 0.4 * em, y: middle - 0.55 * em, width: size, height: 1.1 * em } }
      : { ...item, anchor: "middle", box: { x: middle - size / 2, y: end + (down ? 0.25 : -1.4) * em, width: size, height: 1.1 * em } };
  };
  /** Whether a text stays inside the plot and off every bar and the other texts. Bars of a group keep theirs closer. */
  const isFree = ({ box, index }: Written, others: readonly Written[], inGroup = 1) =>
    box.x >= (across ? nameWidth : left - 1) && box.x + box.width <= width
    && !drawnBars.some((other) => near(box, other, 1.5))
    && !others.some((other) => near(box, other.box, other.index === index ? inGroup : 0.25 * em));
  // All numbers or none, so a bar without one never looks like a special case.
  const atEnds = numbers.map((item) => atEnd(item));
  const numbered = showNumbers && atEnds.every((item, at) => isFree(item, atEnds.slice(at + 1)));
  /** Texts where there is no bar. Each finds its own room, also a little to the side of a bar next to it. */
  const settle = (items: typeof ends, taken: readonly Written[]) => {
    const placed: Written[] = [];
    for (const item of items) {
      const size = across ? 1.1 * em : item.width;
      const aside = Math.max(0, (size - bar) / 2 + 1.5 - innerGap), apart = Math.max(0, size + 0.25 * em - bar - innerGap);
      const place = [0, -aside, aside, apart * (item.column ?? 0)].map((shift) => atEnd(item, shift)).find((option) => {
        const middle = across ? option.box.y + option.box.height / 2 : option.box.x + option.box.width / 2;
        // Past the middle between two categories it would name the other one.
        return Math.abs(middle - center(item.index)) <= step / 2 && isFree(option, [...taken, ...placed], 0.25 * em);
      });
      if (place) placed.push(place);
    }
    return placed;
  };
  const gaps = showNumbers ? ends.filter((item) => item.value === null) : [];
  const missing = settle(gaps, numbered ? atEnds : atEnds.filter((item) => item.value === 0));
  // Without the numbers a zero looks like a missing value that found no room, so the zeros stay if all of them fit.
  const zeros = numbered || missing.length === gaps.length ? [] : numbers.filter((item) => item.value === 0);
  const settledZeros = settle(zeros, missing);
  // Parts of a stack are written inside, where they touch nothing.
  const parts = !showNumbers || !summed || (across && bar < 1.15 * em) ? [] : bars.flatMap((list, index) => list.flatMap((entry): Written[] => {
    const value = rows[index][entry.series], text = formatTick(value!), size = textWidth(text, em), box = frame(index, entry);
    if (across ? box.width < size + 8 : box.height <= 1.6 * em || size > bar + 3) return [];
    const middle = { x: box.x + (box.width - size) / 2, y: box.y + box.height / 2 - 0.55 * em, width: size, height: 1.1 * em };
    return [{ index, column: entry.series, value, text, box: middle, anchor: "middle", inside: true }];
  }));
  const written = [...parts, ...(numbered ? atEnds : settledZeros.length === zeros.length ? settledZeros : []), ...missing];

  const referenceAt = reference ? Math.round(position(reference.value)) + 0.5 : 0;
  const referenceWidth = reference ? textWidth(reference.label, em) : 0;
  let referencePlace: Rect | null = null;
  if (reference && width > 0) {
    const size = { width: referenceWidth, height: 1.3 * em };
    if (across) {
      referencePlace = { x: Math.min(width - referenceWidth, Math.max(0, referenceAt - referenceWidth / 2)), y: 0, ...size };
    } else {
      const taken = [...drawnBars, ...written.map(({ box }) => ({ ...box, x: box.x - 0.25 * em, width: box.width + 0.5 * em }))];
      const starts = [left + 4, right - referenceWidth, ...labels!.map(({ index }) => center(index) - step / 2 - referenceWidth / 2)]
        .filter((x) => x >= left && x + referenceWidth <= right);
      referencePlace = freePlace([-1.5 * em, 0.2 * em].flatMap((shift) =>
        starts.map((x) => ({ x, y: referenceAt + shift, ...size }))).filter((place) => place.y >= 0), taken);
      if (!referencePlace && legend === "none") referencePlace = { x: left + 4, y: Math.max(0, referenceAt - 1.5 * em), ...size };
    }
  }

  const active = range.draft || plain ? null : selection.index;
  const describe = (index: number) => [
    ...(incomplete(index) ? [text.incomplete] : []),
    ...series.map((item, column) => `${item.label} ${formatFull(values[column][index])}`),
    ...(summed ? [`${text.total} ${formatFull(totals[index])}`] : []),
  ].join(", ");
  const hatch = (column: number) => `${name}-hatch-${column}`;
  const looks = series.map(lookOf);
  const thin = width > 0 && bar < 4;
  const batch = thin && count * series.length > 300;
  const showHint = anyIncomplete && !noteOnAxis;
  const referenceId = `${id}-reference`;
  /** The bars of a category with their numbers, along the category axis. */
  const marks = (index: number): Rect => {
    const start = lane(index, 0), size = lane(index, lanes - 1) + bar - start;
    const tips = [position(0), ...bars[index].map((entry) => position(entry.to))], from = Math.min(...tips);
    const boxes = [
      across ? { x: from, y: start, width: Math.max(...tips) - from, height: size } : { x: start, y: top, width: size, height: plotHeight },
      ...written.filter((item) => item.index === index).map((item) => item.box),
    ];
    const x = Math.min(...boxes.map((box) => box.x)), y = Math.min(...boxes.map((box) => box.y));
    return { x, y, width: Math.max(...boxes.map((box) => box.x + box.width)) - x, height: Math.max(...boxes.map((box) => box.y + box.height)) - y };
  };

  return (
    <div {...root} data-legend={legend === "none" ? undefined : place}>
      {(legend !== "none" || showHint) && (
        <ChartLegend {...legendProps}>
          {legend !== "none" && keys(thin)}
          {legend !== "none" && reference && !referencePlace && width > 0 && (
            <span className="idsChart-key">
              <svg className="idsChart-svg idsChart-mark" width="12" height="10" aria-hidden="true"><line className="idsChart-reference" x1={0} x2={12} y1={5} y2={5} /></svg>
              {reference.label}
            </span>
          )}
          {showHint && <span className="idsChart-key">{text.incompleteHint}</span>}
        </ChartLegend>
      )}
      {exporter(() => chartTable(text.categoryColumn, names, series.map((item, column) => ({ label: item.label, values: values[column] }))))}
      {measure}
      {reference && <span id={referenceId} hidden>{text.reference(reference.label, formatFull(reference.value))}</span>}
      <ChartPlot
        ref={plotRef}
        className={classNames?.plot}
        describedBy={[describedBy, reference && referenceId, limits.values.length && id + "-limits", !across && (rangeSelection || range.zoomed) && rangeId].filter(Boolean).join(" ") || undefined}
        itemAt={({ x, y }) => Math.floor((across ? y - top : x - left) / (step || 1))}
        layout={across ? "down" : "across"}
        range={rangeSelection && !across ? range : undefined}
        height={total}
        node={plotNode}
        rows={(index) => [
          ...series.map((item, column) => ({ key: item.key, mark: mark(item, thin), label: item.label, value: formatFull(values[column][index]) })),
          ...(summed ? [{ key: `${id}-total`, mark: null, label: text.total, value: formatFull(totals[index]) }] : []),
        ]}
        note={(index) => (incomplete(index) ? text.incomplete : undefined)}
        tooltipClassName={classNames?.tooltip}
        {...{ label, chart, describe, marks, width }}
      >
        <defs>
          {anyIncomplete && series.map((item, column) => (
            <pattern key={item.key} id={hatch(column)} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect className="idsBarChart-hatchGround" width="6" height="6" />
              <rect className="idsBarChart-hatchLine" data-tone={looks[column].tone} data-slot={looks[column].slot} {...view.stateOf(item.key)} style={seriesColor(item.color)} width="2.6" height="6" />
            </pattern>
          ))}
          {patterns.map(([pattern, slot = 1]) => pattern && <BarPattern key={pattern} id={pattern} slot={slot} />)}
        </defs>
        <ReferenceMarks limits={limits} vertical={across} position={position} start={across ? top : left} end={across ? base : right} />
        {range.draft && <rect className="idsChart-band" x={center(range.draft[0]) - step / 2} width={(range.draft[1] - range.draft[0] + 1) * step} y={1} height={Math.max(0, base - 1)} />}
        {active !== null && (across
          ? <rect className="idsChart-band" x={1} width={Math.max(0, width - 2)} y={center(active) - step / 2 + Math.min(1, step / 4)} height={step - Math.min(2, step / 2)} />
          : <rect className="idsChart-band" x={center(active) - step / 2 + Math.min(1, step / 4)} width={step - Math.min(2, step / 2)} y={1} height={Math.max(0, base - 1)} />)}
        <ChartGuides
          across={!across}
          from={across ? top : left}
          to={across ? base : right}
          format={formatTick}
          hidden={shownTicks ? (index) => index > 0 && index < scale.ticks.length - 1 && scale.ticks[index] !== 0 : undefined}
          {...{ scale, grid, position }}
        />
        <ChartShapes
          motion={motion && !plain && !batch}
          ids={batch ? [] : series.flatMap((item) => ids.map((id) => JSON.stringify([item.key, id])))}
          values={values.flat()}
          // Lengths from the baseline, so a bar that changes its sign passes through zero.
          scale={{ min: 0, max: scale.max - scale.min }}
          seen={seen}
        >
          {/* The parts of a stack are put together again on the way, so they always touch. */}
          {(drawn, _clip, shown) => {
            if (batch) {
              const paths = series.map(() => ["", ""]);
              bars.forEach((list, index) => {
                const part = incomplete(index) ? 1 : 0;
                for (const entry of list) paths[entry.series][part] += barPath(frame(index, entry));
              });
              return series.map((item, column) => (
                <BarStrip key={item.key} {...looks[column]} series={item.key} color={item.color} state={view.stateOf(item.key)}
                  path={paths[column][0]} incomplete={paths[column][1]} fill={`url(#${hatch(column)})`} />
              ));
            }
            return ids.map((id, index) => barsOf(series.map((_, column) => (drawn[column * count + index] ?? 0) * shown), stacked).map((entry) => {
              const item = series[entry.series];
              return (
                <BarShape
                  key={JSON.stringify([item.key, id])}
                  {...looks[entry.series]}
                  color={item.color}
                  series={item.key}
                  fill={incomplete(index) ? `url(#${hatch(entry.series)})` : undefined}
                  end={!entry.outer ? undefined : across ? (entry.to < 0 ? "left" : "right") : entry.to < 0 ? "bottom" : "top"}
                  thin={thin}
                  state={view.stateOf(item.key)}
                  {...frame(index, entry)}
                />
              );
            }));
          }}
        </ChartShapes>
        {reference && <line className="idsChart-reference" {...(across ? { x1: referenceAt, x2: referenceAt, y1: top - 2, y2: base } : { x1: left, x2: right, y1: referenceAt, y2: referenceAt })} />}
        {written.map(({ index, column, value, text: number, box, anchor, inside }) => {
          const look = column === null ? undefined : looks[column];
          return (
            <text
              key={`${ids[index]}-${column ?? (value! < 0 ? "loss" : "total")}${inside ? "-part" : ""}`}
              // Between the lines of a hatched bar a number needs the halo of the outer numbers.
              className={value === null ? "idsChart-axis" : inside && !incomplete(index) ? "idsBarChart-inside" : "idsChart-value"}
              data-inside={inside}
              data-tone={look?.tone}
              data-slot={look?.slot}
              {...(inside && view.stateOf(series[column!].key))}
              style={inside ? seriesColor(series[column!].color) : undefined}
              x={box.x + (anchor === "start" ? 0 : anchor === "end" ? box.width : box.width / 2)}
              y={box.y + 0.9 * em}
              textAnchor={anchor}
            >
              {number}
            </text>
          );
        })}
        {reference && referencePlace && (
          <text className="idsChart-referenceLabel" x={referencePlace.x} y={referencePlace.y + 1.05 * em}>{reference.label}</text>
        )}
        {labels?.map(({ index, text: name, x }) => (
          <text key={index} className="idsChart-axis" data-active={index === active || undefined} x={x} y={base} dy={`${nameLine}em`} textAnchor="middle">{name}</text>
        ))}
        {showDetails && detailLabels!.map(({ index, text: name, x }) => (
          <text key={index} className="idsChart-detail" x={x} y={base} dy={`${nameLine + 1.35}em`} textAnchor="middle">{name}</text>
        ))}
        {across && ticks.map((tick, index) => {
          if (index % nameEvery) return null;
          const lines = step >= 2.6 * em ? wrapLabel(tick, nameWidth, em) : wrapLabel(tick, nameWidth, em).slice(0, 1);
          return (
            <text key={ids[index]} className="idsChart-axis" data-active={index === active || undefined} x={nameWidth} y={center(index)} textAnchor="end">
              {lines.map((line, row) => <tspan key={row} x={nameWidth} dy={row ? "1.2em" : `${0.35 - (lines.length - 1) * 0.6}em`}>{line}</tspan>)}
            </text>
          );
        })}
      </ChartPlot>
      <ReferenceKey id={id + "-limits"} limits={limits} format={formatFull} />
      {rangeControls}
    </div>
  );
  // forwardRef drops type parameters, so the cast keeps BarChart generic over its row type.
}) as unknown as <T>(props: BarChartProps<T> & React.RefAttributes<HTMLDivElement>) => React.ReactElement | null;
