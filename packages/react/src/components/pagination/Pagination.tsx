import { cva } from "class-variance-authority";
import * as React from "react";
import { Button } from "../button/Button";
import { useLocale } from "../locale/LocaleProvider";
import { Icon } from "../icon/Icon";
import { Popover } from "../popover/Popover";
import { TextField } from "../text-field/TextField";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import type { Size } from "../../shared/types";

export interface PaginationProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "onChange"> {
  /** 현재 페이지 번호이며 1부터 시작합니다. onPageChange에서 앱이 갱신합니다. */
  page: number;
  /** 전체 페이지 수입니다. 1보다 작으면 한 페이지로 표시합니다. */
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
  const [jump, setJump] = React.useState<Gap["side"] | null>(null);
  const [draft, setDraft] = React.useState("");
  const [invalid, setInvalid] = React.useState(false);
  // A shorter page count can take away the gap whose field is open.
  if (jump && !items.some((item) => typeof item !== "number" && item.side === jump))
    setJump(null);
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

  const gap = ({ side, from, to }: Gap) => {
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
        trigger={
          <button
            ref={open ? jumpTrigger : undefined}
            className="idsPagination-button idsPagination-gap idsControl"
            data-size={size}
            type="button"
            aria-label={text.jumpRange(from, to)}
          >
            <Icon name="more-horizontal" />
          </button>
        }
      >
        {open && (
          <div ref={jumpForm} className="idsPagination-jump">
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
        onClick={(event) => go(event, current - 1)}
      >
        {previousLabel}
      </button>
      {items.map((item) =>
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
        className="idsPagination-button idsControl"
        data-size={size}
        type="button"
        disabled={current === count}
        onClick={(event) => go(event, current + 1)}
      >
        {nextLabel}
      </button>
    </nav>
  );
});
