import * as React from "react";
import { extractBoxStyles, type BoxStyleProps } from "../box/box-styles";
import { cva } from "class-variance-authority";

export type GridBreakpoint = "base" | "sm" | "md" | "lg" | "xl";
export type ResponsiveValue<T> = T | Partial<Record<GridBreakpoint, T>>;
/** Same basis as Box gap: numbers are pixels, strings are any CSS length. */
export type GridGap = number | string;
export type GridAlignment = "start" | "center" | "end" | "stretch" | "baseline";
export type GridJustification = Exclude<GridAlignment, "baseline">;

type GridHTMLProps = Omit<
  React.HTMLAttributes<HTMLDivElement>,
  keyof BoxStyleProps
>;

export interface GridProps
  extends GridHTMLProps,
    Omit<
      BoxStyleProps,
      "gap" | "rowGap" | "columnGap" | "alignItems" | "justifyItems"
    > {
  /** Equal-width columns. Responsive values carry forward to larger breakpoints. */
  columns?: ResponsiveValue<number>;
  /**
   * Numbers are pixels and strings are CSS lengths, as in Box.
   * Defaults to var(--space-06), 24px at the default space unit.
   */
  gap?: ResponsiveValue<GridGap>;
  rowGap?: ResponsiveValue<GridGap>;
  columnGap?: ResponsiveValue<GridGap>;
  alignItems?: ResponsiveValue<GridAlignment>;
  justifyItems?: ResponsiveValue<GridJustification>;
}

export interface GridItemProps
  extends GridHTMLProps,
    Omit<BoxStyleProps, "alignSelf" | "justifySelf"> {
  /** Numeric spans fit the available columns; full spans the entire row. */
  colSpan?: ResponsiveValue<number | "full">;
  rowSpan?: ResponsiveValue<number>;
  alignSelf?: ResponsiveValue<GridAlignment | "auto">;
  justifySelf?: ResponsiveValue<GridJustification | "auto">;
}

const breakpoints: readonly GridBreakpoint[] = ["base", "sm", "md", "lg", "xl"];
type LayoutStyle = React.CSSProperties &
  Record<`--grid-${string}`, string | number>;

function resolve<T>(value: ResponsiveValue<T> | undefined, fallback: T): T[] {
  let current = fallback;
  return breakpoints.map((breakpoint) => {
    const next =
      value != null && typeof value === "object"
        ? (value as Partial<Record<GridBreakpoint, T>>)[breakpoint]
        : breakpoint === "base"
        ? (value as T | undefined)
        : undefined;
    if (next != null) current = next;
    return current;
  });
}

const variables = <T,>(
  name: string,
  values: T[],
  format: (value: T) => string | number
): LayoutStyle => {
  return Object.fromEntries(
    breakpoints.map((breakpoint, index) => [
      `--grid-${name}-${breakpoint}`,
      format(values[index]),
    ])
  ) as LayoutStyle;
};

const integer = (value: number) =>
  Number.isFinite(value) && value > 0 ? Math.floor(value) || 1 : 1;
// Every breakpoint is written so a nested Grid never inherits its parent's gaps.
const defaultGap = "var(--space-06)";
const length = (value: GridGap) =>
  typeof value === "number" ? `${value}px` : value;

/** Layout only: preserves DOM reading order and adds no interactive grid role. */
export const Grid = React.forwardRef<HTMLDivElement, GridProps>(function Grid(
  {
    columns = 1,
    gap = defaultGap,
    rowGap,
    columnGap,
    alignItems = "stretch",
    justifyItems = "stretch",
    className = "",
    style,
    ...props
  },
  ref
) {
  const gaps = resolve<GridGap>(gap, defaultGap);
  const rows = resolve<GridGap | undefined>(rowGap, undefined);
  const columnsGap = resolve<GridGap | undefined>(columnGap, undefined);
  const boxStyle = extractBoxStyles(props);
  return (
    <div
      {...props}
      ref={ref}
      className={cva("idsGrid-root")({ className })}
      style={{
        ...variables("columns", resolve(columns, 1), integer),
        ...variables(
          "row-gap",
          rows.map((value, index) => value ?? gaps[index]),
          length
        ),
        ...variables(
          "column-gap",
          columnsGap.map((value, index) => value ?? gaps[index]),
          length
        ),
        ...variables("align", resolve(alignItems, "stretch"), (value) => value),
        ...variables(
          "justify",
          resolve(justifyItems, "stretch"),
          (value) => value
        ),
        ...boxStyle,
        ...style,
      }}
    />
  );
});

export const GridItem = React.forwardRef<HTMLDivElement, GridItemProps>(
  function GridItem(
    {
      colSpan = 1,
      rowSpan = 1,
      alignSelf = "auto",
      justifySelf = "auto",
      className = "",
      style,
      ...props
    },
    ref
  ) {
    const boxStyle = extractBoxStyles(props);
    return (
      <div
        {...props}
        ref={ref}
        className={cva("idsGridItem-root")({ className })}
        style={{
          ...variables<number | "full">(
            "item-column",
            resolve(colSpan, 1),
            (value) =>
              value === "full"
                ? "1 / -1"
                : `span min(${integer(value)}, var(--grid-columns, 1))`
          ),
          ...variables(
            "item-row",
            resolve(rowSpan, 1),
            (value) => `span ${integer(value)}`
          ),
          ...variables(
            "item-align",
            resolve(alignSelf, "auto"),
            (value) => value
          ),
          ...variables(
            "item-justify",
            resolve(justifySelf, "auto"),
            (value) => value
          ),
          ...boxStyle,
          ...style,
        }}
      />
    );
  }
);
