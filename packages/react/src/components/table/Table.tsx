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
  },
});

const TableContainerContext = React.createContext(false);

/** interactive shows row hover for rows that respond to the pointer. Mark selected rows with data-selected="true". */
export interface TableProps
  extends React.TableHTMLAttributes<HTMLTableElement> {
  /** Cell padding: sm, md or lg. Defaults to md. */
  size?: Size;
  interactive?: boolean;
  /** Fills the remaining height of a bounded column flex layout. */
  fillHeight?: boolean;
  /** Caps the table viewport height, including the pinned header and footer. Numbers are pixels. */
  maxHeight?: number | string;
  /** Accessible name of the built-in scroll region. */
  scrollLabel?: string;
}

export const Table = React.forwardRef<HTMLTableElement, TableProps>(
  function Table(
    {
      size = "md",
      interactive = false,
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
        className={tableClasses({ size, interactive, className })}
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
