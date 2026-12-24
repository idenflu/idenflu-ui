import type { DateTimePickerMessages, TimePickerMessages } from "../locale/messages";
import { dateKey, parseDate } from "../date-picker/date-utils";
import { halfWidth } from "../../shared/input-text";
import {
  formatTime,
  pad,
  parseTime,
  secondBounds,
  snapSecond,
  stepValues,
} from "../time-picker/time-utils";

/** Developer error for invalid min or max props. Screen text comes from LocaleProvider. */
export const invalidLimitsError =
  "유효한 날짜·시간 범위를 YYYY-MM-DDTHH:mm[:ss] 형식으로 지정해주세요.";

/** Validation text: DateTimePicker messages plus the time step messages. */
export type DateTimeIssueText = DateTimePickerMessages &
  Pick<TimePickerMessages, "minuteUnit" | "secondUnit">;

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

const dateThenTime =
  /^(\d{8}|\d{4}\s*[-./]\s*\d{1,2}\s*[-./]\s*\d{1,2}(?:\s*\.)?|\d{4}\s*년\s*\d{1,2}\s*월\s*\d{1,2}\s*일)[T\s]+(.+)$/;

/**
 * Reads a date and a time that DatePicker and TimePicker accept, separated by T or a
 * space, or 12 and 14 digits in a row. An hour alone is not enough here, so an
 * unfinished 2026-12-24 1 is not taken for one o'clock.
 */
export function parseDateTime(text: string, showSeconds: boolean) {
  const value = halfWidth(text).trim();
  const match =
    value.match(/^(\d{8})(\d{4}(?:\d{2})?)$/) || value.match(dateThenTime);
  if (!match || /^\d{1,2}$/.test(match[2])) return null;
  const date = parseDate(match[1]);
  const time = parseTime(match[2], showSeconds);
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
  messages: DateTimeIssueText,
  mustSelect = false
) {
  const parsed = parseDateTime(text, rules.showSeconds);
  if (text.trim() && !parsed) return messages.invalid(rules.showSeconds);
  if (mustSelect && !parsed) return messages.required;
  if (parsed && offMinuteStep(parsed, rules))
    return messages.minuteUnit(rules.minuteStep);
  if (parsed && offSecondStep(parsed, rules))
    return messages.secondUnit(rules.secondStep);
  if (parsed && !withinLimits(parsed.key, rules)) return messages.outOfRange;
  return "";
}

/** First problem of a value or range, checking each rule on both ends. */
export function valueIssue(
  pair: readonly [string, string],
  rules: DateTimeRules & { range: boolean; required?: boolean },
  messages: DateTimeIssueText,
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
    return messages.invalid(rules.showSeconds);
  if ((rules.required || mustSelect) && (!parsed[0] || (range && !parsed[1])))
    return messages.required;
  if (range && Boolean(parsed[0]) !== Boolean(parsed[1]))
    return messages.incompleteRange;
  if (any((value) => offMinuteStep(value, rules)))
    return messages.minuteUnit(rules.minuteStep);
  if (any((value) => offSecondStep(value, rules)))
    return messages.secondUnit(rules.secondStep);
  if (any((value) => !withinLimits(value.key, rules)))
    return messages.outOfRange;
  if (
    range &&
    parsed[0] &&
    parsed[1] &&
    comparable(parsed[0].key) > comparable(parsed[1].key)
  )
    return messages.rangeOrder;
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
