import { seriesColor } from "./chart-parts";
import type { Rect } from "./chart-math";

/** Length added past the baseline, where the bar's own frame cuts it off with its corners. */
const beyond = 200;

export interface BarLook {
  tone: "emphasis" | "muted";
  /** 1 to 4, the color of the same slot in a LineChart. */
  slot?: number;
  /** Id of the pattern that stands in for the color where every series shares one. */
  pattern?: string;
}

/** Bands, checks and stripes in a 5px tile. They stay apart in a 10px legend mark and in thin bars. */
const slotPatterns: Record<number, string> = {
  2: "M0 0h5v2.5h-5Z",
  3: "M0 0h2.5v2.5h-2.5ZM2.5 2.5h2.5v2.5h-2.5Z",
  4: "M0 0h2v5h-2Z",
};

export const BarPattern = ({ id, slot }: { id: string; slot: number }) => (
  <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse">
    <rect className="idsBarChart-patternGround" width="5" height="5" />
    <path className="idsBarChart-patternMark" d={slotPatterns[slot]} />
  </pattern>
);

export function BarShape({ tone, slot, pattern, color, series, fill, end, thin, state, ...box }: Rect & BarLook & {
  color?: string;
  series?: string;
  fill?: string;
  /** Side of the value. The bar keeps going past the opposite side, so only the value side is rounded. */
  end?: "top" | "bottom" | "left" | "right";
  /** Too thin for an outline. */
  thin?: boolean;
  /** Whether the legend points to this series or to another one. */
  state?: { "data-highlighted"?: boolean; "data-dimmed"?: boolean };
}) {
  const { width, height } = box;
  const inset = 0.5;
  const past = (on: "top" | "bottom" | "left" | "right") => (end === on ? beyond : 0);
  // The frame is a nested svg, which clips. It keeps the corner radius in CSS, so a theme can change it.
  const shape = (pad: number, w: number, h: number) => ({
    x: pad - past("right"), y: pad - past("bottom"), width: w + past("left") + past("right"), height: h + past("top") + past("bottom"),
  });
  const edge = end === "top" ? { x1: 0, x2: width, y1: height - inset, y2: height - inset }
    : end === "bottom" ? { x1: 0, x2: width, y1: inset, y2: inset }
    : end === "left" ? { x1: width - inset, x2: width - inset, y1: 0, y2: height }
    : { x1: inset, x2: inset, y1: 0, y2: height };
  return (
    <svg
      {...box}
      className="idsBarChart-bar"
      data-tone={tone}
      data-slot={slot}
      data-series={series}
      data-incomplete={fill ? true : undefined}
      data-thin={thin || undefined}
      {...state}
      style={seriesColor(color)}
    >
      <rect className="idsBarChart-fill" data-end={end} style={fill ? { fill } : undefined} {...shape(0, width, height)} />
      {pattern && !fill && <rect className="idsBarChart-pattern" data-end={end} fill={`url(#${pattern})`} {...shape(0, width, height)} />}
      <rect className="idsBarChart-outline" data-end={end} {...shape(inset, Math.max(0, width - 2 * inset), Math.max(0, height - 2 * inset))} />
      {end && <line className="idsBarChart-outline" {...edge} />}
    </svg>
  );
}
