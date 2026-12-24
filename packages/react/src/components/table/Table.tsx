import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";
import { TableScrollbars } from "./TableScrollbars";
import { useTableScrollEdges } from "./table-scroll-edges";
import { useLocale } from "../locale/LocaleProvider";

const tableClasses = cva("idsTable-root", {
  variants: {
    size: { sm: "idsTable-sm", md: "idsTable-md", lg: "idsTable-lg" },
    interactive: { true: "idsTable-interactive" },
    showColumnDividers: { true: "idsTable-columnDividers" },
    showSideBorders: { true: "idsTable-sideBorders" },
  },
});

const TableContainerContext = React.createContext(false);

/** 선택한 행은 TableRow에 data-selected="true"를 지정해 표시합니다. */
export interface TableProps
  extends React.TableHTMLAttributes<HTMLTableElement> {
  /**
   * 셀의 위아래 여백으로 행 높이를 정합니다. 글자 크기와 좌우 여백은 같습니다.
   * @defaultValue 'md'
   */
  size?: Size;
  /**
   * 행에 포인터 커서와 hover 배경을 표시합니다. 행 전체를 눌러 동작할 때 사용하며, 클릭 처리는
   * 앱에서 연결합니다.
   * @defaultValue false
   */
  interactive?: boolean;
  /**
   * 본문에서 서로 이웃한 열 사이에 세로 구분선을 표시합니다. 헤더와 푸터, 첫 열과 마지막 열의
   * 바깥에는 표시하지 않습니다.
   * @defaultValue false
   */
  showColumnDividers?: boolean;
  /**
   * 표의 왼쪽과 오른쪽 가장자리에 외곽선을 표시합니다. 가로로 스크롤해도 양 끝에 남으며
   * TableContainer로 감싼 표에도 Table에 지정합니다.
   * @defaultValue false
   */
  showSideBorders?: boolean;
  /**
   * 높이가 정해진 세로 flex 레이아웃에서 남은 높이를 채우고 표 안에서 스크롤합니다.
   * @defaultValue false
   */
  fillHeight?: boolean;
  /**
   * 머리글과 바닥글을 포함한 표 영역의 최대 높이입니다. 숫자는 px이며 넘치면 본문만
   * 스크롤합니다.
   * @defaultValue undefined
   */
  maxHeight?: number | string;
  /**
   * Table이 만드는 스크롤 영역의 접근 가능한 이름입니다. TableContainer로 감싼 가로 스크롤에는
   * TableContainer의 label을 사용합니다.
   * @defaultValue undefined
   */
  scrollLabel?: string;
}

export const Table = React.forwardRef<HTMLTableElement, TableProps>(
  function Table(
    {
      size = "md",
      interactive = false,
      showColumnDividers = false,
      showSideBorders = false,
      fillHeight = false,
      maxHeight,
      scrollLabel,
      className,
      ...props
    },
    ref
  ) {
    const hasContainer = React.useContext(TableContainerContext);
    const tableText = useLocale().messages.table;
    const viewportRef = React.useRef<HTMLDivElement>(null);
    const viewportId = React.useId();
    const scrollVertically = fillHeight || maxHeight !== undefined;
    // Inside a TableContainer without its own scroll area, the container tracks the edges.
    useTableScrollEdges(viewportRef, scrollVertically ? "vertical" : hasContainer ? "nested" : "inline");

    // The size is exposed as data-density, not data-size, so badges in cells keep their own size.
    const table = (
      <table
        {...props}
        ref={ref}
        data-density={size}
        data-interactive={interactive || undefined}
        className={tableClasses({
          size,
          interactive,
          showColumnDividers,
          showSideBorders,
          className,
        })}
      />
    );
    const contents = hasContainer ? (
      <TableContainerContext.Provider value={false}>
        {table}
      </TableContainerContext.Provider>
    ) : (
      table
    );

    if (hasContainer && !scrollVertically) return contents;

    const viewport = (
      <div
        ref={viewportRef}
        id={scrollVertically ? viewportId : undefined}
        className="idsTable-scroll"
        data-fill-height={fillHeight || undefined}
        data-scroll-vertically={scrollVertically || undefined}
        tabIndex={0}
        role={scrollLabel ? "region" : undefined}
        aria-label={scrollLabel || undefined}
      >
        {contents}
      </div>
    );
    if (!scrollVertically) return viewport;

    return (
      <div
        className="idsTable-viewport"
        data-fill-height={fillHeight || undefined}
        style={{ maxHeight }}
      >
        {viewport}
        <TableScrollbars
          enabled
          scrollRef={viewportRef}
          controls={viewportId}
          label={scrollLabel || tableText.label}
        />
      </div>
    );
  }
);

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(function TableHeader({ className, ...props }, ref) {
  return (
    <thead
      {...props}
      ref={ref}
      className={cva("idsTable-header")({ className })}
    />
  );
});

export const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(function TableBody({ className, ...props }, ref) {
  return (
    <tbody
      {...props}
      ref={ref}
      className={cva("idsTable-body")({ className })}
    />
  );
});

export const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(function TableFooter({ className, ...props }, ref) {
  return (
    <tfoot
      {...props}
      ref={ref}
      className={cva("idsTable-footer")({ className })}
    />
  );
});

export const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(function TableRow({ className, ...props }, ref) {
  return (
    <tr {...props} ref={ref} className={cva("idsTable-row")({ className })} />
  );
});

export const TableHeaderCell = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(function TableHeaderCell({ className, ...props }, ref) {
  return (
    <th
      {...props}
      ref={ref}
      className={cva("idsTable-cell idsTable-headerCell")({ className })}
    />
  );
});

export const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(function TableCell({ className, ...props }, ref) {
  return (
    <td {...props} ref={ref} className={cva("idsTable-cell")({ className })} />
  );
});

export interface TableContainerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** 표를 감싸는 스크롤 영역의 접근 가능한 이름입니다. */
  label: string;
}

export const TableContainer = React.forwardRef<
  HTMLDivElement,
  TableContainerProps
>(function TableContainer({ label, className, tabIndex = 0, ...props }, ref) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => scrollRef.current!, []);
  useTableScrollEdges(scrollRef);
  return (
    <TableContainerContext.Provider value={true}>
      <div
        {...props}
        ref={scrollRef}
        role="region"
        aria-label={label}
        tabIndex={tabIndex}
        className={cva("idsTable-scroll")({ className })}
      />
    </TableContainerContext.Provider>
  );
});
