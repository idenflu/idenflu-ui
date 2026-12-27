/** 날짜는 모두 YYYY-MM-DD 문자열입니다. 시간대가 날짜를 바꾸지 않도록 UTC로만 계산합니다. */
const dayTime = 86_400_000;
const read = (date: string) => new Date(`${date}T00:00:00Z`);
const write = (time: number) => new Date(time).toISOString().slice(0, 10);

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
export const weekdayOf = (date: string) => read(date).getUTCDay();
export const addDays = (date: string, days: number) => write(read(date).getTime() + days * dayTime);
export const daysBetween = (from: string, to: string) => Math.round((read(to).getTime() - read(from).getTime()) / dayTime);
/** 두 날짜를 모두 포함한 목록입니다. */
export const datesOf = (from: string, to: string) => Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, index) => addDays(from, index));
/** 월요일부터 시작하는 한 주입니다. */
export const weekOf = (date: string) => Array.from({ length: 7 }, (_, index) => addDays(date, index - ((weekdayOf(date) + 6) % 7)));
/** 그 달의 첫날과 마지막 날입니다. offset이 -1이면 지난달입니다. */
export function monthOf(date: string, offset = 0): [string, string] {
  const [year, month] = date.split("-").map(Number);
  return [write(Date.UTC(year, month - 1 + offset, 1)), write(Date.UTC(year, month + offset, 0))];
}

export const weekday = (date: string) => weekdays[weekdayOf(date)];
export const shortDate = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;
export const dayLabel = (date: string) => `${shortDate(date)} ${weekday(date)}요일`;
export const fullDate = (date: string) => `${date.slice(0, 4)}년 ${dayLabel(date)}`;
/** 앞에 적은 연도와 같으면 되풀이하지 않습니다. */
export const rangeLabel = (from: string, to: string) => from === to ? shortDate(from)
  : `${shortDate(from)}–${from.slice(0, 4) === to.slice(0, 4) ? "" : `${to.slice(0, 4)}년 `}${shortDate(to)}`;

/*
 * 시각은 근무일 0시부터 센 분입니다. 12월 16일 근무의 1860분은 다음 날 07:00이고, -10분은 전날 23:50입니다.
 * 자정을 넘긴 근무도 뺄셈으로 길이를 구하고, 어느 날의 근무인지 잃지 않습니다.
 */
export const day = 1440;
const pad = (value: number) => String(value).padStart(2, "0");
export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** TimePicker에 넣는 HH:MM입니다. */
export function clockOf(minutes: number) {
  const time = ((minutes % day) + day) % day;
  return `${pad(Math.floor(time / 60))}:${pad(time % 60)}`;
}
/** 근무일과 다른 날의 시각에는 날짜가 바뀐 것을 함께 적습니다. */
export const timeLabel = (minutes: number) => `${minutes < 0 ? "전날 " : minutes >= day ? "다음 날 " : ""}${clockOf(minutes)}`;
export const spanLabel = (start: number, end: number) => `${timeLabel(start)}–${timeLabel(end)}`;
export function durationLabel(minutes: number) {
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return [hours && `${hours}시간`, (rest || !hours) && `${rest}분`].filter(Boolean).join(" ");
}
/** 다른 날의 시각을 date 0시부터 센 분으로 바꿉니다. */
export const from = (date: string, other: string, minutes: number) => daysBetween(date, other) * day + minutes;
