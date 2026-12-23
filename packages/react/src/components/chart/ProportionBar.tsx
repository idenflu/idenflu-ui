import * as React from "react";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";
import { shares } from "./chart-math";
import { markerPath, seriesColor, useDataProblem, useSlots, useWidth } from "./chart-parts";
import type { ChartMarkerShape } from "./chart-types";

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
  /** Bar height in pixels. */
  size?: number;
  /** auto marks segments of 6% or more. Show the same ChartMarker beside each name. */
  markers?: "auto" | "none";
  /** Value with its unit for screen readers. */
  formatValue?: (value: number) => string;
}

const proportionBar = cva("idsProportionBar-root");

/** Parts of one total at their real share. Names, values and percentages belong to a list or table beside it. */
export const ProportionBar = React.forwardRef<HTMLDivElement, ProportionBarProps>(function ProportionBar(
  { label, items, size = 10, markers = "auto", formatValue, className, ...props }, ref,
) {
  const { locale, messages: { chart: text } } = useLocale();
  const [plotRef, width] = useWidth();
  const slotOf = useSlots(items.map(({ id, marker }) => ({ key: id, marker })));
  const wrong = items.filter((item) => !Number.isFinite(item.value) || item.value < 0);
  useDataProblem("ProportionBar", label, [
    wrong.length > 0 && `비중은 0 이상의 숫자로만 계산합니다: ${wrong.map((item) => `${item.label} ${item.value}`).join(", ")}.`,
  ]);
  const height = markers === "auto" ? size + 16 : size;
  const parts = shares(items.map((item) => item.value));
  const root = { ...props, ref, className: proportionBar({ className }) };
  const problem = !items.length ? text.noData : wrong.length ? text.invalidShare : parts[0] === null ? text.zeroTotal : null;
  if (problem) return <div {...root}><p className="idsChart-note" style={{ minHeight: height }}>{problem}</p></div>;

  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const describe = (value: number) => formatValue?.(value) ?? value.toLocaleString(locale);
  let end = 0;
  return (
    <div {...root} role="img" aria-label={`${label}: ${items.map((item, index) => `${item.label} ${describe(item.value)} ${percent.format(parts[index] ?? 0)}`).join(", ")}`}>
      <div ref={plotRef} className="idsProportionBar-plot">
        <svg className="idsChart-svg" viewBox={width > 0 ? `0 0 ${width} ${height}` : undefined} style={{ height: width > 0 ? "auto" : height }} aria-hidden="true">
          {width > 0 && items.map((item, index) => {
            const share = parts[index] ?? 0, start = end, slot = slotOf(item.id);
            end += share * width;
            if (!share) return null;
            // The divider comes out of the segment, so every end stays at its exact share.
            const gap = start > 0 && end - start > 3 ? 2 : 0;
            return (
              <g key={item.id} data-item={item.id} data-slot={slot + 1} style={seriesColor(item.color)}>
                <rect className="idsProportionBar-segment" x={start + gap} width={end - start - gap} height={size} />
                {markers === "auto" && share >= 0.06 && end - start >= 14 && (
                  <path className="idsChart-marker" d={markerPath(slot, start + gap + 6, size + 9, 4.5)} />
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
});
