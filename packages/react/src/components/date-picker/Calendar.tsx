import * as React from "react";
import { Icon } from "../icon/Icon";
import { dateKey, keyboardDate, makeDate, moveMonth } from "./date-utils";

/** Calendar labels. Months are 1-12. DatePickerMessages has this shape. */
export type CalendarText = {
  previousMonth: string;
  nextMonth: string;
  formatMonth: (year: number, month: number) => string;
  formatDay: (year: number, month: number, day: number) => string;
  /** Seven column labels from Sunday. */
  weekdays: readonly string[];
};

type DayKey = string | null | undefined;

type CalendarProps = {
  /** Prefix of the month heading id that names the grid. */
  id: string;
  text: CalendarText;
  /** Focusable day, which also decides the month shown. */
  cursor: Date;
  /** Receives a month button or keyboard target before the picker limits it. */
  onCursorChange: (date: Date) => void;
  /** Selected day keys. Days strictly between both are in the range. */
  selected: readonly [DayKey, DayKey];
  /** Sorted keys of a prospective range and the day that ends it. */
  previewRange: readonly [string, string] | null;
  previewEnd: string | null;
  multiselectable: boolean;
  isDisabled: (key: string, date: Date) => boolean;
  /** A day under the pointer, or null when the pointer leaves the grid. */
  onPreview: (key: string | null) => void;
  /** Also preview days that receive visible keyboard focus. */
  previewOnFocus?: boolean;
  onSelect: (date: Date) => void;
};

const rotate = (degrees: number) => ({ transform: `rotate(${degrees}deg)` });

/** Month navigation, weekday labels and the day grid of the date pickers. */
export function Calendar({
  id,
  text,
  cursor,
  onCursorChange,
  selected: [first, last],
  previewRange,
  previewEnd,
  multiselectable,
  isDisabled,
  onPreview,
  previewOnFocus,
  onSelect,
}: CalendarProps) {
  const year = cursor.getFullYear(),
    month = cursor.getMonth(),
    offset = makeDate(year, month, 1).getDay(),
    days = makeDate(year, month + 1, 0).getDate();
  const cursorKey = dateKey(cursor),
    today = dateKey(new Date());
  const day = (number: number, column: number) => {
    if (number < 1 || number > days)
      return <div role="gridcell" aria-hidden="true" key={column} />;
    const date = makeDate(year, month, number),
      key = dateKey(date);
    const selected = key === first || key === last;
    const within = !!first && !!last && first < key && key < last;
    const previewWithin =
      !!previewRange && previewRange[0] < key && key < previewRange[1];
    return (
      <div role="gridcell" aria-selected={selected || within} key={column}>
        <button
          type="button"
          className="idsDatePicker-day"
          data-in-range={within || undefined}
          data-preview-range={previewWithin || undefined}
          data-preview-end={key === previewEnd || undefined}
          aria-label={text.formatDay(year, month + 1, number)}
          aria-current={key === today ? "date" : undefined}
          aria-pressed={selected}
          tabIndex={key === cursorKey ? 0 : -1}
          disabled={isDisabled(key, date)}
          onPointerEnter={() => onPreview(key)}
          onFocus={
            previewOnFocus
              ? (event) => {
                  if (event.currentTarget.matches(":focus-visible"))
                    onPreview(key);
                }
              : undefined
          }
          onClick={() => onSelect(date)}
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
  return (
    <>
      <div className="idsDatePicker-header">
        <button
          type="button"
          className="idsDatePicker-navigation"
          aria-label={text.previousMonth}
          onClick={() => onCursorChange(moveMonth(cursor, -1))}
        >
          <Icon name="keyboard-arrow-down" style={rotate(90)} />
        </button>
        <strong id={`${id}-month`} aria-live="polite">
          {text.formatMonth(year, month + 1)}
        </strong>
        <button
          type="button"
          className="idsDatePicker-navigation"
          aria-label={text.nextMonth}
          onClick={() => onCursorChange(moveMonth(cursor, 1))}
        >
          <Icon name="keyboard-arrow-down" style={rotate(-90)} />
        </button>
      </div>
      <div className="idsDatePicker-weekdays" aria-hidden="true">
        {text.weekdays.map((weekday, index) => (
          <span key={index}>{weekday}</span>
        ))}
      </div>
      <div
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
}
