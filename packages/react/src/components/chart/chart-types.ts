import type * as React from "react";

/** Marker shapes in the order charts assign them. Each one has its own color and line pattern. */
export type ChartMarkerShape = "circle" | "square" | "diamond" | "triangle";

export interface ChartClassNames {
  /** Names and colors around the plot. */
  legend?: string;
  /** The focusable plot. */
  plot?: string;
  /** Values of the item being read. */
  tooltip?: string;
}

/** CSS colors in the order charts assign them. One list serves both themes. */
export type ChartColors = readonly string[] | { light: readonly string[]; dark: readonly string[] };

export type ChartLegendAlign = "start" | "center" | "end";

/** How a line gets from one observed value to the next. The values themselves stay the same. */
export type ChartCurve = "linear" | "smooth" | "step";

export interface ChartReferenceLine {
  value: number;
  /** Visible name, such as "목표 90%". */
  label: string;
}

/** Props that BarChart and LineChart share. */
export interface ChartBaseProps<T>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange"> {
  /** Accessible name of the chart. */
  label: string;
  /** One object per category, in display order. */
  data: readonly T[];
  /** Property that identifies a category. Its value must be unique and is the chosen `value`. */
  categoryKey: Extract<keyof T, string>;
  /** Up to four colors for the series without a color of their own. The rest keep the default colors. */
  colors?: ChartColors;
  /** Full category name for the tooltip, screen readers and shortened axes. Defaults to the category value. */
  formatCategory?: (row: T, index: number) => string;
  /** Short name on the axis, such as "3주". Defaults to the full name. */
  formatCategoryTick?: (row: T, index: number) => string;
  /** Second line under the axis name, such as a date range. The tooltip always shows it. */
  formatCategoryDetail?: (row: T, index: number) => string;
  /** Value with its unit, for the tooltip and screen readers. */
  formatValue?: (value: number) => string;
  /** Short value on the axis and marks. */
  formatTick?: (value: number) => string;
  /** Plot height in pixels, without axis names. */
  height?: number;
  /** Guide lines. The zero line and axis values stay. */
  grid?: boolean;
  referenceLine?: ChartReferenceLine;
  /**
   * Where the names are. auto is above the plot, or at the line ends of a LineChart where they fit.
   * right becomes a list, and moves below while the plot would be narrower than 300px.
   */
  legend?: "auto" | "top" | "bottom" | "right" | "none";
  /** Along the plot: from its left edge, or from its top for a list on the right. */
  legendAlign?: ChartLegendAlign;
  /** axis shows the values of every series at the pointer or the chosen item. none keeps the highlight only. */
  tooltip?: "axis" | "none";
  /** Category value of the chosen item, or null. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /**
   * Moves the shapes when they first appear and when values change. false shows every change at once.
   * Reduced motion and print always do.
   */
  motion?: boolean;
  classNames?: ChartClassNames;
}
