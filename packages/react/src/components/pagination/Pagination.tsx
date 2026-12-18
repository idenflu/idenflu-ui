import { cva } from "class-variance-authority";
import * as React from "react";
import { useLocale } from "../locale/LocaleProvider";
import type { Size } from "../../shared/types";

export interface PaginationProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "onChange"> {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  previousLabel?: string;
  nextLabel?: string;
  pageLabel?: (page: number) => string;
  /** Button height: sm, md or lg. Defaults to md. */
  size?: Size;
}

export const Pagination = React.forwardRef<
  HTMLElement,
  PaginationProps
>(function Pagination({
  page,
  pageCount,
  onPageChange,
  previousLabel,
  nextLabel,
  pageLabel,
  size = "md",
  className,
  "aria-label": ariaLabel,
  ...props
}, ref) {
  const text = useLocale().messages.pagination;
  previousLabel ??= text.previous;
  nextLabel ??= text.next;
  pageLabel ??= text.page;
  ariaLabel ??= text.navigation;
  const count = Math.max(
    1,
    Number.isFinite(pageCount) ? Math.floor(pageCount) : 1
  );
  const current = Math.min(
    count,
    Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1)
  );
  const visible = Array.from(
    new Set(
      [1, count, current - 1, current, current + 1].filter(
        (number) => number >= 1 && number <= count
      )
    )
  ).sort((a, b) => a - b);
  return (
    <nav
      {...props}
      ref={ref}
      aria-label={ariaLabel}
      className={cva("idsPagination-root")({ className })}
    >
      <button
        className="idsPagination-button idsControl"
        data-size={size}
        type="button"
        disabled={current === 1}
        onClick={() => onPageChange(current - 1)}
      >
        {previousLabel}
      </button>
      {visible.map((number, index) => (
        <React.Fragment key={number}>
          {index > 0 && number - visible[index - 1] > 1 && (
            <span aria-hidden="true">…</span>
          )}
          <button
            className="idsPagination-button idsControl"
            data-size={size}
            type="button"
            aria-current={number === current ? "page" : undefined}
            aria-label={pageLabel(number)}
            onClick={() => onPageChange(number)}
          >
            {number}
          </button>
        </React.Fragment>
      ))}
      <button
        className="idsPagination-button idsControl"
        data-size={size}
        type="button"
        disabled={current === count}
        onClick={() => onPageChange(current + 1)}
      >
        {nextLabel}
      </button>
    </nav>
  );
});
