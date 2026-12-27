import { dayText, isWritableDay, parseDay } from "./gantt-dates";
import type { GanttChartCalendar } from "./gantt-types";

export interface WorkCalendar {
  isWorking: (day: number) => boolean;
  /** Working days from the first day to the last, both included. */
  count: (start: number, end: number) => number;
  /** Working days before `day`. Only the distance between two of them means something. */
  index: (day: number) => number;
  /** Given holidays in order, with their names. */
  holidays: readonly { day: number; name?: string }[];
}

const weekdays = [1, 2, 3, 4, 5];
/** 0 is Sunday, as in Date. */
const dayOfWeek = (day: number) => (((day + 4) % 7) + 7) % 7;

export function workCalendar({ workingDays, holidays = [] }: GanttChartCalendar = {}): WorkCalendar {
  const given = [...new Set(workingDays ?? weekdays)].filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  // A week without working days could never finish anything.
  const working = new Set(given.length ? given : weekdays);
  const names = new Map<number, string | undefined>();
  for (const { date, name } of holidays) {
    const day = parseDay(date);
    if (day !== null && !names.has(day)) names.set(day, name);
  }
  const listed = [...names].map(([day, name]) => ({ day, name })).sort((a, b) => a.day - b.day);
  const free = listed.map(({ day }) => day).filter((day) => working.has(dayOfWeek(day)));
  // Days of one week, counted from the Thursday that day 0 is.
  const before = [0];
  for (let day = 0; day < 7; day += 1) before.push(before[day] + Number(working.has(dayOfWeek(day))));
  const holidaysBefore = (day: number) => {
    let low = 0, high = free.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (free[middle] < day) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  const index = (day: number) => {
    const weeks = Math.floor(day / 7);
    return weeks * before[7] + before[day - weeks * 7] - holidaysBefore(day);
  };
  return {
    isWorking: (day) => working.has(dayOfWeek(day)) && !names.has(day),
    index,
    count: (start, end) => Math.max(0, index(end + 1) - index(start)),
    holidays: listed,
  };
}

/**
 * 시작일부터 종료일까지의 영업일 수입니다. 두 날을 모두 포함하며, 종료일이 더 빠르면 0입니다. 날짜 형식이
 * 잘못되면 null을 반환합니다.
 */
export function countGanttChartWorkdays(start: string, end: string, calendar?: GanttChartCalendar): number | null {
  const from = parseDay(start), to = parseDay(end);
  return from === null || to === null ? null : workCalendar(calendar).count(from, to);
}

/**
 * 날짜에서 영업일을 더하거나 뺀 날짜입니다. 0이면 그날이나 가장 가까운 다음 영업일입니다. 3영업일이 걸리는
 * 작업의 종료일은 시작일에 2를 더해 구합니다. 날짜 형식이나 일수가 잘못되었거나 결과가 0000년부터 9999년까지를
 * 벗어나면 null을 반환합니다.
 */
export function addGanttChartWorkdays(date: string, days: number, calendar?: GanttChartCalendar): string | null {
  let day = parseDay(date);
  if (day === null || !Number.isInteger(days) || Math.abs(days) > 100_000) return null;
  const { isWorking } = workCalendar(calendar);
  const step = days < 0 ? -1 : 1;
  if (!days) while (!isWorking(day)) day += 1;
  for (let left = Math.abs(days); left > 0 && isWritableDay(day); ) {
    day += step;
    if (isWorking(day)) left -= 1;
  }
  return isWritableDay(day) ? dayText(day) : null;
}
