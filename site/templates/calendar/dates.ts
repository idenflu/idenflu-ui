/** 날짜는 모두 YYYY-MM-DD 문자열입니다. 시간대가 날짜를 바꾸지 않도록 UTC로만 계산합니다. */
const dayTime = 86_400_000;
const read = (date: string) => new Date(`${date}T00:00:00Z`);
const write = (time: number) => new Date(time).toISOString().slice(0, 10);

export const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
export const weekdayOf = (date: string) => read(date).getUTCDay();
export const addDays = (date: string, days: number) => write(read(date).getTime() + days * dayTime);
export const daysBetween = (from: string, to: string) => Math.round((read(to).getTime() - read(from).getTime()) / dayTime);
/** 1월 31일의 다음 달은 2월 마지막 날입니다. */
export function addMonths(date: string, months: number) {
  const [year, month, day] = date.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return write(Date.UTC(year, month - 1 + months, Math.min(day, last)));
}
/** 일요일부터 시작하는 한 주입니다. */
export const weekOf = (date: string) => Array.from({ length: 7 }, (_, index) => addDays(date, index - weekdayOf(date)));
/** 그 달의 날짜가 모두 들어가는 주 목록입니다. 앞뒤 달의 날짜도 함께 들어갑니다. */
export function monthWeeks(date: string) {
  const month = date.slice(0, 7), weeks: string[][] = [];
  for (let week = weekOf(`${month}-01`); week.some((day) => day.startsWith(month)); week = weekOf(addDays(week[0], 7))) weeks.push(week);
  return weeks;
}

export const dayNumber = (date: string) => Number(date.slice(8));
const yearLabel = (date: string) => `${Number(date.slice(0, 4))}년`;
const monthLabel = (date: string) => `${Number(date.slice(5, 7))}월`;
export const shortDate = (date: string) => `${monthLabel(date)} ${dayNumber(date)}일`;
export const dayLabel = (date: string) => `${shortDate(date)} ${weekdays[weekdayOf(date)]}요일`;

export type Mode = "month" | "week" | "day";
export const units: Record<Mode, string> = { month: "달", week: "주", day: "날" };
/** 보고 있는 기간의 첫날과 마지막 날입니다. */
export function rangeOf(mode: Mode, date: string): [string, string] {
  if (mode === "day") return [date, date];
  if (mode === "week") return [weekOf(date)[0], weekOf(date)[6]];
  const first = `${date.slice(0, 7)}-01`;
  return [first, addDays(addMonths(first, 1), -1)];
}
export function titleOf(mode: Mode, date: string) {
  if (mode === "month") return `${yearLabel(date)} ${monthLabel(date)}`;
  if (mode === "day") return `${yearLabel(date)} ${dayLabel(date)}`;
  const [first, last] = rangeOf(mode, date);
  // 앞에 적은 연도나 달과 같으면 되풀이하지 않습니다.
  const end = first.slice(0, 7) === last.slice(0, 7) ? `${dayNumber(last)}일` : first.slice(0, 4) === last.slice(0, 4) ? shortDate(last) : `${yearLabel(last)} ${shortDate(last)}`;
  return `${yearLabel(first)} ${shortDate(first)}–${end}`;
}
export const step = (mode: Mode, date: string, direction: 1 | -1) =>
  mode === "month" ? addMonths(date, direction) : addDays(date, direction * (mode === "week" ? 7 : 1));
