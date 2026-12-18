import type { CalendarText } from "../date-picker/Calendar";
import { calendarDate, dateKey } from "../date-picker/date-utils";
import {
  formatTime,
  pad,
  secondBounds,
  snapSecond,
  stepValues,
  timeOfDay,
  timeText,
} from "../time-picker/time-utils";

const calendar: CalendarText = {
  previousMonth: "이전 달",
  nextMonth: "다음 달",
  formatMonth: (year, month) => `${year}년 ${month}월`,
  formatDay: (year, month, day) => `${year}년 ${month}월 ${day}일`,
  weekdays: ["일", "월", "화", "수", "목", "금", "토"],
};

/** Built-in text of DateTimePicker and DateTimeRangePicker. */
export const dateTimeText = {
  calendar,
  startLabel: "시작 일시",
  endLabel: "종료 일시",
  open: "날짜 및 시간 선택 열기",
  openRange: "기간 및 시간 선택 열기",
  popup: "날짜 및 시간 선택",
  rangePopup: "기간 및 시간 선택",
  endpoints: "수정할 일시",
  emptyEndpoint: "날짜와 시간 선택",
  emptySummary: "날짜와 시간을 선택하세요.",
  emptyStart: "시작 일시 선택",
  emptyEnd: "종료 일시 선택",
  previous: "이전",
  next: "다음",
  invalid: (showSeconds: boolean) =>
    `올바른 날짜와 시간을 ${
      showSeconds ? "YYYY-MM-DD HH:mm:ss" : "YYYY-MM-DD HH:mm"
    } 형식으로 입력해주세요.`,
  required: "날짜와 시간을 입력해주세요.",
  incompleteRange: "시작 일시와 종료 일시를 모두 입력해주세요.",
  outOfRange: "허용된 날짜와 시간 범위를 확인해주세요.",
  rangeOrder: "종료 일시는 시작 일시보다 빠를 수 없습니다.",
  invalidLimits:
    "유효한 날짜·시간 범위를 YYYY-MM-DDTHH:mm[:ss] 형식으로 지정해주세요.",
};

/** YYYY-MM-DDTHH:mm, or with :ss when seconds are shown. */
export const makeTimeKey = (
  date: Date,
  hour: number,
  minute: number,
  second: number,
  showSeconds: boolean
) => `${dateKey(date)}T${formatTime(hour, minute, second, showSeconds)}`;

/** Adds zero seconds to a minute key so keys of both precisions compare. */
export const comparable = (key: string) =>
  key.length === 16 ? `${key}:00` : key;

/** Reads a separated or compact local date and time. */
export function parseDateTime(text: string, showSeconds: boolean) {
  const value = text.trim();
  const match =
    value.match(
      /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?$/
    ) || value.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?$/);
  if (!match || (!showSeconds && match[6] !== undefined)) return null;
  const date = calendarDate(
    Number(match[1]),
    Number(match[2]),
    Number(match[3])
  );
  const time = timeOfDay(
    Number(match[4]),
    Number(match[5]),
    Number(match[6] ?? 0),
    showSeconds
  );
  if (!date || !time) return null;
  const day = dateKey(date);
  return { ...time, date, day, key: `${day}T${time.key}` };
}

export type DateTimeRules = {
  showSeconds: boolean;
  minuteStep: number;
  secondStep: number;
  min?: string;
  max?: string;
};

type Parsed = NonNullable<ReturnType<typeof parseDateTime>>;

/** Whether a key lies within the inclusive limits. */
export const withinLimits = (key: string, { min, max }: DateTimeRules) =>
  !(
    (min && comparable(key) < comparable(min)) ||
    (max && comparable(key) > comparable(max))
  );

const offMinuteStep = (value: Parsed, rules: DateTimeRules) =>
  value.minute % rules.minuteStep !== 0;
const offSecondStep = (value: Parsed, rules: DateTimeRules) =>
  rules.showSeconds && value.second % rules.secondStep !== 0;

/** First problem of one range endpoint, or an empty string. */
export function endpointIssue(
  text: string,
  rules: DateTimeRules,
  mustSelect = false
) {
  const parsed = parseDateTime(text, rules.showSeconds);
  if (text.trim() && !parsed) return dateTimeText.invalid(rules.showSeconds);
  if (mustSelect && !parsed) return dateTimeText.required;
  if (parsed && offMinuteStep(parsed, rules))
    return timeText.minuteUnit(rules.minuteStep);
  if (parsed && offSecondStep(parsed, rules))
    return timeText.secondUnit(rules.secondStep);
  if (parsed && !withinLimits(parsed.key, rules)) return dateTimeText.outOfRange;
  return "";
}

/** First problem of a value or range, checking each rule on both ends. */
export function valueIssue(
  pair: readonly [string, string],
  rules: DateTimeRules & { range: boolean; required?: boolean },
  mustSelect = false
) {
  const { range } = rules;
  const parsed = [
    parseDateTime(pair[0], rules.showSeconds),
    range ? parseDateTime(pair[1], rules.showSeconds) : null,
  ];
  const any = (check: (value: Parsed) => boolean) =>
    parsed.some((value) => value && check(value));
  if ((pair[0].trim() && !parsed[0]) || (range && pair[1].trim() && !parsed[1]))
    return dateTimeText.invalid(rules.showSeconds);
  if ((rules.required || mustSelect) && (!parsed[0] || (range && !parsed[1])))
    return dateTimeText.required;
  if (range && Boolean(parsed[0]) !== Boolean(parsed[1]))
    return dateTimeText.incompleteRange;
  if (any((value) => offMinuteStep(value, rules)))
    return timeText.minuteUnit(rules.minuteStep);
  if (any((value) => offSecondStep(value, rules)))
    return timeText.secondUnit(rules.secondStep);
  if (any((value) => !withinLimits(value.key, rules)))
    return dateTimeText.outOfRange;
  if (
    range &&
    parsed[0] &&
    parsed[1] &&
    comparable(parsed[0].key) > comparable(parsed[1].key)
  )
    return dateTimeText.rangeOrder;
  return "";
}

/**
 * Key of a minute on `day` with the second nearest to `preferred`, or null
 * when the limits exclude the whole minute.
 */
export function minuteCandidate(
  day: Date,
  hour: number,
  minute: number,
  preferred: number,
  rules: DateTimeRules
) {
  const { min, max, secondStep, showSeconds } = rules;
  const prefix = `${dateKey(day)}T${pad(hour)}:${pad(minute)}`;
  const low =
    min && comparable(min).slice(0, 16) === prefix
      ? Number(comparable(min).slice(17, 19))
      : 0;
  const high =
    max && comparable(max).slice(0, 16) === prefix
      ? Number(comparable(max).slice(17, 19))
      : 59;
  const bounds = secondBounds(low, high, secondStep, showSeconds);
  const second = snapSecond(preferred, bounds, secondStep);
  const key = makeTimeKey(day, hour, minute, second, showSeconds);
  return bounds.first <= bounds.last && withinLimits(key, rules) ? key : null;
}

/** Selectable keys of a day. Each minute adds at most one, not 60 seconds. */
export function dayCandidates(day: Date, preferred: number, rules: DateTimeRules) {
  const date = dateKey(day);
  // Limits are canonical keys, so their first ten characters are the day.
  if (
    (rules.min && date < rules.min.slice(0, 10)) ||
    (rules.max && date > rules.max.slice(0, 10))
  )
    return [];
  const minutes = stepValues(rules.minuteStep);
  return Array.from({ length: 24 }, (_, hour) =>
    minutes.map((minute) => minuteCandidate(day, hour, minute, preferred, rules))
  )
    .flat()
    .filter((key): key is string => key !== null);
}
