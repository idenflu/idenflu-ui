import { cva } from "class-variance-authority";
import * as React from "react";
import { Button } from "../button/Button";
import { useLocale } from "../locale/LocaleProvider";
import { KeyboardArrowDownIcon, MoreHorizontalIcon } from "../../icons";
import { Popover } from "../popover/Popover";
import { TextField } from "../text-field/TextField";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import type { Size } from "../../shared/types";

export interface PaginationProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "onChange"> {
  /** 현재 페이지 번호이며 1부터 시작합니다. onPageChange에서 앱이 갱신합니다. */
  page: number;
  /**
   * 전체 페이지 수입니다. 1보다 작으면 한 페이지로 표시합니다. 번호가 한 줄에 들어가지 않으면
   * ‘현재 / 전체’ 버튼으로 줄이고, 버튼을 누르면 페이지 번호를 입력해 이동합니다.
   */
  pageCount: number;
  /**
   * 버튼이나 바로 이동 입력으로 고른 페이지 번호를 전달합니다. 입력한 번호가 1부터 pageCount
   * 사이가 아니면 호출하지 않습니다.
   */
  onPageChange: (page: number) => void;
  /**
   * 이전 버튼의 접근 가능한 이름입니다.
   * @defaultValue LocaleProvider의 pagination.previous 문구
   */
  previousLabel?: string;
  /**
   * 다음 버튼의 접근 가능한 이름입니다.
   * @defaultValue LocaleProvider의 pagination.next 문구
   */
  nextLabel?: string;
  /**
   * 페이지 번호를 받아 번호 버튼의 접근 가능한 이름을 만듭니다.
   * @defaultValue LocaleProvider의 pagination.page 문구
   */
  pageLabel?: (page: number) => string;
  /**
   * 페이지 버튼의 높이를 sm·md·lg로 정합니다.
   * @defaultValue 'md'
   */
  size?: Size;
}

type Gap = { side: "start" | "end"; from: number; to: number };

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

/**
 * Up to seven pages are all shown. Beyond that the row keeps seven items: the
 * first and last pages, the current page with its neighbours and a gap for each
 * hidden run. Near either end the numbers run on instead of a gap hiding a
 * single page, so paging never changes the number of items.
 */
function pageItems(current: number, count: number): Array<number | Gap> {
  if (count <= 7) return range(1, count);
  if (current <= 4)
    return [...range(1, 5), { side: "end", from: 6, to: count - 1 }, count];
  if (current >= count - 3)
    return [1, { side: "start", from: 2, to: count - 5 }, ...range(count - 4, count)];
  return [
    1,
    { side: "start", from: 2, to: current - 2 },
    current - 1,
    current,
    current + 1,
    { side: "end", from: current + 2, to: count - 1 },
    count,
  ];
}

const rootClasses = cva("idsPagination-root", {
  variants: { compact: { true: "idsPagination-compact", false: null } },
});

/** Widths in layout pixels, so a scaled ancestor does not change the comparison. */
const px = (value: string) => parseFloat(value) || 0;

interface FocusRequest {
  /** Element expected to hold focus while the parent applies the change. */
  origin: HTMLElement;
  /** Page shown when the request was made. Null settles on the next commit. */
  page: number | null;
  /** Moves to the current page even when the origin can keep focus. */
  always: boolean;
  release: () => void;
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
  const items = pageItems(current, count);
  const [jump, setJump] = React.useState<Gap["side"] | "all" | null>(null);
  const [draft, setDraft] = React.useState("");
  const [invalid, setInvalid] = React.useState(false);
  // A shorter page count can take away the gap whose field is open.
  // Changing between the full and compact rows keeps an open field and its draft.
  const [compactRow, setCompactRow] = React.useState(false);
  // With one or two pages the numbers take no more room than the compact control.
  const compact = compactRow && count > 2;
  if (jump) {
    const gaps = items.filter((item): item is Gap => typeof item !== "number");
    const side = compact
      ? "all"
      : (gaps.find((item) => item.side === jump) ??
          (jump === "all" ? gaps[gaps.length - 1] : undefined))?.side ?? null;
    if (side !== jump) setJump(side);
  }
  const root = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const previousButton = React.useRef<HTMLButtonElement>(null);
  const nextButton = React.useRef<HTMLButtonElement>(null);
  const spacer = React.useRef<HTMLSpanElement>(null);
  const measure = React.useRef<HTMLSpanElement>(null);
  const errorId = `${React.useId()}-jump-error`;
  const currentPage = React.useRef<HTMLButtonElement>(null);
  const jumpTrigger = React.useRef<HTMLButtonElement>(null);
  const jumpForm = React.useRef<HTMLDivElement>(null);
  const jumpInput = React.useRef<HTMLInputElement>(null);

  const request = React.useRef<FocusRequest | null>(null);
  const release = React.useCallback(() => {
    request.current?.release();
    request.current = null;
  }, []);
  React.useEffect(() => release, [release]);
  // Focus or a press anywhere else drops the request, so a parent that applies
  // the page later never takes focus back.
  const track = (origin: HTMLElement, shown: number | null, always = false) => {
    release();
    const doc = origin.ownerDocument;
    const leave = (event: Event) => {
      if (!origin.contains(event.target as Node | null)) release();
    };
    doc.addEventListener("focusin", leave, true);
    doc.addEventListener("pointerdown", leave, true);
    request.current = {
      origin,
      page: shown,
      always,
      release: () => {
        doc.removeEventListener("focusin", leave, true);
        doc.removeEventListener("pointerdown", leave, true);
      },
    };
  };
  // Reaching the first or last page disables the pressed previous or next
  // button, and a shorter page count can remove the open field. Either would drop
  // focus to the body, so the current page takes it. A jump always lands there.
  useClientLayoutEffect(() => {
    const pending = request.current;
    if (!pending) return;
    const { origin } = pending;
    const lost =
      !origin.isConnected || (origin as HTMLButtonElement).disabled === true;
    if (pending.page === current && !lost) return;
    release();
    const doc = origin.ownerDocument;
    const active = doc.activeElement;
    if (active && active !== doc.body && !origin.contains(active)) return;
    if (pending.always || lost) currentPage.current?.focus();
  });
  useClientLayoutEffect(() => {
    const form = jumpForm.current;
    if (!jump || !form) return;
    jumpInput.current?.focus();
    track(form, current);
  }, [jump]);

  // Width of the full row when it last returned from the compact one, and the width that
  // turned out too narrow. Without them a scrollbar that comes and goes with the row
  // height could switch the rows back and forth.
  const expandedAt = React.useRef<number | null>(null);
  const tooNarrow = React.useRef<{ width: number; full: number } | null>(null);
  const changeRow = (next: boolean) => {
    const active = root.current?.ownerDocument.activeElement as HTMLElement | null | undefined;
    // Previous and next stay mounted. A focused number or trigger is replaced, so the
    // current page takes its focus. An open field is moved by the effect above.
    if (
      active &&
      root.current?.contains(active) &&
      active !== previousButton.current &&
      active !== nextButton.current &&
      !jumpForm.current?.contains(active)
    )
      track(active, null);
    setCompactRow(next);
  };
  /** Shortens a wrapped row. Returning to the full row waits for a resize (`expand`). */
  const fit = (expand: boolean) => {
    const nav = root.current;
    const first = previousButton.current;
    const last = nextButton.current;
    if (!nav || !first || !last) return;
    if (!compact) {
      // A hidden row has no height to compare.
      if (
        count <= 2 ||
        !first.offsetHeight ||
        last.offsetTop < first.offsetTop + first.offsetHeight
      ) {
        // Clear a successful attempt immediately. Another resize can shrink the parent
        // before the next observer callback without invalidating the width that fit.
        expandedAt.current = null;
        return;
      }
      if (expandedAt.current != null)
        tooNarrow.current = { width: expandedAt.current, full: 0 };
      expandedAt.current = null;
      changeRow(true);
      return;
    }
    const row = spacer.current;
    const full = measure.current?.offsetWidth;
    const status = currentPage.current;
    if (!row || !full || !status) return;
    // Allow for rounding of the three button widths when the nav sizes to its contents.
    const style = nav.ownerDocument.defaultView!.getComputedStyle(nav);
    const used = first.offsetWidth + last.offsetWidth + status.offsetWidth + 3 * px(style.columnGap);
    row.style.width = `${Math.max(0, full + 3 - used)}px`;
    // A content-sized nav gets its final width only after the spacer takes its place.
    if (!expand) return;
    const available = nav.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
    const blocked = tooNarrow.current;
    if (blocked && !blocked.full) blocked.full = full;
    // New contents or a really narrower nav make the earlier attempt say nothing.
    if (
      blocked &&
      (Math.abs(blocked.full - full) > 1 || available < blocked.width - 1)
    )
      tooNarrow.current = null;
    if (available < full + 1) return;
    if (tooNarrow.current && available <= tooNarrow.current.width + 1) return;
    expandedAt.current = available;
    changeRow(false);
  };
  const latestFit = React.useRef(fit);
  latestFit.current = fit;
  // The server and the first client render use the full row, so hydration matches.
  useClientLayoutEffect(() => {
    latestFit.current(false);
  });
  useClientLayoutEffect(() => {
    const nav = root.current;
    const view = nav?.ownerDocument.defaultView;
    if (!nav || !view) return;
    let frame = 0;
    const update = () => {
      // Resizing inside the observer callback would report an undelivered notification.
      view.cancelAnimationFrame(frame);
      frame = view.requestAnimationFrame(() => latestFit.current(true));
    };
    const Observer = (view as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    const observer = Observer ? new Observer(update) : null;
    observer?.observe(nav);
    // Fonts and labels can change the width of the full row while it is not shown.
    if (measure.current) observer?.observe(measure.current);
    if (!observer) view.addEventListener("resize", update);
    return () => {
      view.cancelAnimationFrame(frame);
      observer?.disconnect();
      view.removeEventListener("resize", update);
    };
  }, [compact]);

  const go = (event: React.MouseEvent<HTMLButtonElement>, target: number) => {
    const button = event.currentTarget;
    // A press that leaves focus elsewhere, as pointer presses do in Safari, is not tracked.
    if (button.ownerDocument.activeElement === button) track(button, current);
    onPageChange(target);
  };
  const submit = () => {
    const value = draft.trim();
    const target = /^\d+$/.test(value) ? Number(value) : Number.NaN;
    if (!(target >= 1 && target <= count)) {
      setInvalid(true);
      jumpInput.current?.focus();
      return;
    }
    // Closing removes the field, so its trigger holds focus until the page is shown.
    const trigger = jumpTrigger.current;
    if (trigger) {
      trigger.focus();
      track(trigger, target === current ? null : current, true);
    }
    setJump(null);
    if (target !== current) onPageChange(target);
  };

  const jumpPopover = (
    side: Gap["side"] | "all",
    trigger: React.ReactElement<
      React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>
    >
  ) => {
    const open = jump === side;
    return (
      <Popover
        key={side}
        label={text.jump}
        placement="bottom"
        open={open}
        onOpenChange={(next) => {
          setJump((shown) => (next ? side : shown === side ? null : shown));
          if (next) {
            setDraft("");
            setInvalid(false);
          }
        }}
        trigger={trigger}
      >
        {open && (
          <div ref={jumpForm}>
            <div className="idsPagination-jumpRow">
              <TextField
                ref={jumpInput}
                label={text.pageNumber}
                size={size}
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="go"
                value={draft}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? errorId : undefined}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setInvalid(false);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  // Enter must not submit a form around the pagination.
                  event.preventDefault();
                  submit();
                }}
              />
              <Button size={size} onClick={submit}>
                {text.go}
              </Button>
            </div>
            {invalid && (
              <p id={errorId} className="idsField-helper idsField-error" role="alert">
                {text.invalidPage(count)}
              </p>
            )}
          </div>
        )}
      </Popover>
    );
  };
  const gap = ({ side, from, to }: Gap) =>
    jumpPopover(
      side,
      <button
        ref={jump === side ? jumpTrigger : undefined}
        className="idsPagination-button idsPagination-gap idsControl"
        data-size={size}
        type="button"
        aria-label={text.jumpRange(from, to)}
      >
        <MoreHorizontalIcon />
      </button>
    );
  // The compact control is both the current page and the trigger of the jump field.
  const setCompactTrigger = React.useCallback((element: HTMLButtonElement | null) => {
    currentPage.current = element;
    jumpTrigger.current = element;
  }, []);

  return (
    <nav
      {...props}
      ref={root}
      aria-label={ariaLabel}
      className={rootClasses({ compact, className })}
    >
      <button
        ref={previousButton}
        className="idsPagination-button idsControl"
        data-size={size}
        type="button"
        disabled={current === 1}
        onClick={(event) => go(event, current - 1)}
      >
        {previousLabel}
      </button>
      {compact ? jumpPopover(
        "all",
        <button
          ref={setCompactTrigger}
          className="idsPagination-button idsPagination-status idsControl"
          data-size={size}
          type="button"
          aria-current="page"
          aria-label={`${current} / ${count}, ${text.jump}`}
        >
          {current} / {count}
          <KeyboardArrowDownIcon />
        </button>
      ) : items.map((item) =>
        typeof item === "number" ? (
          <button
            key={item}
            ref={item === current ? currentPage : undefined}
            className="idsPagination-button idsControl"
            data-size={size}
            type="button"
            aria-current={item === current ? "page" : undefined}
            aria-label={pageLabel(item)}
            onClick={(event) => go(event, item)}
          >
            {item}
          </button>
        ) : (
          gap(item)
        )
      )}
      <button
        ref={nextButton}
        className="idsPagination-button idsControl"
        data-size={size}
        type="button"
        disabled={current === count}
        onClick={(event) => go(event, current + 1)}
      >
        {nextLabel}
      </button>
      {compact && (
        <span ref={spacer} className="idsPagination-spacer" aria-hidden="true">
          <span ref={measure} className="idsPagination-measure">
            {[previousLabel, ...items, nextLabel].map((item, index) => (
              <span
                key={index}
                className={
                  item === current
                    ? "idsPagination-button idsPagination-measureCurrent idsControl"
                    : "idsPagination-button idsControl"
                }
                data-size={size}
              >
                {typeof item === "object" ? <MoreHorizontalIcon /> : item}
              </span>
            ))}
          </span>
        </span>
      )}
    </nav>
  );
});
