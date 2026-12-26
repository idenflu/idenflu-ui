import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";
import { legendPlace, partAt, shares, slotCount, type ChartValue } from "./chart-math";
import { ChartLegend, markerPath, rootStyle, seriesColor, slotMark, useDataProblem, usePointerReading, useSelection, useSlots, useWidth } from "./chart-parts";
import { ChartTooltip } from "./ChartTooltip";
import { ChartShapes } from "./ChartShapes";
import type { ChartClassNames, ChartColors, ChartLegendAlign, ChartMarkerShape } from "./chart-types";

export interface ProportionBarItem {
  id: string;
  label: string;
  value: number;
  /** Any CSS color instead of the series color. */
  color?: string;
  /** Shape under the segment. It also picks the matching color unless one is given. */
  marker?: ChartMarkerShape;
}

export interface ProportionBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Accessible name, such as "11월 채널별 접수 비중". */
  label: string;
  items: readonly ProportionBarItem[];
  /** Up to four colors for the items without a color of their own. The rest keep the default colors. */
  colors?: ChartColors;
  /** Bar height in pixels. */
  size?: number;
  /** auto marks segments of 6% or more. Show the same ChartMarker beside each name. */
  markers?: "auto" | "none";
  /** Names with their markers around the bar. right moves below while the bar would be narrower than 300px. */
  legend?: "top" | "bottom" | "right" | "none";
  /** Along the bar: from its left edge, or from its top for a list on the right. */
  legendAlign?: ChartLegendAlign;
  /** item shows the name, value and share of the segment under the pointer. A press keeps it. */
  tooltip?: "item" | "none";
  /** Value with its unit, for the tooltip and screen readers. */
  formatValue?: (value: number) => string;
  /**
   * Moves the shapes when they first appear and when values change. false shows every change at once.
   * Reduced motion and print always do.
   */
  motion?: boolean;
  classNames?: ChartClassNames;
}

const proportionBar = cva("idsProportionBar-root", {
  variants: { legend: { true: "idsChart-root", false: null } },
});

/** Widths a narrow segment answers to, for a cursor and for a finger. */
const cursorReach = 10, fingerReach = 24;

/** Parts of one total at their real share. Names, values and percentages belong to a list or table beside it. */
export const ProportionBar = React.forwardRef<HTMLDivElement, ProportionBarProps>(function ProportionBar(
  { label, items, colors, size = 10, markers = "auto", legend = "none", legendAlign, tooltip = "item", formatValue, motion = true, className, classNames, style, ...props }, ref,
) {
  const { locale, messages: { chart: text } } = useLocale();
  const [plotRef, width, plotNode] = useWidth();
  const [rulerRef, measured] = useWidth();
  const [rootRef, rootWidth] = useWidth();
  // The same slots as a PieChart of the same items, also for the ones drawn as the rest.
  const slotOf = useSlots(items.map(({ id, marker }) => ({ key: id, marker })), slotCount);
  const wrong = items.filter((item) => !Number.isFinite(item.value) || item.value < 0);
  useDataProblem("ProportionBar", label, [
    wrong.length > 0 && `비중은 0 이상의 숫자로만 계산합니다: ${wrong.map((item) => `${item.label} ${item.value}`).join(", ")}.`,
    items.filter((item) => slotOf(item.id) === slotCount && !item.color).length > 1
      && `항목이 ${items.length}개입니다. 기본 색은 ${slotCount}개까지 구분하고 나머지는 같은 색으로 표시하므로 작은 항목을 '기타'로 묶으세요.`,
  ]);
  const height = markers === "auto" ? size + 16 : size;
  const parts = shares(items.map((item) => item.value));
  const edgesOf = (shares: readonly ChartValue[]) => {
    let end = 0;
    return shares.map((share) => ({ start: end, end: (end += (share ?? 0) * width) }));
  };
  const edges = edgesOf(parts), seen = React.useRef(false);
  const selection = useSelection(plotNode, items.map((item) => item.id), tooltip !== "none");
  const { pointer, handlers } = usePointerReading(selection, (event) => {
    const { left } = event.currentTarget.getBoundingClientRect();
    return partAt(Math.min(width - 1, Math.max(0, event.clientX - left)), edges, event.pointerType === "touch" ? fingerReach : cursorReach);
  });
  const root = { ...props, ref, className: proportionBar({ legend: legend !== "none", className }), style: rootStyle(colors, style) };
  const problem = !items.length ? text.noData : wrong.length ? text.invalidShare : parts[0] === null ? text.zeroTotal : null;
  if (problem) return <div {...root}><p className="idsChart-note" style={{ minHeight: height }}>{problem}</p></div>;

  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const describe = (value: number) => formatValue?.(value) ?? value.toLocaleString(locale);
  const percentOf = (index: number) => percent.format(parts[index] ?? 0);
  const open = selection.openIndex;
  const mark = (item: ProportionBarItem) => slotMark(slotOf(item.id), item.color);
  const place = legendPlace(legend, rootWidth, items.map((item) => item.label), measured || 12);
  return (
    <div {...root} data-legend={legend === "none" ? undefined : place} role="img" aria-label={`${label}: ${items.map((item, index) => `${item.label} ${describe(item.value)} ${percentOf(index)}`).join(", ")}`}>
      {legend !== "none" && (
        <>
          <ChartLegend align={legendAlign} className={classNames?.legend}>
            {items.map((item) => <span className="idsChart-key" key={item.id}>{mark(item)}{item.label}</span>)}
          </ChartLegend>
          <span ref={rootRef} className="idsChart-measure" aria-hidden="true"><span ref={rulerRef} className="idsChart-ruler" /></span>
        </>
      )}
      <div
        ref={plotRef}
        className={classNames?.plot ? `idsProportionBar-plot ${classNames.plot}` : "idsProportionBar-plot"}
        data-tooltip={tooltip === "none" ? undefined : tooltip}
        {...(tooltip === "none" ? undefined : handlers)}
      >
        <svg className="idsChart-svg" viewBox={width > 0 ? `0 0 ${width} ${height}` : undefined} style={{ height: width > 0 ? "auto" : height }} aria-hidden="true">
          {width > 0 && (
            <ChartShapes
              ids={items.map((item) => item.id)}
              values={parts}
              scale={{ min: 0, max: 1 }}
              reveal={(shown) => `M0 0H${width * shown}V${height}H0Z`}
              {...{ motion, seen }}
            >
              {(drawn, clipPath) => edgesOf(drawn).map(({ start, end }, index) => {
                const item = items[index], share = parts[index] ?? 0, slot = slotOf(item.id);
                if (!share && !drawn[index]) return null;
                // The divider comes out of the segment, so every end stays at its exact share.
                const gap = start > 0 && end - start > 3 ? 2 : 0;
                return (
                  <g key={item.id} data-item={item.id} data-slot={slot + 1} style={seriesColor(item.color)} clipPath={clipPath}>
                    <rect className="idsProportionBar-segment" x={start + gap} width={end - start - gap} height={size} />
                    {markers === "auto" && share >= 0.06 && share * width >= 14 && (
                      <path className="idsChart-marker" d={markerPath(slot, start + gap + 6, size + 9, 4.5)} />
                    )}
                  </g>
                );
              })}
            </ChartShapes>
          )}
        </svg>
      </div>
      {open !== null && plotNode && width > 0 && (
        <ChartTooltip
          anchor={plotNode}
          marks={{ x: edges[open].start, y: 0, width: edges[open].end - edges[open].start, height: size }}
          side="above"
          onDismiss={selection.dismiss}
          className={classNames?.tooltip}
          rows={[{
            key: items[open].id,
            mark: mark(items[open]),
            label: items[open].label,
            value: `${describe(items[open].value)} · ${percentOf(open)}`,
          }]}
          {...{ pointer, width }}
        />
      )}
    </div>
  );
});
