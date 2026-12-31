import * as React from "react";
import { KeyboardArrowDownIcon } from "../../icons";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import {
  dateKey,
  dayInMonth,
  keyboardDate,
  makeDate,
  moveMonth,
} from "./date-utils";

/** Calendar labels. Months are 1-12. Resolved DatePickerMessages have this shape. */
export type CalendarText = {
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;
  previousYears: string;
  nextYears: string;
  formatMonth: (year: number, month: number) => string;
  formatDay: (year: number, month: number, day: number) => string;
  formatYear: (year: number) => string;
  formatMonthName: (month: number) => string;
  chooseYear: (label: string) => string;
  chooseMonth: (label: string) => string;
  /** Seven column labels from Sunday. */
  weekdays: readonly string[];
};

type DayKey = string | null | undefined;

type CalendarProps = {
  /** Prefix of the heading id that names the grid. */
  id: string;
  text: CalendarText;
  /** Focusable day, which also decides the month shown. */
  cursor: Date;
  /** Receives a month button, month list or keyboard target before the picker limits it. */
  onCursorChange: (date: Date) => void;
  /**
   * First and last selectable days as YYYY-MM-DD. Months and years without
   * one are disabled, and so are the arrows that only lead to them.
   */
  min?: string;
  max?: string;
  /** Selected day keys. Days strictly between both are in the range. */
  selected: readonly [DayKey, DayKey];
  /** Sorted keys of a prospective range and the day that ends it. */
  previewRange: readonly [string, string] | null;
  previewEnd: string | null;
  multiselectable: boolean;
  isDisabled: (key: string, date: Date) => boolean;
  /**
   * Days that cannot be chosen but keep the roving focus, such as holidays.
   * They are aria-disabled rather than disabled, so the keyboard can still move
   * through and leave a month in which no day is available. Not called for
   * days that isDisabled already disables.
   */
  isUnavailable?: (key: string) => boolean;
  /** Days that are free but lie behind an unavailable one, so a range cannot end there. */
  isBeyond?: (key: string) => boolean;
  /** A day under the pointer, or null when the pointer leaves the grid. */
  onPreview: (key: string | null) => void;
  /** Also preview days that receive visible keyboard focus. */
  previewOnFocus?: boolean;
  onSelect: (date: Date) => void;
};

/** The month or year list that replaces the day grid while browsing. */
type View = "month" | "year";
type Browse = {
  view: View;
  /** Month index (year * 12 + 0-based month) that holds the roving focus. */
  target: number;
  /** Header button that started browsing. Escape returns focus to it. */
  origin: View;
  /** Cursor when browsing started. A cursor set by the picker ends browsing. */
  from: string;
};

const rotate = (degrees: number) => ({ transform: `rotate(${degrees}deg)` });
// Month indexes of January 0001 and December 9999, the years dates support.
const firstMonth = 12,
  lastMonth = 9999 * 12 + 11;
const monthIndex = (key: string) =>
  Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;
// Cells a key moves by in a list of three columns and four rows.
const listKeys: Record<string, (column: number) => number> = {
  ArrowLeft: () => -1,
  ArrowRight: () => 1,
  ArrowUp: () => -3,
  ArrowDown: () => 3,
  Home: (column) => -column,
  End: (column) => 2 - column,
  PageUp: () => -12,
  PageDown: () => 12,
};

/** Header navigation and the day, month or year grid of the date pickers. */
export function Calendar({
  id,
  text,
  cursor,
  onCursorChange,
  min,
  max,
  selected: [first, last],
  previewRange,
  previewEnd,
  multiselectable,
  isDisabled,
  isUnavailable,
  isBeyond,
  onPreview,
  previewOnFocus,
  onSelect,
}: CalendarProps) {
  const year = cursor.getFullYear(),
    month = cursor.getMonth(),
    offset = makeDate(year, month, 1).getDay(),
    days = makeDate(year, month + 1, 0).getDate();
  const now = new Date();
  const cursorKey = dateKey(cursor),
    today = dateKey(now);
  const shown = year * 12 + month,
    thisMonth = now.getFullYear() * 12 + now.getMonth();
  const low = Math.max(firstMonth, min ? monthIndex(min) : firstMonth),
    high = Math.min(lastMonth, max ? monthIndex(max) : lastMonth);
  /** Whether months `from` to `to` contain a selectable day. */
  const selectable = (from: number, to: number) =>
    Math.max(from, low) <= Math.min(to, high);
  const clamp = (target: number) => Math.min(high, Math.max(low, target));

  const [state, setBrowse] = React.useState<Browse | null>(null);
  const browse = state?.from === cursorKey ? state : null;
  const target = browse?.target ?? shown;
  const listYear = Math.floor(target / 12),
    pageStart = Math.floor(listYear / 12) * 12;

  const focus = React.useRef<"grid" | View | null>(null);
  /** Direction an arrow just moved in, until the new cells are in the grid. */
  const slide = React.useRef<-1 | 1 | null>(null);
  const gridRef = React.useRef<HTMLDivElement>(null),
    yearRef = React.useRef<HTMLButtonElement>(null),
    monthRef = React.useRef<HTMLButtonElement>(null);
  useClientLayoutEffect(() => {
    const next = focus.current;
    focus.current = null;
    if (next === "grid")
      gridRef.current
        ?.querySelector<HTMLButtonElement>(
          'button[tabindex="0"]:not(:disabled)'
        )
        ?.focus();
    else if (next) (next === "year" ? yearRef : monthRef).current?.focus();
  });

  useClientLayoutEffect(() => {
    const direction = slide.current,
      grid = gridRef.current;
    slide.current = null;
    if (!grid) return;
    // Set outside React: the cells stay mounted and keep focus, and the reflow
    // between the two changes restarts a slide that is still running.
    grid.removeAttribute("data-slide");
    if (!direction) return;
    void grid.offsetWidth;
    grid.setAttribute("data-slide", direction < 0 ? "previous" : "next");
  }, [target, browse?.view]);
  /** Changes the view and moves focus after the next render. */
  const show = (next: Browse | null, focusTo: typeof focus.current) => {
    setBrowse(next);
    focus.current = focusTo;
  };
  const open = (view: View) =>
    show(
      {
        view,
        target: clamp(target),
        origin: browse?.origin ?? view,
        from: cursorKey,
      },
      "grid"
    );
  const cancel = (event: React.KeyboardEvent) => {
    if (!browse || event.key !== "Escape" || event.nativeEvent.isComposing)
      return;
    // The picker's Escape layer skips handled events, so the popup stays open.
    event.preventDefault();
    show(null, browse.origin);
  };

  // Arrows move by the months shown: one month, a year or a page of 12 years.
  // They are disabled when no day of the next span is selectable.
  const span = browse?.view === "year" ? 144 : browse ? 12 : 1;
  const start =
    browse?.view === "year" ? pageStart * 12 : browse ? listYear * 12 : shown;
  const canMove = (direction: -1 | 1) =>
    selectable(start + direction * span, start + direction * span + span - 1);
  const move = (direction: -1 | 1) => {
    slide.current = direction;
    if (!browse) onCursorChange(moveMonth(cursor, direction));
    else show({ ...browse, target: clamp(target + direction * span) }, "grid");
  };
  const arrows =
    browse?.view === "year"
      ? [text.previousYears, text.nextYears]
      : browse
      ? [text.previousYear, text.nextYear]
      : [text.previousMonth, text.nextMonth];
  const arrow = (direction: -1 | 1) => (
    <button
      type="button"
      className="idsDatePicker-navigation"
      aria-label={arrows[direction < 0 ? 0 : 1]}
      disabled={!canMove(direction)}
      onClick={() => move(direction)}
    >
      <KeyboardArrowDownIcon style={rotate(direction * -90)} />
    </button>
  );

  const heading = text.formatMonth(year, month + 1);
  // Follow formatMonth: "2026년 11월" puts the year first, "November 2026" the month.
  const yearFirst =
    heading.startsWith(text.formatYear(year)) ||
    heading.startsWith(String(year));
  const title = (view: View) => {
    const label =
      view === "year"
        ? text.formatYear(listYear)
        : text.formatMonthName(month + 1);
    return (
      <button
        key={view}
        ref={view === "year" ? yearRef : monthRef}
        type="button"
        className="idsDatePicker-titleButton"
        aria-label={(view === "year" ? text.chooseYear : text.chooseMonth)(
          label
        )}
        aria-expanded={browse?.view === view}
        onClick={() => (browse?.view === view ? show(null, null) : open(view))}
      >
        <span>{label}</span>
        <KeyboardArrowDownIcon />
      </button>
    );
  };

  const day = (number: number, column: number) => {
    if (number < 1 || number > days)
      return <div role="gridcell" aria-hidden="true" key={column} />;
    const date = makeDate(year, month, number),
      key = dateKey(date);
    const within = !!first && !!last && first < key && key < last;
    const previewWithin =
      !!previewRange && previewRange[0] < key && key < previewRange[1];
    const disabled = isDisabled(key, date);
    const closed = !disabled && !!isUnavailable?.(key);
    const unavailable = closed || (!disabled && !!isBeyond?.(key));
    // A rejected typed date can still be the cursor, but was never selected.
    const selected = !unavailable && (key === first || key === last);
    return (
      <div role="gridcell" aria-selected={selected || within} key={column}>
        <button
          type="button"
          className="idsDatePicker-day"
          data-ids-calendar-day="true"
          data-unavailable={closed || undefined}
          data-in-range={within || undefined}
          data-preview-range={previewWithin || undefined}
          data-preview-end={key === previewEnd || undefined}
          aria-label={text.formatDay(year, month + 1, number)}
          aria-current={key === today ? "date" : undefined}
          aria-pressed={selected}
          tabIndex={key === cursorKey ? 0 : -1}
          disabled={disabled}
          aria-disabled={unavailable || undefined}
          onPointerEnter={() => onPreview(key)}
          onFocus={
            previewOnFocus
              ? (event) => {
                  if (event.currentTarget.matches(":focus-visible"))
                    onPreview(key);
                }
              : undefined
          }
          onClick={() => {
            // Pointer, touch, Enter and Space all arrive here as a click.
            if (!unavailable) onSelect(date);
          }}
          onKeyDown={(event) => {
            const next = keyboardDate(event.key, event.shiftKey, date);
            if (!next) return;
            event.preventDefault();
            onCursorChange(next);
          }}
        >
          {number}
        </button>
      </div>
    );
  };

  let grid: React.ReactNode;
  if (!browse)
    grid = (
      <>
        <div className="idsDatePicker-weekdays" aria-hidden="true">
          {text.weekdays.map((weekday, index) => (
            <span key={index}>{weekday}</span>
          ))}
        </div>
        <div
          ref={gridRef}
          className="idsDatePicker-grid"
          role="grid"
          aria-labelledby={`${id}-month`}
          aria-multiselectable={multiselectable || undefined}
          onPointerLeave={() => onPreview(null)}
        >
          {Array.from({ length: Math.ceil((offset + days) / 7) }, (_, row) => (
            <div className="idsDatePicker-row" role="row" key={row}>
              {Array.from({ length: 7 }, (_, column) =>
                day(row * 7 + column - offset + 1, column)
              )}
            </div>
          ))}
        </div>
      </>
    );
  else {
    const years = browse.view === "year";
    // Year cells compare years and month cells month indexes.
    const unit = (index: number) => (years ? Math.floor(index / 12) : index);
    const cell = (position: number) => {
      const value = years ? pageStart + position : listYear * 12 + position;
      if (years && (value < 1 || value > 9999))
        return <div role="gridcell" aria-hidden="true" key={position} />;
      return (
        <div
          role="gridcell"
          aria-selected={value === unit(shown)}
          key={position}
        >
          <button
            type="button"
            className="idsDatePicker-cell"
            aria-label={
              years ? undefined : text.formatMonth(listYear, position + 1)
            }
            aria-current={value === unit(thisMonth) ? "date" : undefined}
            tabIndex={value === unit(target) ? 0 : -1}
            disabled={
              years
                ? !selectable(value * 12, value * 12 + 11)
                : !selectable(value, value)
            }
            onClick={() => {
              if (years) {
                const next = clamp(value * 12 + (target % 12));
                show({ ...browse, view: "month", target: next }, "grid");
              } else {
                // The picker limits the day; a later or shorter month keeps its place.
                show(null, "grid");
                onCursorChange(dayInMonth(listYear, position, cursor.getDate()));
              }
            }}
          >
            {years
              ? text.formatYear(value)
              : text.formatMonthName(position + 1)}
          </button>
        </div>
      );
    };
    grid = (
      <div
        ref={gridRef}
        className="idsDatePicker-grid"
        role="grid"
        data-view={browse.view}
        aria-labelledby={`${id}-month`}
        onKeyDown={(event) => {
          // Twelve cells per page keep the column of a year and a month index.
          const cells = listKeys[event.key]?.(unit(target) % 3);
          if (
            cells === undefined ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey
          ) {
            cancel(event);
            return;
          }
          event.preventDefault();
          const next = clamp(target + cells * (years ? 12 : 1));
          if (low <= high && next !== target)
            show({ ...browse, target: next }, "grid");
        }}
      >
        {Array.from({ length: 4 }, (_, row) => (
          <div className="idsDatePicker-cellRow" role="row" key={row}>
            {Array.from({ length: 3 }, (_, column) => cell(row * 3 + column))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="idsDatePicker-header" onKeyDown={cancel}>
        {/* Names the grid and announces the month, year or page the arrows reach. */}
        <strong
          id={`${id}-month`}
          className="idsDatePicker-heading"
          aria-live="polite"
        >
          {browse?.view === "year"
            ? `${text.formatYear(Math.max(1, pageStart))} – ${text.formatYear(
                Math.min(9999, pageStart + 11)
              )}`
            : browse
            ? text.formatYear(listYear)
            : heading}
        </strong>
        {arrow(-1)}
        <div className="idsDatePicker-title">
          {yearFirst
            ? [title("year"), title("month")]
            : [title("month"), title("year")]}
        </div>
        {arrow(1)}
      </div>
      {grid}
    </>
  );
}
