import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";
import { fromCenter, legendPlace, onCircle, partAt, shares, sliceHolds, slicePath, slotCount, textWidth, type Rect, type Slice } from "./chart-math";
import { ChartLegend, ChartPlot, markerPath, rootStyle, seriesColor, useDataProblem, useSelection, useSlots, useWidth } from "./chart-parts";
import type { ChartClassNames, ChartColors, ChartLegendAlign } from "./chart-types";
import type { ProportionBarItem } from "./ProportionBar";

/** The same items as a ProportionBar, so one list serves both. */
export type PieChartItem = ProportionBarItem;

export interface PieChartProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange"> {
  /** Accessible name, such as "11월 채널별 접수 비중". */
  label: string;
  /** Parts of one total, clockwise from the top. */
  items: readonly PieChartItem[];
  /** donut leaves a hole for `center`. */
  variant?: "pie" | "donut";
  /** Up to four colors for the items without a color of their own. The rest keep the default colors. */
  colors?: ChartColors;
  /** Largest width and height in pixels, with the markers and room for a chosen slice to grow. A narrower parent makes the chart smaller. */
  size?: number;
  /** Width of a donut ring in pixels. Defaults to 45% of the radius. */
  thickness?: number;
  /** Space between slices in pixels. They touch by default. A slice too thin for the space is drawn whole. */
  sliceGap?: number;
  /** Shown in the hole of a donut, such as the total. */
  center?: React.ReactNode;
  /** Numbers on the slices, where there is room. auto writes the share unless the legend already has it. */
  valueLabels?: "auto" | "share" | "value" | "none";
  /** auto puts the marker of the legend outside slices of 6% or more. Forced colors always show them. */
  markers?: "auto" | "none";
  /** Names with their markers. right moves below when the chart would get narrower than 180px, or than a smaller `size`. */
  legend?: "top" | "bottom" | "right" | "none";
  /** Numbers beside the names, also of the slices without room for one. */
  legendValues?: "share" | "value" | "both" | "none";
  /** Along the chart: from its left edge, or from its top for a list on the right. */
  legendAlign?: ChartLegendAlign;
  /** item shows the name, value and share of the slice at the pointer or the chosen one. */
  tooltip?: "item" | "none";
  /** Value with its unit, wherever it is written or read out. */
  formatValue?: (value: number) => string;
  /** Share from 0 to 1, wherever it is written or read out. Defaults to a percentage with up to one decimal. */
  formatShare?: (share: number) => string;
  /** id of the chosen item, or null. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  classNames?: ChartClassNames;
}

const pieChart = cva("idsChart-root idsPieChart-root");

/** Room for a slice to grow while it is read, and for the markers outside it, which stay clear of a grown one. */
const grow = 4, markerRoom = 18, markerAt = 12;
/** Widths a narrow slice answers to, for a cursor and for a finger. */
const cursorReach = 10, fingerReach = 24;
/** Below this width a list on the right leaves the chart too little room and moves below it. */
const minPie = 180;

/** Shares of one total as slices. Use ProportionBar beside a table and BarChart to compare close values. */
export const PieChart = React.forwardRef<HTMLDivElement, PieChartProps>(function PieChart(
  {
    label, items, variant = "pie", colors, size = 240, thickness, sliceGap = 0, center, valueLabels = "auto", markers = "none",
    legend = "right", legendValues = "share", legendAlign = "center", tooltip = "item", formatValue, formatShare,
    value, defaultValue, onValueChange, className, classNames, style, "aria-describedby": describedBy, ...props
  }, ref,
) {
  const { locale, messages: { chart: text } } = useLocale();
  const [plotRef, width, plotNode] = useWidth();
  const [rulerRef, measured] = useWidth();
  const [rootRef, rootWidth] = useWidth();
  // A color never stands for two items. The ones after the fourth are drawn as the rest.
  const slotOf = useSlots(items.map(({ id, marker }) => ({ key: id, marker })), slotCount);
  const wrong = items.filter((item) => !Number.isFinite(item.value) || item.value < 0);
  useDataProblem("PieChart", label, [
    wrong.length > 0 && `비중은 0 이상의 숫자로만 계산합니다: ${wrong.map((item) => `${item.label} ${item.value}`).join(", ")}.`,
    items.filter((item) => slotOf(item.id) === slotCount && !item.color).length > 1
      && `항목이 ${items.length}개입니다. 기본 색은 ${slotCount}개까지 구분하고 나머지는 같은 색으로 표시하므로 작은 항목을 '기타'로 묶으세요.`,
  ]);
  const selection = useSelection(items.map((item) => item.id), tooltip !== "none", value, defaultValue, onValueChange);
  const parts = shares(items.map((item) => item.value));
  const root = {
    ...props, ref, className: pieChart({ className }),
    style: rootStyle(colors, { "--_ids-pie-size": `${size}px`, ...style } as React.CSSProperties),
  };
  const problem = !items.length ? text.noData : wrong.length ? text.invalidShare : parts[0] === null ? text.zeroTotal : null;
  if (problem) return <div {...root}><p className="idsChart-empty" style={{ height: size }}>{problem}</p></div>;

  const em = measured || 12;
  const percent = (digits: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits }).format;
  const writeShare = formatShare ?? percent(1);
  const shareOf = (index: number) => writeShare(parts[index] ?? 0);
  const amountOf = (index: number) => formatValue?.(items[index].value) ?? items[index].value.toLocaleString(locale);
  const describe = (index: number) => `${amountOf(index)} · ${shareOf(index)}`;
  const listsShare = legend !== "none" && (legendValues === "share" || legendValues === "both");
  const listsAmount = legend !== "none" && (legendValues === "value" || legendValues === "both");
  const listed = [...(listsAmount ? [amountOf] : []), ...(listsShare ? [shareOf] : [])];
  const middle = { x: width / 2, y: width / 2 };
  const quiet = markers === "none";
  // One more pixel for the outline of a grown slice.
  const outer = Math.max(0, width / 2 - (quiet ? grow + 1 : markerRoom));
  const inner = variant === "donut" ? Math.max(0, outer - Math.max(1, thickness ?? outer * 0.45)) : 0;
  let end = 0;
  const slices = parts.map((share): Slice => ({ inner, outer, start: end, end: (end += (share ?? 0) * 2 * Math.PI) }));
  /** Where a number may be written: the middle of a ring, and ever nearer the edge of a pie, where it is wider. */
  const labelBoxes = (index: number, text: string): Rect[] => {
    const { start, end } = slices[index];
    const width = textWidth(text, em), height = em * 1.1;
    const places = inner ? [(inner + outer) / 2] : parts[index] === 1 ? [0] : [0.64, 0.7, 0.76, 0.82].map((part) => part * outer);
    return places.map((distance) => {
      const at = onCircle(middle, distance, (start + end) / 2);
      return { x: at.x - width / 2, y: at.y - height / 2, width, height };
    });
  };
  const gap = Math.max(0, sliceGap);
  /** Every number with the first place on its slice that holds it, clear of a gap wider than usual. */
  const place = (write: (index: number) => string) => slices.map((slice, index) => {
    const text = write(index), clear = Math.max(0, gap / 2 - 1);
    const box = labelBoxes(index, text).find(({ x, y, width, height }) =>
      sliceHolds(middle, slice, { x: x - 2 - clear, y: y - clear, width: width + 4 + 2 * clear, height: height + 2 * clear }));
    return { text, box };
  });
  const written = valueLabels !== "auto" ? valueLabels : listsShare ? "none" : "share";
  let numbers = written === "none" ? [] : place(written === "value" ? amountOf : shareOf);
  if (written === "share" && !formatShare) {
    const round = percent(0), rounded = place((index) => round(parts[index] ?? 0));
    // A whole number rather than an empty slice. All shares lose their decimal together, so they compare alike.
    if (rounded.some(({ box }, index) => box && !numbers[index].box)) numbers = rounded;
  }
  const itemAt = (position: { x: number; y: number }, touch: boolean) => {
    const { distance, angle } = fromCenter(middle, position);
    if (distance > width / 2 || distance < inner - grow) return null;
    // Measured along the ring, so a thin slice is as easy to reach as a thin part of a bar.
    const along = outer * 0.8;
    return partAt(angle * along, slices.map((slice) => ({ start: slice.start * along, end: slice.end * along })), touch ? fingerReach : cursorReach);
  };
  const mark = (item: PieChartItem) => {
    const slot = slotOf(item.id);
    return (
      <svg className="idsChart-svg idsChart-mark" width="12" height="12" aria-hidden="true" data-slot={slot + 1} style={seriesColor(item.color)}>
        <path className="idsChart-marker" d={markerPath(slot, 6, 6, 4.5)} />
      </svg>
    );
  };
  // Each column of numbers with the space before it.
  const columns = listed.map((write) => Math.max(...items.map((_, index) => textWidth(write(index), em))) + 12);
  const side = legendPlace(legend, rootWidth, items.map((item) => item.label), em, columns.reduce((sum, width) => sum + width, Math.min(size, minPie)));
  return (
    <div {...root} data-legend={legend === "none" ? undefined : side}>
      {legend !== "none" && (
        <ChartLegend align={legendAlign} className={classNames?.legend}>
          {items.map((item, index) => (
            <span className="idsChart-key" key={item.id}>
              {mark(item)}
              <span className="idsPieChart-name">{item.label}</span>
              {listed.map((write, column) => <span className="idsPieChart-number" key={column}>{write(index)}</span>)}
            </span>
          ))}
        </ChartLegend>
      )}
      <span ref={rootRef} className="idsChart-measure" aria-hidden="true"><span ref={rulerRef} className="idsChart-ruler" /></span>
      <div className="idsPieChart-frame" data-quiet={quiet || undefined}>
        <ChartPlot
          ref={plotRef}
          className={classNames?.plot}
          chart={{ names: items.map((item) => item.label), details: null, text, selection }}
          layout="around"
          height={width || size}
          node={plotNode}
          marks={(index) => labelBoxes(index, shareOf(index))[0]}
          rows={(index) => [{ key: items[index].id, mark: mark(items[index]), label: items[index].label, value: describe(index) }]}
          tooltipClassName={classNames?.tooltip}
          {...{ label, describedBy, describe, itemAt, width }}
        >
          {items.map((item, index) => {
            const share = parts[index] ?? 0, slot = slotOf(item.id), slice = slices[index];
            if (!share || !outer) return null;
            const active = index === selection.index;
            const { text, box } = numbers[index] ?? {};
            const outside = onCircle(middle, outer + markerAt, (slice.start + slice.end) / 2);
            return (
              <g key={item.id} data-item={item.id} data-slot={slot + 1} data-active={active || undefined} style={seriesColor(item.color)}>
                {/* Slices that touch run a little under each other, or the background shows through between them. */}
                <path className="idsPieChart-slice" strokeWidth={gap ? 0 : 1} d={slicePath(middle, active ? { ...slice, outer: outer + grow } : slice, gap)} />
                {box && (
                  <text className="idsPieChart-label" data-slot={slot + 1} x={box.x + box.width / 2} y={box.y + box.height / 2} dy="0.35em" textAnchor="middle">
                    {text}
                  </text>
                )}
                {share >= 0.06 && share < 1 && (
                  <path className="idsChart-marker" data-quiet={quiet || undefined} d={markerPath(slot, outside.x, outside.y, 4.5)} />
                )}
              </g>
            );
          })}
        </ChartPlot>
        {inner > 0 && center !== undefined && (
          <div className="idsPieChart-center" style={{ width: inner * 2, height: inner * 2 }}>{center}</div>
        )}
      </div>
    </div>
  );
});
