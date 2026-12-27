/** Days are counted from 1970-01-01, so time zones and daylight saving never move a bar. */
const DAY = 86_400_000;

/** Day number of a real `YYYY-MM-DD` date, or null. */
export function parseDay(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  // Thousands of tasks bring several dates each, so they are counted without a Date.
  const year = +value.slice(0, 4), month = +value.slice(5, 7), date = +value.slice(8);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  if (month < 1 || month > 12 || date < 1 || date > (month === 2 ? 28 + Number(leap) : 30 + ((month + (month >> 3)) % 2))) return null;
  // Years that begin in March have their leap day at the end.
  const from = month < 3 ? year - 1 : year, months = (month + 9) % 12;
  return from * 365 + Math.floor(from / 4) - Math.floor(from / 100) + Math.floor(from / 400) +
    Math.floor((months * 153 + 2) / 5) + date - 1 - 719468;
}
export const dayDate = (day: number) => new Date(day * DAY);
/** Date.UTC reads the years 0 to 99 as 1900 to 1999, so the year is set on its own. */
const utcDay = (year: number, month: number, date: number) => new Date(0).setUTCFullYear(year, month, date) / DAY;
/** The days that four digits can write. */
// 0000-01-01 and 9999-12-31, written out because a call here would keep the module in every bundle.
const firstDay = -719528, lastDay = 2932896;
export const isWritableDay = (day: number) => day >= firstDay && day <= lastDay;
export const dayText = (day: number) =>
  dayDate(Math.min(lastDay, Math.max(firstDay, day))).toISOString().slice(0, 10);
export const localDay = (date: Date) => utcDay(date.getFullYear(), date.getMonth(), date.getDate());
/** 0 is Monday. 1970-01-01 was a Thursday. */
export const weekday = (day: number) => (((day + 3) % 7) + 7) % 7;

/** First day of the month, `months` later. */
export function monthStart(day: number, months = 0) {
  const date = dayDate(day);
  return utcDay(date.getUTCFullYear(), date.getUTCMonth() + months, 1);
}
export function quarterStart(day: number, quarters = 0) {
  return monthStart(day, quarters * 3 - (dayDate(day).getUTCMonth() % 3));
}

/** Formatters of one locale. Days are UTC dates, so the server and the browser agree. */
export function dateFormats(locale: string) {
  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
    return (day: number) => formatter.format(dayDate(day));
  };
  return {
    full: format({ year: "numeric", month: "short", day: "numeric" }),
    short: format({ month: "short", day: "numeric" }),
    month: format({ year: "numeric", month: "long" }),
    dayOnly: format({ day: "numeric" }),
    monthOnly: format({ month: "short" }),
    year: format({ year: "numeric" }),
    weekday: format({ weekday: "short" }),
  };
}
export type DateFormats = ReturnType<typeof dateFormats>;
