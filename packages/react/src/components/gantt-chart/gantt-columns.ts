import type * as React from "react";
import type { GanttChartColumn } from "./gantt-types";

/** The order for columns that the app did not place itself. */
export const allColumns: readonly GanttChartColumn[] = ["id", "assignee", "start", "end", "duration", "progress"];

/** Widths in units of --ids-space-unit: with half the padding in a small chart, and with all of it. */
const units: Record<Exclude<GanttChartColumn, "id">, readonly [tight: number, full: number]> = {
  assignee: [18, 22], start: [17, 19], end: [17, 19], duration: [16, 18], progress: [16, 18],
};
/** A date has more room once it shows its year. */
const dateWithYear = [27, 30] as const;
/** The narrowest name beside the columns, and the one that lets the columns have all of their padding. */
const leastName = 34;
const easyName = 40;
/** A phone keeps the lines below the names, even for a single column. */
const leastChart = 76;
/** The names and the columns together leave the rest of the chart to the bars. */
export const paneShare = 0.7;

/** Columns that exist, each once, in the order of the app. The ID always stands before the names. */
export const knownColumns = (columns: readonly GanttChartColumn[]) =>
  [...new Set(columns)].filter((column) => allColumns.includes(column)).sort((a, b) => Number(b === "id") - Number(a === "id"));

/** Room for the longest ID in units, as long as the names can spare it. A cut one is whole in the tooltip and when it is copied. */
export function idUnits(ids: readonly string[]) {
  const longest = ids.reduce((most, id) => Math.max(most, id.length), 0);
  // Short ones share the least width, so numbers such as 1.2 keep a column of their own in a narrow chart.
  return longest < 6 ? 14 : Math.min(28, Math.ceil((longest * 7.5 + 26) / 4));
}

/** Turns a column on or off. One that returns goes behind the column it followed in `order`. */
export function toggleColumn(columns: readonly GanttChartColumn[], column: GanttChartColumn, order: readonly GanttChartColumn[]) {
  if (columns.includes(column)) return columns.filter((other) => other !== column);
  const before = order.slice(0, order.indexOf(column)).reverse().find((other) => columns.includes(other));
  const at = before ? columns.indexOf(before) + 1 : 0;
  return [...columns.slice(0, at), column, ...columns.slice(at)];
}

/** Every column in the first order of the app, with the ones it left out at their usual place. */
export const fullOrder = (columns: readonly GanttChartColumn[]) =>
  allColumns.reduce<readonly GanttChartColumn[]>(
    (order, column) => (order.includes(column) ? order : toggleColumn(order, column, allColumns)), columns);

/**
 * Sizes that the style sheet reads, and the widths of the chart below which the columns fold: without the
 * ID, which then stands inside the names, and with it. `id` is the width of its column, or 0.
 */
export function columnSizes(columns: readonly Exclude<GanttChartColumn, "id">[], shortDates: boolean, id: number) {
  const widths = columns.map((column) => (!shortDates && (column === "start" || column === "end") ? dateWithYear : units[column]));
  const sum = (at: 0 | 1) => widths.reduce((total, width) => total + width[at], 0), tight = sum(0);
  const length = (count: number) => `calc(var(--ids-space-unit) * ${count})`;
  const least = (beside: number) => length(Math.max(leastChart, Math.ceil((beside + leastName) / paneShare)));
  return {
    idStyle: { "--_ids-gantt-chart-id-width": length(id) } as React.CSSProperties,
    style: {
      "--_ids-gantt-chart-columns-width": `clamp(${length(tight)}, calc(${paneShare * 100}cqi - ${length(easyName)} - var(--_ids-gantt-chart-id-width)), ${length(sum(1))})`,
      "--_ids-gantt-chart-columns": widths.map((width) => `minmax(0, ${width[0]}fr)`).join(" "),
      // What a column gets beyond its tight width goes to its padding.
      "--_ids-gantt-chart-column-padding":
        `clamp(var(--ids-space-01), calc(var(--ids-space-01) + (var(--_ids-gantt-chart-columns-width) - ${length(tight)}) / ${columns.length * 2 || 1}), var(--ids-space-02))`,
    } as React.CSSProperties,
    least: least(tight),
    leastWithId: least(tight + id),
  };
}
