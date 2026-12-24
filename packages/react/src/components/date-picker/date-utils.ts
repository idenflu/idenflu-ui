import { halfWidth } from "../../shared/input-text";

/** Local date at noon, so a daylight saving change never moves the day. */
export function makeDate(year: number, month: number, day: number) {
  const date = new Date(2000, 0, 1, 12);
  date.setFullYear(year, month, day);
  return date;
}

/** YYYY-MM-DD key of a local date. Keys sort in calendar order. */
export function dateKey(date: Date) {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Date of a 1-based month, or null when the day does not exist. */
function calendarDate(year: number, month: number, day: number) {
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31)
    return null;
  const date = makeDate(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

/**
 * Reads YYYY-MM-DD, YYYYMMDD and the Korean forms people copy: 2026. 12. 24. from a
 * browser and 2026년 12월 24일 from a document. The year always needs four digits, so
 * 12/24 or 261224 stays an error instead of a guess.
 */
export function parseDate(text: string) {
  const value = halfWidth(text).trim();
  const match =
    value.match(
      /^(\d{4})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})(?:\s*\.)?$/
    ) ||
    value.match(/^(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일$/) ||
    value.match(/^(\d{4})(\d{2})(\d{2})$/);
  return match
    ? calendarDate(Number(match[1]), Number(match[2]), Number(match[3]))
    : null;
}

/** `day` of a 0-based month, limited to its last day so 31 or Feb 29 never skips the month. */
export function dayInMonth(year: number, month: number, day: number) {
  return makeDate(
    year,
    month,
    Math.min(day, makeDate(year, month + 1, 0).getDate())
  );
}

/** Same day in another month, limited to that month's last day. */
export function moveMonth(date: Date, offset: number) {
  const first = makeDate(date.getFullYear(), date.getMonth() + offset, 1);
  if (first.getFullYear() < 1 || first.getFullYear() > 9999) return date;
  return dayInMonth(first.getFullYear(), first.getMonth(), date.getDate());
}

/** Day reached from `day` by a calendar grid key, or null for other keys. */
export function keyboardDate(key: string, shiftKey: boolean, day: Date) {
  const year = day.getFullYear(),
    month = day.getMonth(),
    date = day.getDate();
  const next =
    key === "ArrowLeft"
      ? makeDate(year, month, date - 1)
      : key === "ArrowRight"
      ? makeDate(year, month, date + 1)
      : key === "ArrowUp"
      ? makeDate(year, month, date - 7)
      : key === "ArrowDown"
      ? makeDate(year, month, date + 7)
      : key === "Home"
      ? makeDate(year, month, date - day.getDay())
      : key === "End"
      ? makeDate(year, month, date + 6 - day.getDay())
      : key === "PageUp"
      ? moveMonth(day, shiftKey ? -12 : -1)
      : key === "PageDown"
      ? moveMonth(day, shiftKey ? 12 : 1)
      : null;
  return next && next.getFullYear() >= 1 && next.getFullYear() <= 9999
    ? next
    : null;
}
