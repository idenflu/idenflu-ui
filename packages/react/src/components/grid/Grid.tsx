import * as React from "react";
import { cva } from "class-variance-authority";
import { extractBoxStyles, type BoxStyleProps } from "../box/box-styles";
import { breakpoints, useGridBreakpoint, type GridBreakpoint } from "./use-grid-breakpoint";

export type { GridBreakpoint };
export type ResponsiveValue<T> = T | Partial<Record<GridBreakpoint, T>>;
/** px 숫자, 'space-01'부터 'space-20'까지의 토큰 이름이나 CSS 길이입니다. */
export type GridGap = number | string;
export type GridAlignment = "start" | "center" | "end" | "stretch" | "baseline";
export type GridJustification = Exclude<GridAlignment, "baseline">;

type GridHTMLProps = Omit<React.HTMLAttributes<HTMLDivElement>, keyof BoxStyleProps>;

export interface GridProps extends GridHTMLProps, Omit<BoxStyleProps,
  "gap" | "rowGap" | "columnGap" | "alignItems" | "justifyItems" | "alignSelf" | "justifySelf"
> {
  /**
   * 자식을 배치할 격자를 만듭니다. 중첩하면 바깥 Grid의 항목이면서 안쪽 자식의 격자가 됩니다.
   * @defaultValue false
   */
  container?: boolean;
  /**
   * 컨테이너의 열 수입니다. { xs: 1, md: 3 }처럼 컨테이너 너비 구간별로 지정할 수 있습니다.
   * @defaultValue 12
   */
  columns?: ResponsiveValue<number>;
  /**
   * 부모 Grid에서 차지할 열 수입니다. 부모의 열 수를 넘지 않으며, full은 한 행 전체를
   * 차지합니다.
   * @defaultValue 1
   */
  size?: ResponsiveValue<number | "full">;
  /**
   * 부모 Grid에서 차지할 행 수입니다.
   * @defaultValue 1
   */
  rowSpan?: ResponsiveValue<number>;
  /**
   * 컨테이너의 행과 열 간격입니다. 숫자는 px이며 'space-04' 같은 토큰 이름이나 CSS 길이도
   * 사용할 수 있습니다.
   * @defaultValue 'space-06'
   */
  gap?: ResponsiveValue<GridGap>;
  /**
   * 행 간격입니다. gap보다 우선합니다.
   * @defaultValue gap
   */
  rowGap?: ResponsiveValue<GridGap>;
  /**
   * 열 간격입니다. gap보다 우선합니다.
   * @defaultValue gap
   */
  columnGap?: ResponsiveValue<GridGap>;
  /**
   * 컨테이너 안 항목의 세로 정렬입니다.
   * @defaultValue 'stretch'
   */
  alignItems?: ResponsiveValue<GridAlignment>;
  /**
   * 컨테이너 안 항목의 가로 정렬입니다.
   * @defaultValue 'stretch'
   */
  justifyItems?: ResponsiveValue<GridJustification>;
  /**
   * 부모 Grid에서 이 항목만 세로로 정렬합니다.
   * @defaultValue 'auto'
   */
  alignSelf?: ResponsiveValue<GridAlignment | "auto">;
  /**
   * 부모 Grid에서 이 항목만 가로로 정렬합니다.
   * @defaultValue 'auto'
   */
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
  return /^space-(?:0[1-9]|1\d|20)$/.test(value) ? `var(--ids-${value})` : value;
}

const GridContext = React.createContext<{ at: GridBreakpoint; columns: number } | null>(null);
const gridClasses = cva("idsGrid-root", {
  variants: { container: { true: "idsGrid-container" } },
});

/**
 * 읽는 순서를 바꾸지 않는 CSS Grid입니다. 컨테이너 속성은 이 Grid의 너비를, 항목 속성은
 * 부모 Grid의 너비를 기준으로 적용합니다. xs, sm, md, lg, xl의 시작 너비는 0, 26, 40,
 * 60, 80rem이며 서버에서는 xs로 렌더링합니다.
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
