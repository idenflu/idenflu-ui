import { chartNumber, chartPercent } from "./chart-numbers";
import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";
import { fromCenter, legendList, legendPlace, onCircle, partAt, shares, sliceCut, sliceHolds, sliceLabels, slicePath, slotCount, textWidth, type ChartValue, type Point, type Rect, type Slice } from "./chart-math";
import { ChartLegend, ChartPlot, markerPath, rootStyle, seriesColor, slotMark, useDataProblem, useSelection, useSlots, useWidth } from "./chart-parts";
import { chartTable, useChartExport } from "./ChartExport";
import { ChartShapes } from "./ChartShapes";
import type { ChartClassNames, ChartColors, ChartExportProps, ChartLegendAlign } from "./chart-types";
import type { ProportionBarItem } from "./ProportionBar";

/** The same items as a ProportionBar, so one list serves both. */
export type PieChartItem = ProportionBarItem;

export interface PieChartProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange">, ChartExportProps {
  /** Accessible name, such as "11월 채널별 접수 비중". */
  label: string;
  /** Parts of one total, clockwise from the top. */
  items: readonly PieChartItem[];
  /** donut leaves a hole for `center`. */
  variant?: "pie" | "donut";
  /** Up to four colors for the items without a color of their own. The rest keep the default colors. */
  colors?: ChartColors;
  /**
   * Largest width and height in pixels, with the markers, the lines of labels outside and room for a chosen
   * slice to grow. Labels outside take more width on both sides. A narrower parent makes the chart smaller.
   */
  size?: number;
  /** Width of a donut ring in pixels. Defaults to 30% of the radius. */
  thickness?: number;
  /**
   * Space between slices in pixels. Defaults to 2 in the light theme and 0, where they touch, in the dark one.
   * A slice too thin for the space is drawn whole.
   */
  sliceGap?: number;
  /** Adds a neutral outline to the slices, except those it would cover. The colors stay. */
  bordered?: boolean;
  /** Shown in the hole of a donut, such as the total. */
  center?: React.ReactNode;
  /**
   * Labels of the slices, where there is room. auto writes the share unless the legend already has it,
   * and always with `formatSliceLabel` or labels outside.
   */
  valueLabels?: "auto" | "share" | "value" | "none";
  /** Text of the label of one slice instead of its number, with a share from 0 to 1. An empty string leaves the label out. */
  formatSliceLabel?: (item: PieChartItem, share: number) => string;
  /** outside puts the labels beside the chart, each with a line to its slice. They move inside when the circle would get smaller than 72px. */
  valueLabelPlacement?: "inside" | "outside";
  /** auto puts the marker of the legend outside slices of 6% or more. Forced colors always show them. */
  markers?: "auto" | "none";
  /** Names with their markers. right moves below when the chart would get narrower than 180px, or than a smaller `size`. */
  legend?: "top" | "bottom" | "right" | "none";
  /** Numbers beside the names, also of the slices without room for one. Defaults to both. */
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
  /**
   * Moves the shapes when they first appear and when values change. false shows every change at once, also of
   * the chosen slice.
   * Reduced motion and print always do.
   */
  motion?: boolean;
  classNames?: ChartClassNames;
}

const pieChart = cva("idsChart-root idsPieChart-root", {
  variants: {
    labels: { outside: "idsPieChart-labelsOutside" },
    bordered: { true: "idsPieChart-bordered", false: null },
  },
});

/** Room for the chosen slice to grow, and for the markers outside it, which stay clear of a grown one. */
const grow = 4, selectionGap = 2, markerRoom = 18, markerAt = 12;
/** Widths a narrow slice answers to, for a cursor and for a finger. */
const cursorReach = 10, fingerReach = 24;
/** Below this width a list on the right leaves the chart too little room and moves below it. */
const minPie = 180;
/** Labels outside move inside when they would leave a circle with less than this radius. */
const minCircle = 36;
/** Lines to the labels outside: straight out past a grown slice, or past a marker, then this far to the side, and the space before the text. */
const lineOut = 10, lineOutMarker = 20, lineAside = 6, lineEnd = 4;
/** An outline leaves a slice this much of its color halfway along, and a ring this much with both lines. */
const minColor = 2, minRing = 4;

/** Only the chosen slice gives up space. Its neighbours and the labels stay put. */
function chosenGap(center: Point, slice: Slice, gap: number, inset: number, label?: Rect) {
  // slicePath takes half the gap from each edge. At zero, two half-strokes also meet there.
  const wider = gap + 2 * (selectionGap + (gap ? 0 : 1 - inset));
  if (!sliceCut(slice, wider, inset)) return gap;
  const side = wider / 2 + inset;
  const { start, end, inner, outer } = slice;
  if ((end - start) * (inner + outer) / 2 < wider + 2 * inset + minColor) return gap;
  if (inner && (inner + inset) * Math.sin(Math.min((end - start) / 2, Math.PI / 2)) <= side) return gap;
  if (label && !sliceHolds(center, slice, label, side + inset)) return gap;
  return wider;
}

/**
 * Draws a slice and moves it between its own two sizes and colors. A chart with a new size or new data is
 * drawn at once, like its labels.
 */
function PieSlice({ motion, plain, still, grown, selected, dimmed, ...props }: {
  motion: boolean;
  /** Shown as it is at rest for a moment. It changes at once then, and also when it comes back. */
  plain: boolean;
  /** The shape of the slice, and the one it has while it is chosen. */
  still: string;
  grown: string;
  selected: boolean;
  dimmed: boolean;
  strokeWidth: number;
  clipPath?: string;
  "data-thin"?: boolean;
}) {
  const [drawn, setDrawn] = React.useState({ still, selected, dimmed, moves: false });
  if (plain) {
    if (drawn.moves) setDrawn({ ...drawn, moves: false });
  } else if (drawn.still !== still || drawn.selected !== selected || drawn.dimmed !== dimmed) {
    setDrawn({ still, selected, dimmed, moves: drawn.still === still });
  }
  return <path className="idsPieChart-slice" {...props} data-moves={(motion && drawn.moves) || undefined} d={selected && !plain ? grown : still} />;
}

/** Shares of one total as slices. Use ProportionBar beside a table and BarChart to compare close values. */
export const PieChart = React.forwardRef<HTMLDivElement, PieChartProps>(function PieChart(
  {
    label, items, variant = "pie", colors, size = 240, thickness, sliceGap, bordered = false, center, valueLabels = "auto",
    formatSliceLabel, valueLabelPlacement = "inside", markers = "none",
    legend = "right", legendValues = "both", legendAlign = "center", tooltip = "item", formatValue, formatShare,
    value, defaultValue, onValueChange, motion = true, exportable, exportFormats, exportFileName, className, classNames, style, "aria-describedby": describedBy, ...props
  }, ref,
) {
  const { locale, messages: { chart: text } } = useLocale();
  const { plain, control: exporter } = useChartExport(label, { exportable, exportFormats, exportFileName });
  const [plotRef, width, plotNode] = useWidth();
  const [rulerRef, measured] = useWidth();
  const [rootRef, rootWidth] = useWidth();
  const [labelsRef, labelsWidth] = useWidth();
  const [forcedRef, forced] = useWidth();
  const seen = React.useRef(false);
  // The style sheet knows the theme around the chart, also when it changes, so its gap is measured like a text.
  const [gapRef, themeGap] = useWidth();
  // A color never stands for two items. The ones after the fourth are drawn as the rest.
  const slotOf = useSlots(items.map(({ id, marker }) => ({ key: id, marker })), slotCount);
  const wrong = items.filter((item) => !Number.isFinite(item.value) || item.value < 0);
  useDataProblem("PieChart", label, [
    wrong.length > 0 && `비중은 0 이상의 숫자로만 계산합니다: ${wrong.map((item) => `${item.label} ${item.value}`).join(", ")}.`,
    items.filter((item) => slotOf(item.id) === slotCount && !item.color).length > 1
      && `항목이 ${items.length}개입니다. 기본 색은 ${slotCount}개까지 구분하고 나머지는 같은 색으로 표시하므로 작은 항목을 '기타'로 묶으세요.`,
  ]);
  const selection = useSelection(plotNode, items.map((item) => item.id), tooltip !== "none", value, defaultValue, onValueChange);
  const parts = shares(items.map((item) => item.value));
  const root = {
    ...props, ref, className: pieChart({ bordered, className }),
    style: rootStyle(colors, { "--_ids-pie-size": `${size}px`, ...style } as React.CSSProperties),
  };
  const problem = !items.length ? text.noData : wrong.length ? text.invalidShare : parts[0] === null ? text.zeroTotal : null;
  if (problem) return <div {...root}>{exporter(null)}<p className="idsChart-empty" style={{ height: size }}>{problem}</p></div>;

  const em = measured || 12;
  const percent = (digits: number) => chartPercent(locale, digits);
  const writeShare = formatShare ?? percent(1);
  const shareOf = (index: number) => writeShare(parts[index] ?? 0);
  const amount = formatValue ?? chartNumber(locale);
  const amountOf = (index: number) => amount(items[index].value);
  const describe = (index: number) => `${amountOf(index)} · ${shareOf(index)}`;
  const listsShare = legend !== "none" && (legendValues === "share" || legendValues === "both");
  const listsAmount = legend !== "none" && (legendValues === "value" || legendValues === "both");
  const listed = [...(listsAmount ? [amountOf] : []), ...(listsShare ? [shareOf] : [])];
  // A format or a place of its own means the app wants labels, also beside a legend with the shares.
  const asked = formatSliceLabel !== undefined || valueLabelPlacement === "outside";
  const written = valueLabels !== "auto" ? valueLabels : listsShare && !asked ? "none" : "share";
  const texts = items.map((item, index) => {
    const share = parts[index];
    if (written === "none" || !share) return "";
    // A name the app looks up by id may be missing, which the type does not tell.
    return formatSliceLabel ? formatSliceLabel(item, share) ?? "" : written === "value" ? amountOf(index) : shareOf(index);
  });
  const wanted = valueLabelPlacement === "outside" && texts.some(Boolean);
  const quiet = markers === "none";
  // Forced colors show the markers without the app asking for them.
  const out = quiet && !forced ? lineOut : lineOutMarker;
  // Height of a label, the room its line needs around the circle, and what the labels take on either side of that.
  const line = 1.35 * em, around = out + line / 2;
  const aside = lineAside + lineEnd - line / 2 + (labelsWidth ? labelsWidth + 1 : Math.max(...texts.map((text) => textWidth(text, em))));
  // None of these widths depends on where the labels are, so the choice settles.
  const outside = wanted && Math.min(size, rootWidth ? rootWidth - 2 * aside : size) >= 2 * (minCircle + around);
  const widest = outside ? size + 2 * aside : size;
  // Each column of numbers in the legend with the space before it.
  const columns = listed.map((write) => Math.max(...items.map((_, index) => textWidth(write(index), em))) + 12);
  const names = items.map((item) => item.label), numbered = columns.reduce((sum, width) => sum + width, 0);
  const side = legendPlace(legend, rootWidth, names, em, numbered + widest - size + Math.min(size, minPie));
  // The frame still has the width of the other place until it is measured again. Without a list beside it, its next width is known.
  const drawn = wanted ? Math.min(side === "right" ? width : rootWidth, widest) : width;
  /** Width and height of the chart between the labels. */
  const box = outside ? Math.max(0, drawn - 2 * aside) : drawn;
  const middle = { x: drawn / 2, y: box / 2 };
  // One more pixel for the outline of a grown slice.
  const outer = Math.max(0, box / 2 - (outside ? around : quiet ? grow + 1 : markerRoom));
  const inner = variant === "donut" ? Math.max(0, outer - Math.max(1, thickness ?? outer * 0.3)) : 0;
  const slicesOf = (shares: readonly ChartValue[]) => {
    let end = 0;
    return shares.map((share): Slice => ({ inner, outer, start: end, end: (end += (share ?? 0) * 2 * Math.PI) }));
  };
  const slices = slicesOf(parts);
  /** Where a number may be written: the middle of a ring, and ever nearer the edge of a pie, where it is wider. */
  const labelBoxes = (index: number, text: string): Rect[] => {
    const { start, end } = slices[index];
    const width = textWidth(text, em), height = em * 1.1;
    // A large slice may hold a longer text of the app only nearer the center.
    const places = inner ? [(inner + outer) / 2] : parts[index] === 1 ? [0] : [0.64, 0.7, 0.76, 0.82, ...(asked ? [0.55, 0.46] : [])].map((part) => part * outer);
    return places.map((distance) => {
      const at = onCircle(middle, distance, (start + end) / 2);
      return { x: at.x - width / 2, y: at.y - height / 2, width, height };
    });
  };
  const gap = Math.max(0, sliceGap ?? themeGap);
  /** Too thin for an outline. Lines of slices that touch lie half on either side, others inside the slice. */
  const thin = slices.map((slice) => bordered && (outer - inner < minRing
    || (slice.end - slice.start) * (inner + outer) / 2 - (sliceCut(slice, gap) ? gap + 2 : 1) < minColor));
  // The thin ones come last, or the lines of their neighbours would cover them.
  const order = [...items.keys()].sort((a, b) => Number(thin[a]) - Number(thin[b]));
  /** Every number with the first place on its slice that holds it, clear of a gap wider than usual. */
  const place = (write: (index: number) => string) => slices.map((slice, index) => {
    const text = write(index), clear = Math.max(0, gap / 2 - 1);
    const box = text ? labelBoxes(index, text).find(({ x, y, width, height }) =>
      sliceHolds(middle, slice, { x: x - 2 - clear, y: y - clear, width: width + 4 + 2 * clear, height: height + 2 * clear })) : undefined;
    return { text, box };
  });
  const markerOf = (index: number, { start, end }: Slice) => {
    const share = parts[index] ?? 0;
    return share >= 0.06 && share < 1 ? onCircle(middle, outer + markerAt, (start + end) / 2) : undefined;
  };
  const lines = outside
    ? sliceLabels(middle, slices, { shown: [...texts.keys()].filter((index) => texts[index]), markers: out > lineOut ? slices.map((slice, index) => markerOf(index, slice)) : undefined, bend: outer + out, column: outer + out + lineAside, line, height: box })
    : [];
  let numbers = outside ? [] : place((index) => texts[index]);
  if (!outside && written === "share" && !formatSliceLabel && !formatShare) {
    const round = percent(0), rounded = place((index) => round(parts[index] ?? 0));
    // A whole number rather than an empty slice. All shares lose their decimal together, so they compare alike.
    if (rounded.some(({ box }, index) => box && !numbers[index].box)) numbers = rounded;
  }
  const itemAt = (position: { x: number; y: number }, touch: boolean) => {
    // A label outside stands for its slice.
    const label = lines.find(({ end }) => (position.x - end.x) * (end.x - middle.x) > 0 && Math.abs(position.y - end.y) < line / 2);
    if (label) return label.index;
    const { distance, angle } = fromCenter(middle, position);
    if (distance > box / 2 || distance < inner - grow) return null;
    // Measured along the ring, so a thin slice is as easy to reach as a thin part of a bar.
    const along = outer * 0.8;
    return partAt(angle * along, slices.map((slice) => ({ start: slice.start * along, end: slice.end * along })), touch ? fingerReach : cursorReach);
  };
  const mark = (item: PieChartItem) => slotMark(slotOf(item.id), item.color);
  // Room for the labels outside also while they are inside, or a parent as wide as the chart would never let them out again.
  const room = Math.ceil(size + 2 * aside + (legend === "right" && side !== "right" ? numbered + legendList(names, em) : 0));
  const labeled = wanted ? {
    className: pieChart({ labels: "outside", bordered, className }),
    style: { ...root.style, "--_ids-pie-size": `${widest}px`, "--_ids-pie-room": `${room}px` } as React.CSSProperties,
  } : undefined;
  return (
    <div {...root} {...labeled} data-legend={legend === "none" ? undefined : side}>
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
      {exporter(() => chartTable(text.categoryColumn, names, [{ label: text.valueColumn, values: items.map((item) => item.value) }]))}
      <span ref={rootRef} className="idsChart-measure" aria-hidden="true">
        <span ref={rulerRef} className="idsChart-ruler" />
        {sliceGap === undefined && <span ref={gapRef} className="idsPieChart-gap" />}
        {wanted && (
          <>
            <span ref={forcedRef} className="idsPieChart-forced" />
            <span ref={labelsRef} className="idsPieChart-widest">{texts.map((text, index) => <span key={items[index].id}>{text}</span>)}</span>
          </>
        )}
      </span>
      <div className="idsPieChart-frame" data-quiet={(quiet && !outside) || undefined}>
        <ChartPlot
          ref={plotRef}
          className={classNames?.plot}
          chart={{ names: items.map((item) => item.label), details: null, text, selection }}
          layout="around"
          height={box || size}
          node={plotNode}
          marks={(index) => labelBoxes(index, shareOf(index))[0]}
          rows={(index) => [{ key: items[index].id, mark: mark(items[index]), label: items[index].label, value: describe(index) }]}
          tooltipClassName={classNames?.tooltip}
          width={drawn}
          {...{ label, describedBy, describe, itemAt }}
        >
          <ChartShapes
            ids={items.map((item) => item.id)}
            values={parts}
            scale={{ min: 0, max: 1 }}
            reveal={(shown) => slicePath(middle, { inner: 0, outer: box, start: 0, end: shown * 2 * Math.PI }, 0)}
            motion={motion && !plain}
            seen={seen}
          >
            {(drawn, clipPath) => {
              const moved = slicesOf(drawn);
              return order.map((index) => {
                const item = items[index], share = parts[index] ?? 0, slot = slotOf(item.id), slice = moved[index];
                if ((!share && !drawn[index]) || !outer) return null;
                const active = index === selection.index, selected = index === selection.chosenIndex;
                const dimmed = selection.hoveredIndex !== null && !active && !plain;
                const inset = bordered && !thin[index] ? 0.5 : 0;
                const { text, box } = numbers[index] ?? {};
                const still = slicePath(middle, slice, gap, { inset });
                const marker = markerOf(index, slice), leader = lines.find((line) => line.index === index);
                return (
                  <g key={item.id} data-item={item.id} data-slot={slot + 1} data-active={(active && !plain) || undefined} data-dimmed={dimmed || undefined} data-selected={(selected && !plain) || undefined} style={seriesColor(item.color)}>
                    {/* A line starts past a marker. A grown slice covers the start of the line. */}
                    {leader && (
                      <path className="idsPieChart-leader" d={`M${leader.from === leader.bend ? "" : `${leader.from.x} ${leader.from.y}L`}${leader.bend.x} ${leader.bend.y}L${leader.end.x} ${leader.end.y}`} />
                    )}
                    {/* Without an outline, slices that touch run a little under each other, or the background shows through between them. */}
                    <PieSlice
                      still={still}
                      grown={selected ? slicePath(middle, slice, chosenGap(middle, slice, gap, inset, box), { grow, inset }) : still}
                      strokeWidth={bordered ? (thin[index] ? 0 : 1) : gap ? 0 : 1}
                      data-thin={thin[index] || undefined}
                      clipPath={clipPath}
                      {...{ motion, plain, selected, dimmed }}
                    />
                    {box && (
                      <text className="idsPieChart-label" data-slot={slot + 1} x={box.x + box.width / 2} y={box.y + box.height / 2} dy="0.35em" textAnchor="middle">
                        {text}
                      </text>
                    )}
                    {leader && (
                      <text className="idsPieChart-outside" x={leader.end.x + (leader.end.x > middle.x ? lineEnd : -lineEnd)} y={leader.end.y} dy="0.35em" textAnchor={leader.end.x > middle.x ? "start" : "end"}>
                        {texts[index]}
                      </text>
                    )}
                    {marker && <path className="idsChart-marker" data-quiet={quiet || undefined} d={markerPath(slot, marker.x, marker.y, 4.5)} clipPath={clipPath} />}
                  </g>
                );
              });
            }}
          </ChartShapes>
        </ChartPlot>
        {inner > 0 && center !== undefined && (
          <div className="idsPieChart-center" style={{ width: inner * 2, height: inner * 2 }}>{center}</div>
        )}
      </div>
    </div>
  );
});
