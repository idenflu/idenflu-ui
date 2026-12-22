import * as React from "react";
import { cva } from "class-variance-authority";
import { extractBoxStyles, type BoxStyleProps } from "../box/box-styles";
import { breakpoints, useGridBreakpoint, type GridBreakpoint } from "./use-grid-breakpoint";

export type { GridBreakpoint };
export type ResponsiveValue<T> = T | Partial<Record<GridBreakpoint, T>>;
/** Numeric pixels, space-01 through space-20, or a CSS length. */
export type GridGap = number | string;
export type GridAlignment = "start" | "center" | "end" | "stretch" | "baseline";
export type GridJustification = Exclude<GridAlignment, "baseline">;

type GridHTMLProps = Omit<React.HTMLAttributes<HTMLDivElement>, keyof BoxStyleProps>;

export interface GridProps extends GridHTMLProps, Omit<BoxStyleProps,
  "gap" | "rowGap" | "columnGap" | "alignItems" | "justifyItems" | "alignSelf" | "justifySelf"
> {
  /** Create a grid for the children. A nested container can also span parent cells. */
  container?: boolean;
  /** Equal columns in this container. Defaults to 12. */
  columns?: ResponsiveValue<number>;
  /** Span in the parent grid, clamped to its columns. Defaults to 1. */
  size?: ResponsiveValue<number | "full">;
  /** Rows spanned in the parent grid. Defaults to 1. */
  rowSpan?: ResponsiveValue<number>;
  /** Container spacing. Defaults to space-06. Axis overrides take precedence. */
  gap?: ResponsiveValue<GridGap>;
  rowGap?: ResponsiveValue<GridGap>;
  columnGap?: ResponsiveValue<GridGap>;
  alignItems?: ResponsiveValue<GridAlignment>;
  justifyItems?: ResponsiveValue<GridJustification>;
  alignSelf?: ResponsiveValue<GridAlignment | "auto">;
  justifySelf?: ResponsiveValue<GridJustification | "auto">;
}

function resolve<T>(value: ResponsiveValue<T> | undefined, at: GridBreakpoint, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value !== "object") return value;
  let result = fallback;
  for (const key of breakpoints) {
    result = (value as Partial<Record<GridBreakpoint, T>>)[key] ?? result;
    if (key === at) break;
  }
  return result;
}

const integer = (value: number) =>
  Number.isFinite(value) && value >= 1 ? Math.floor(value) : 1;

function length(value: GridGap) {
  if (typeof value === "number") return `${value}px`;
  return /^space-(?:0[1-9]|1\d|20)$/.test(value) ? `var(--${value})` : value;
}

const GridContext = React.createContext<{ at: GridBreakpoint; columns: number } | null>(null);
const gridClasses = cva("idsGrid-root", {
  variants: { container: { true: "idsGrid-container" } },
});

/**
 * CSS Grid with ordinary DOM reading order. Container props use the content
 * width of this grid, item props use its parent's. The minimum widths for
 * xs/sm/md/lg/xl are 0/26/40/60/80rem. SSR starts at xs.
 */
export const Grid = React.forwardRef<HTMLDivElement, GridProps>(function Grid(
  {
    container = false, columns, size, rowSpan,
    gap, rowGap, columnGap, alignItems, justifyItems, alignSelf, justifySelf,
    className, style, ...props
  },
  ref
) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const parent = React.useContext(GridContext);
  const at = useGridBreakpoint(root, container);
  const count = integer(resolve(columns, at, 12));
  const context = React.useMemo(
    () => container ? { at, columns: count } : null,
    [container, at, count]
  );

  const layout: React.CSSProperties = {};
  if (parent) {
    const span = resolve<number | "full">(size, parent.at, 1);
    layout.gridColumn = span === "full" ? "1 / -1" : `span ${Math.min(integer(span), parent.columns)}`;
    layout.gridRow = `span ${integer(resolve(rowSpan, parent.at, 1))}`;
    layout.alignSelf = resolve(alignSelf, parent.at, "auto");
    layout.justifySelf = resolve(justifySelf, parent.at, "auto");
  }
  if (container) {
    const spacing = resolve<GridGap>(gap, at, "space-06");
    layout.gridTemplateColumns = `repeat(${count}, minmax(0, 1fr))`;
    layout.rowGap = length(resolve(rowGap, at, spacing));
    layout.columnGap = length(resolve(columnGap, at, spacing));
    layout.alignItems = resolve(alignItems, at, "stretch");
    layout.justifyItems = resolve(justifyItems, at, "stretch");
  }

  const boxStyle = extractBoxStyles(props);
  return (
    <GridContext.Provider value={context}>
      <div
        data-ids-grid-breakpoint={container ? at : undefined}
        {...props}
        ref={root}
        className={gridClasses({ container, className })}
        style={{ ...layout, ...boxStyle, ...style }}
      />
    </GridContext.Provider>
  );
});
