import type * as React from "react";

/** Marker shapes in the order charts assign them. Each one has its own color and line pattern. */
export type ChartMarkerShape = "circle" | "square" | "diamond" | "triangle";

export interface ChartClassNames {
  /** Names, colors and the values of the chosen item above the plot. */
  legend?: string;
  /** The focusable plot. */
  plot?: string;
}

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
  /** Full category name for the value area, screen readers and shortened axes. Defaults to the category value. */
  formatCategory?: (row: T, index: number) => string;
  /** Short name on the axis, such as "3주". Defaults to the full name. */
  formatCategoryTick?: (row: T, index: number) => string;
  /** Second line under the axis name, such as a date range. It always appears with the chosen item. */
  formatCategoryDetail?: (row: T, index: number) => string;
  /** Value with its unit, for the value area and screen readers. */
  formatValue?: (value: number) => string;
  /** Short value on the axis and marks. */
  formatTick?: (value: number) => string;
  /** Plot height in pixels, without axis names. */
  height?: number;
  /** Guide lines. The zero line and axis values stay. */
  grid?: boolean;
  referenceLine?: ChartReferenceLine;
  /** Category value of the chosen item, or null. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  classNames?: ChartClassNames;
}
