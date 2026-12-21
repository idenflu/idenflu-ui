import * as React from "react";
import { extractBoxStyles, type BoxStyleProps } from "../box/box-styles";
import { cva } from "class-variance-authority";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

export type GridBreakpoint = "base" | "sm" | "md" | "lg" | "xl";
export type ResponsiveValue<T> = T | Partial<Record<GridBreakpoint, T>>;
/** Same basis as Box gap: numbers are pixels, strings are any CSS length. */
export type GridGap = number | string;
export type GridAlignment = "start" | "center" | "end" | "stretch" | "baseline";
export type GridJustification = Exclude<GridAlignment, "baseline">;
/**
 * Column counts by the width of the Grid itself. `base` applies below every
 * minimum width and during server rendering. Every other key is a minimum
 * content width of the Grid element in `px` or `rem`, such as `"26rem"`.
 * `rem` follows the font size of the document root. The widest minimum the
 * Grid reaches wins. Ties use the larger column count, in any key order.
 */
export interface GridContainerColumns {
  base: number;
  [minWidth: `${number}px` | `${number}rem`]: number;
}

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
  /**
   * Equal-width columns by viewport width. Responsive values carry forward to
   * larger breakpoints. Ignored while `containerColumns` is set.
   */
  columns?: ResponsiveValue<number>;
  /**
   * Equal-width columns by the content width of this Grid element, without its
   * padding and border, instead of the viewport. Takes precedence over
   * `columns`. Server rendering and the first client render use `base`.
   * `gap`, alignment and GridItem breakpoints stay on the viewport, and
   * `colSpan` is limited to the resulting column count.
   */
  containerColumns?: GridContainerColumns;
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

interface ContainerStep {
  min: number;
  rem: boolean;
  columns: number;
}
interface ContainerLayout {
  key: string;
  base: number;
  steps: ContainerStep[];
  rem: boolean;
}

/** Keys that are not a non-negative px or rem length are ignored. */
function containerLayout(
  value: GridContainerColumns | undefined
): ContainerLayout | null {
  if (value == null || typeof value !== "object") return null;
  const steps: ContainerStep[] = [];
  for (const [name, columns] of Object.entries(value)) {
    const match = /^(\+?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(px|rem)$/.exec(name);
    if (!match || columns == null) continue;
    const min = Number(match[1]);
    if (!Number.isFinite(min)) continue;
    steps.push({ min, rem: match[2] === "rem", columns: integer(columns) });
  }
  // Sorted so the same widths in another key order keep the same observer.
  steps.sort(
    (a, b) =>
      a.min - b.min || Number(a.rem) - Number(b.rem) || a.columns - b.columns
  );
  const base = integer(value.base);
  return {
    key: [base, ...steps.map((s) => [s.min, s.rem, s.columns])].join(),
    base,
    steps,
    rem: steps.some((step) => step.rem),
  };
}

/** The widest minimum the width reaches; equal minimums keep the most columns. */
function containerColumnCount(
  layout: ContainerLayout,
  width: number,
  rootFontSize: number
) {
  let columns = layout.base;
  let widest = -1;
  for (const step of layout.steps) {
    // Rounded so a rem product such as 0.1 * 3 does not miss its own boundary.
    const min = step.rem
      ? Number((step.min * rootFontSize).toPrecision(15))
      : step.min;
    if (min > width || min < widest) continue;
    columns = min === widest ? Math.max(columns, step.columns) : step.columns;
    widest = min;
  }
  return columns;
}

/** Content width in CSS pixels, or null while the element has no box. */
function contentWidth(element: HTMLElement, view: Window) {
  const style = view.getComputedStyle(element);
  // A hidden element reports auto or a percentage instead of a used width.
  if (!style.width.endsWith("px")) return null;
  const width = parseFloat(style.width);
  if (style.boxSizing !== "border-box") return width;
  const edges = [
    style.paddingLeft,
    style.paddingRight,
    style.borderLeftWidth,
    style.borderRightWidth,
  ];
  return Math.max(
    0,
    edges.reduce((rest, edge) => rest - (parseFloat(edge) || 0), width)
  );
}

/**
 * Column count for the measured width of the element, or null without
 * containerColumns. Only a Grid with containerColumns is observed.
 */
function useContainerColumns(
  root: React.RefObject<HTMLDivElement | null>,
  value: GridContainerColumns | undefined
) {
  const parsed = containerLayout(value);
  // The prop is usually a new object each render; observe again only when its content changes.
  const layout = React.useMemo(() => parsed, [parsed?.key]);
  const [matched, setMatched] = React.useState<{
    layout: ContainerLayout;
    columns: number;
  } | null>(null);
  const count =
    layout && (matched?.layout === layout ? matched.columns : layout.base);

  useClientLayoutEffect(() => {
    const element = root.current;
    const doc = element?.ownerDocument;
    const view = doc?.defaultView;
    if (!layout?.steps.length || !element || !doc || !view) return;
    let width = contentWidth(element, view);
    let lastCount = count;
    const update = () => {
      if (width == null) return;
      const rootFontSize = layout.rem
        ? parseFloat(view.getComputedStyle(doc.documentElement).fontSize)
        : 16;
      const columns = containerColumnCount(
        layout, width, Number.isFinite(rootFontSize) ? rootFontSize : 16
      );
      // Skip the state update itself, including repeated notifications before React commits.
      if (columns === lastCount) return;
      lastCount = columns;
      setMatched({ layout, columns });
    };
    // Measured before paint so a mounted grid does not flash its base columns.
    update();
    const Observer = (
      view as Window & { ResizeObserver?: typeof ResizeObserver }
    ).ResizeObserver;
    if (!Observer) return;
    const observer = new Observer((entries) => {
      for (const entry of entries) {
        const { width: next, height } = entry.contentRect;
        // A hidden grid reports an empty box: keep its layout until it is shown again.
        if (entry.target === element && (next || height)) width = next;
      }
      update();
    });
    observer.observe(element);
    let probe: HTMLElement | undefined;
    if (layout.rem) {
      // The root font size can change while the grid keeps its size. A 1rem
      // box outside the grid reports that change to the same observer.
      probe = doc.createElement("div");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText =
        "position:fixed;top:0;left:0;box-sizing:content-box;width:1rem;height:0;margin:0;padding:0;border:0;visibility:hidden;pointer-events:none";
      (doc.body ?? doc.documentElement).append(probe);
      observer.observe(probe);
    }
    return () => {
      observer.disconnect();
      probe?.remove();
    };
  }, [layout]);

  return count;
}

/** Layout only: preserves DOM reading order and adds no interactive grid role. */
export const Grid = React.forwardRef<HTMLDivElement, GridProps>(function Grid(
  {
    columns = 1,
    containerColumns,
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
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  // One count at every breakpoint lets the existing variables and the GridItem span limit follow the container.
  const containerCount = useContainerColumns(root, containerColumns);
  const gaps = resolve<GridGap>(gap, defaultGap);
  const rows = resolve<GridGap | undefined>(rowGap, undefined);
  const columnsGap = resolve<GridGap | undefined>(columnGap, undefined);
  const boxStyle = extractBoxStyles(props);
  return (
    <div
      {...props}
      ref={root}
      className={cva("idsGrid-root")({ className })}
      style={{
        ...variables("columns", resolve(containerCount ?? columns, 1), integer),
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
