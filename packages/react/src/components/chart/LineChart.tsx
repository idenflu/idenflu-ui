import * as React from "react";
import { cva } from "class-variance-authority";
import {
  areaPath, axisLabels, freePlace, legendPlace, linePath, lineRects, markedPoints, minPlot, runPoints, runs,
  slotCount, spreadLabels, textWidth, valueScale, type Rect,
} from "./chart-math";
import {
  ChartGuides, ChartLegend, ChartPlot, markerPath, markerShapes, rootStyle, seriesColor, useChartData, useSlots, useWidth,
} from "./chart-parts";
import { ChartMarker } from "./ChartMarker";
import { chartTable, useChartExport } from "./ChartExport";
import { ReferenceKey, ReferenceMarks, references } from "./ChartReferences";
import { ChartShapes } from "./ChartShapes";
import { ChartKey, ChartRangeControls, ShowAllSeries, togglePadding, useSeriesView } from "./chart-view";
import type { ChartBaseProps, ChartReferences, ChartCurve, ChartExportProps, ChartMarkerShape, ChartViewClassNames, ChartViewProps } from "./chart-types";

export interface LineChartSeries<Key extends string = string> {
  /** Property of each row that holds the value. null breaks the line, 0 does not. */
  key: Key;
  label: string;
  /** Any CSS color instead of the series color. */
  color?: string;
  /** Shape of the points. It also picks the matching color and line pattern unless they are given. */
  marker?: ChartMarkerShape;
  /** Line pattern. */
  dash?: "solid" | "dashed" | "dotted" | "dash-dot";
}

export interface LineChartProps<T> extends ChartBaseProps<T>, ChartReferences, ChartViewProps, ChartExportProps {
  classNames?: ChartViewClassNames;
  series: readonly LineChartSeries<Extract<keyof T, string>>[];
  /** Value axis. auto narrows it to the data and a pair sets both ends. Values outside a pair widen it. */
  domain?: "zero" | "auto" | readonly [min: number, max: number];
  /**
   * How every line gets from one value to the next. smooth passes through each value without leaving the range
   * of its neighbors, and step keeps a value until the next category. Values read by users stay the same.
   */
  curve?: ChartCurve;
  /** Fills a single series down to zero. Ignored while the axis starts elsewhere. */
  area?: boolean;
  /** Key of the series drawn heavier with every marker. Colors stay the same. */
  emphasizedKey?: Extract<keyof T, string>;
  /** auto marks both ends and crossings. none keeps only the chosen item. */
  markers?: "auto" | "all" | "none";
  /** Shown above a chart with line-end names. Defaults to the last category name. */
  summary?: React.ReactNode;
}

const lineChart = cva("idsChart-root idsLineChart-root");

/** Compares how up to four quantities change across the categories. The ref points to the chart root. */
export const LineChart = React.forwardRef(function LineChart<T>(props: LineChartProps<T>, ref: React.ForwardedRef<HTMLDivElement>) {
  const {
    label, data, categoryKey, series: allSeries, domain = "zero", curve = "linear", area = false, emphasizedKey, markers = "auto", legend = "auto", legendAlign, summary,
    grid = true, referenceLine, referenceLines, referenceBands, height: plotHeight = 150, motion = true, className, classNames, tooltip: _tooltip,
    legendToggle = false, hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange, rangeSelection = false,
    exportable, exportFormats, exportFileName,
    // Read by useChartData. Listed here so they stay off the root element.
    formatCategory, formatCategoryTick, formatCategoryDetail, formatValue, formatTick: _formatTick, value, defaultValue, onValueChange,
    range: _range, defaultRange: _defaultRange, onRangeChange: _onRangeChange,
    "aria-describedby": describedBy, colors, style, ...rest
  } = props;
  const { plain, control: exporter } = useChartExport(label, { exportable, exportFormats, exportFileName });
  const view = useSeriesView(allSeries, { hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange }, plain);
  const [plotRef, width, plotNode] = useWidth();
  const chart = useChartData("LineChart", plotNode, props, allSeries.map((item) => item.key), [
    allSeries.length > slotCount && `계열이 ${allSeries.length}개입니다. 색과 마커는 ${slotCount}개까지 구분되므로 나머지를 묶거나 차트를 나누세요.`,
  ], true);
  const { text, ids, names, ticks, details, formatTick, formatFull, title, selection, range } = chart;
  const series = view.columns.map((column) => allSeries[column]), values = view.columns.map((column) => chart.values[column]);
  const slotOf = useSlots(allSeries);
  // A key that no series has, such as one the app filtered out, emphasizes nothing until it is back.
  const emphasized = series.find((item) => item.key === emphasizedKey)?.key;
  const [rulerRef, measured] = useWidth();
  const [endsRef, endsWidth] = useWidth();
  const [rootRef, rootWidth] = useWidth();
  const id = React.useId(), seen = React.useRef(false);
  const em = measured || 12;
  const root = { ...rest, ref, className: lineChart({ className }), style: rootStyle(colors, style) };
  if (!data.length || !allSeries.length) {
    return <div {...root}>{exporter(null)}<p className="idsChart-empty" style={{ minHeight: plotHeight }}>{text.noData}</p></div>;
  }

  const last = ids.length - 1;
  const limits = references({ referenceLines, referenceBands });
  const reference = referenceLine && Number.isFinite(referenceLine.value) ? referenceLine : null;
  const mark = (item: LineChartSeries) => <ChartMarker marker={markerShapes[slotOf(item.key)]} color={item.color} />;
  // Hidden series stay in a legend that can bring them back.
  const listed = legendToggle ? [...allSeries.keys()] : view.columns;
  const latest = (column: number) => formatFull(chart.values[column][last]);
  const place = legendPlace(legend, rootWidth - (legendToggle ? togglePadding : 0), [
    title(last), ...listed.map((column) => `${allSeries[column].label} ${latest(column)}`), ...(reference ? [reference.label] : []),
    ...(legendToggle ? [text.showAllSeries] : []),
  ], em);
  const legendProps = { align: legendAlign, className: classNames?.legend, label: legendToggle ? text.seriesGroup(label) : undefined };
  const keys = (
    <>
      {listed.map((column) => {
        const item = allSeries[column];
        return (
          <ChartKey
            key={item.key} name={item.key} label={item.label} view={legendToggle ? view : undefined} emphasized={item.key === emphasized}
            after={<b className="idsLineChart-latest">{latest(column)}</b>}
          >
            {mark(item)}
          </ChartKey>
        );
      })}
      {legendToggle && <ShowAllSeries hidden={series.length < allSeries.length} onShow={view.showAll}>{text.showAllSeries}</ShowAllSeries>}
    </>
  );
  const rangeId = `${id}-range`;
  const rangeControls = <ChartRangeControls id={rangeId} controls={rangeSelection} names={chart.allNames} className={classNames?.range} {...{ range, label, text }} />;
  const measure = (
    <span ref={rootRef} className="idsChart-measure" aria-hidden="true">
      <span ref={rulerRef} className="idsChart-ruler" />
      <span ref={endsRef} className="idsLineChart-ends">
        {series.map((item, column) => <React.Fragment key={item.key}><span>{item.label}</span><b>{formatFull(values[column][last])}</b></React.Fragment>)}
      </span>
    </span>
  );
  if (!series.length) {
    return (
      <div {...root} data-legend={legend === "none" ? undefined : place}>
        {legend !== "none" && <ChartLegend {...legendProps}><p className="idsLineChart-summary">{title(last)}</p>{keys}</ChartLegend>}
        {exporter(null)}
        {measure}
        {/* As high as the plot with its axis names, so the legend stays under the pointer. */}
        <p className="idsChart-empty" style={{ minHeight: `calc(${plotHeight}px + 3.2em)` }}>{text.allSeriesHidden}</p>
        {rangeControls}
      </div>
    );
  }
  const observed = values.flat().filter((item): item is number => item !== null);
  const drawn = [...observed, ...(reference ? [reference.value] : []), ...limits.values];
  const scale = valueScale(drawn, domain);

  const labelGap = 1.7 * em;
  const direct = legend === "auto" && !legendToggle && endsWidth > 0 && width - endsWidth - 2 * em >= minPlot
    && (series.length - 1) * labelGap <= plotHeight - 4
    && values.every((item) => item[last] !== null);
  const top = 1.2 * em, base = top + plotHeight;
  const left = Math.max(Math.max(...scale.ticks.map((tick) => textWidth(formatTick(tick), em))) + 0.9 * em, 2 * em);
  const right = width - (direct ? endsWidth + 2 * em : 1.2 * em);
  const step = Math.max(0, right - left) / Math.max(1, last);
  // A single category sits in the middle instead of on the axis.
  const x = (index: number) => (last ? left + index * step : (left + right) / 2);
  const y = (number: number) => base - ((number - scale.min) / (scale.max - scale.min)) * plotHeight;
  const drawnRuns = reference ? values.map((item) => runPoints(item, x, y)) : [];
  const ends = values.map((item) => y(item[last] ?? 0));
  const places = spreadLabels(ends, labelGap, base - 4);
  const dense = step < 4 && ids.length > 100 && markers !== "all";
  const marked = dense ? values.map(() => new Set<number>()) : markedPoints(values);
  const alone = values.map((item) => new Set(runs(item).filter((run) => run.length === 1).map(([index]) => index)));
  const active = range.draft || plain ? null : selection.index;
  const describe = (index: number) => series.map((item, column) => `${item.label} ${formatFull(values[column][index])}`).join(", ");
  /** Up to halfway to the items on both sides, inside the plot. */
  const bandBetween = (from: number, to: number) => {
    const start = Math.max(left, x(from) - step / 2);
    return { x: start, width: Math.max(0, Math.min(right, x(to) + step / 2) - start) };
  };
  const axis = { full: names, center: x, width, em };
  const labels = axisLabels({ ...axis, short: ticks });
  const detailLabels = details && labels.length === ids.length ? axisLabels({ ...axis, short: details, full: details }) : null;
  const showDetails = detailLabels?.length === ids.length;
  const total = base + (2 + (showDetails ? 1.35 : 0)) * em;
  const filled = area && allSeries.length === 1 && scale.min <= 0 && scale.max >= 0;
  // Drawn last, so a crossing never hides the emphasized line or the one the legend points to.
  const front = view.found ?? emphasized;
  const order = [...series.keys()].sort((a, b) => Number(series[a].key === front) - Number(series[b].key === front));

  const referenceAt = reference ? Math.round(y(reference.value)) + 0.5 : 0;
  let referencePlace: Rect | null = null;
  if (reference && width > 0) {
    const size = { width: textWidth(reference.label, em), height: 1.3 * em };
    const taken = drawnRuns.flatMap((item) => item.flatMap((points) => lineRects(points, curve)));
    const starts = Array.from({ length: 13 }, (_, part) => left + 4 + ((right - left - 8 - size.width) * part) / 12);
    referencePlace = freePlace([-1.5 * em, 0.2 * em].flatMap((shift) =>
      starts.map((start) => ({ x: start, y: referenceAt + shift, ...size })))
      .filter((place) => place.x >= left && place.y >= 0 && place.y + place.height <= base), taken);
    if (!referencePlace && legend === "none") referencePlace = { x: left + 4, y: Math.max(0, referenceAt - 1.5 * em), ...size };
  }
  const referenceId = `${id}-reference`;
  // The lines appear from the first observed point to the last one, with room for their markers.
  const known = ids.map((_, index) => values.some((item) => item[index] !== null));
  const starts = x(known.indexOf(true)) - 8, stops = x(known.lastIndexOf(true)) + 8;

  /** Between the area and the lines. One element for all frames of a motion, so it is not drawn again. */
  const behind = (
    <>
      {reference && <line className="idsChart-reference" x1={left} x2={right} y1={referenceAt} y2={referenceAt} />}
      {active !== null && <line className="idsLineChart-cursor" x1={x(active)} x2={x(active)} y1={0} y2={base} />}
      {labels.map(({ index, text: name, x: at }) => (
        <text key={index} className="idsChart-axis" data-active={index === active || undefined} x={at} y={base} dy="1.6em" textAnchor="middle">{name}</text>
      ))}
      {showDetails && detailLabels!.map(({ index, text: name, x: at }) => (
        <text key={index} className="idsChart-detail" x={at} y={base} dy="2.95em" textAnchor="middle">{name}</text>
      ))}
    </>
  );

  return (
    <div {...root} data-legend={legend === "none" ? undefined : direct ? "direct" : place}>
      {legend !== "none" && (
        <ChartLegend {...legendProps}>
          <p className="idsLineChart-summary">{direct ? summary ?? title(last) : title(last)}</p>
          {/* Without room at the line ends, the names carry the last values here. */}
          {!direct && keys}
          {reference && !referencePlace && width > 0 && (
            <span className="idsChart-key">
              <svg className="idsChart-svg idsChart-mark" width="12" height="12" aria-hidden="true"><line className="idsChart-reference" x1={0} x2={12} y1={6} y2={6} /></svg>
              {reference.label}
            </span>
          )}
        </ChartLegend>
      )}
      {exporter(() => chartTable(text.categoryColumn, names, series.map((item, column) => ({ label: item.label, values: values[column] }))))}
      {measure}
      {reference && <span id={referenceId} hidden>{text.reference(reference.label, formatFull(reference.value))}</span>}
      <ChartPlot
        ref={plotRef}
        className={classNames?.plot}
        describedBy={[describedBy, reference && referenceId, limits.values.length && id + "-limits", (rangeSelection || range.zoomed) && rangeId].filter(Boolean).join(" ") || undefined}
        itemAt={(at) => Math.round((at.x - left) / (step || 1))}
        range={rangeSelection ? range : undefined}
        height={total}
        node={plotNode}
        // The points of an item with their markers.
        marks={(index) => ({ x: x(index) - 6, y: top, width: 12, height: plotHeight })}
        rows={(index) => series.map((item, column) => ({ key: item.key, mark: mark(item), label: item.label, value: formatFull(values[column][index]) }))}
        tooltipClassName={classNames?.tooltip}
        {...{ label, chart, describe, width }}
      >
        <ReferenceMarks limits={limits} position={y} start={left} end={right} />
        {range.draft && <rect className="idsChart-band" {...bandBetween(...range.draft)} y={1} height={Math.max(0, base - 1)} />}
        <ChartGuides from={left} to={right} position={y} format={formatTick} {...{ scale, grid }} />
        <ChartShapes
          motion={motion && !plain}
          ids={series.flatMap((item) => ids.map((id) => JSON.stringify([item.key, id])))}
          values={values.flat()}
          reveal={(shown) => `M${starts} 0H${starts + (stops - starts) * shown}V${total}H${starts}Z`}
          {...{ seen, scale }}
        >
          {(drawn, clipPath) => {
            const lines = series.map((_, column) => drawn.slice(column * ids.length, (column + 1) * ids.length));
            return (
              <>
                {filled && runPoints(lines[0], x, y).map((points, part) => (
                  <path
                    key={part}
                    className="idsChart-area"
                    data-slot={slotOf(series[0].key) + 1}
                    style={seriesColor(series[0].color)}
                    d={areaPath(points, y(0), curve)}
                    clipPath={clipPath}
                  />
                ))}
                {behind}
                {order.map((column) => {
                  const item = series[column], slot = slotOf(item.key), strong = item.key === emphasized;
                  return (
                    <g
                      key={item.key}
                      data-slot={slot + 1}
                      data-series={item.key}
                      data-dash={item.dash}
                      data-emphasis={emphasized ? (strong ? "strong" : "quiet") : undefined}
                      {...view.stateOf(item.key)}
                      style={seriesColor(item.color)}
                    >
                      <path className="idsLineChart-line" d={linePath(runPoints(lines[column], x, y), curve)} clipPath={clipPath} />
                      {lines[column].map((number, index) => number !== null &&
                        (!dense || index === active || alone[column].has(index) || index === 0 || index === last || index % Math.ceil(28 / step) === 0) && (
                        <path
                          key={index}
                          className="idsChart-marker"
                          // Quiet markers appear only in forced colors, where the lines share one color.
                          data-quiet={!(index === active || alone[column].has(index) || (markers !== "none" && (markers === "all" || strong || marked[column].has(index)))) || undefined}
                          d={markerPath(slot, x(index), y(number), index === active ? 5 : 4)}
                          clipPath={clipPath}
                        />
                      ))}
                      {direct && (
                        <>
                          <line className="idsLineChart-leader" x1={right + 7} x2={right + 1.6 * em} y1={ends[column]} y2={places[column]} />
                          <text className="idsLineChart-end" x={right + 2 * em} y={places[column]} dy="0.35em">{item.label}</text>
                          <text className="idsLineChart-end idsLineChart-endValue" x={width} y={places[column]} dy="0.35em" textAnchor="end">{formatFull(values[column][last])}</text>
                        </>
                      )}
                    </g>
                  );
                })}
              </>
            );
          }}
        </ChartShapes>
        {reference && referencePlace && (
          <text className="idsChart-referenceLabel" x={referencePlace.x} y={referencePlace.y + 1.05 * em}>{reference.label}</text>
        )}
      </ChartPlot>
      <ReferenceKey id={id + "-limits"} limits={limits} format={formatFull} />
      {rangeControls}
    </div>
  );
  // forwardRef drops type parameters, so the cast keeps LineChart generic over its row type.
}) as unknown as <T>(props: LineChartProps<T> & React.RefAttributes<HTMLDivElement>) => React.ReactElement | null;
