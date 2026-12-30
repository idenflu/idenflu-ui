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

/** Classes for charts that can show a selected interval. */
export interface ChartViewClassNames extends ChartClassNames {
  /** Start, end and reset of the shown range, in a BarChart, LineChart or ComboChart with `rangeSelection`. */
  range?: string;
}

/** Consecutive categories, both ends included. The ends are values of `categoryKey`. */
export interface ChartRange {
  start: string;
  end: string;
}

/** Which series and categories a BarChart, LineChart or ComboChart shows. `data` and `series` stay complete. */
export interface ChartViewProps {
  /**
   * Turns legend names into buttons. Hover or keyboard focus highlights a series. Press to hide or show it.
   * LineChart keeps the names in the legend. A ComboChart axis leaves with its last visible series.
   * Without a legend there are no buttons.
   */
  legendToggle?: boolean;
  /** Keys of the hidden series. The others keep their color, marker and line pattern. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (keys: string[]) => void;
  /** Adds start and end controls, and marks a range with a sideways drag. Vertical bars and lines only. */
  rangeSelection?: boolean;
  /** The shown categories, or null for all. All are shown while an end is not in `data`. */
  range?: ChartRange | null;
  defaultRange?: ChartRange | null;
  /** null when all categories are shown again. */
  onRangeChange?: (range: ChartRange | null) => void;
}

/** File format of an exported chart, also the extension of the file. */
export type ChartExportFormat = "png" | "svg" | "csv";

/** Saving a BarChart, LineChart, ComboChart or PieChart as a file. */
export interface ChartExportProps {
  /**
   * Adds a button that saves what the chart shows: the shown range and the series that are not hidden,
   * without the chosen item. It is off while the chart shows no data.
   */
  exportable?: boolean;
  /**
   * Formats to choose from, in this order. Defaults to all of them, and an empty list leaves the button out.
   * csv has the full names of the items and the values without a unit. The cell of a null stays empty.
   */
  exportFormats?: readonly ChartExportFormat[];
  /** Defaults to "chart". The extension follows the format and replaces a .png, .svg or .csv at the end. */
  exportFileName?: string;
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

export interface ChartReferenceBand {
  /** Inclusive lower bound, strictly below to. */
  from: number;
  /** Inclusive upper bound. */
  to: number;
  label: string;
  /** Defaults to the neutral reference color. */
  tone?: "neutral" | "success" | "warning" | "danger";
}

export interface ChartReferences {
  /** Additional dashed lines. Their labels and values are printed below the plot. */
  referenceLines?: readonly ChartReferenceLine[];
  /** Named ranges behind the observations. Reversed, empty and non-finite ranges are ignored. */
  referenceBands?: readonly ChartReferenceBand[];
}

/** Props that BarChart, LineChart and ComboChart share. A ComboChart has no `referenceLine`. */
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
  /**
   * null when the item is released, also by a press outside the chart or a choice in another one. Those two
   * only release what a person chose here, never the value of the app.
   */
  onValueChange?: (value: string | null) => void;
  /**
   * Moves the shapes when they first appear and when values change. false shows every change at once.
   * Reduced motion and print always do.
   */
  motion?: boolean;
  classNames?: ChartClassNames;
}
