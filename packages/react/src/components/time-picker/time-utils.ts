import { halfWidth } from "../../shared/input-text";

export type TimeUnit = "hour" | "minute" | "second";

/** Developer errors for invalid step props. Screen text comes from LocaleProvider. */
const stepErrors = {
  minute: "minuteStep은 60을 나누어떨어지게 하는 양의 정수여야 합니다.",
  second: "secondStep은 60을 나누어떨어지게 하는 양의 정수여야 합니다.",
};

export const pad = (value: number) => String(value).padStart(2, "0");

/** HH:mm, or HH:mm:ss when seconds are shown. */
export const formatTime = (
  hour: number,
  minute: number,
  second: number,
  showSeconds: boolean
) => `${pad(hour)}:${pad(minute)}${showSeconds ? `:${pad(second)}` : ""}`;

/** A time of day with its canonical key, or null when out of range. */
function timeOfDay(
  hour: number,
  minute: number,
  second: number,
  showSeconds: boolean
) {
  if (hour > 23 || minute > 59 || second > 59) return null;
  return {
    hour,
    minute,
    second,
    key: formatTime(hour, minute, second, showSeconds),
  };
}

// Literals, unlike new RegExp, leave the bundle of an app that does not use them.
const meridiemFirst = /^(오전|오후|[ap]\.?m\.?)\s*(.+)$/i;
const meridiemLast = /^(.+?)\s*(오전|오후|[ap]\.?m\.?)$/i;

/**
 * Reads H:mm, HHmm, Hmm or an hour alone, 15시 30분, and any of them with 오전, 오후,
 * AM or PM. Seconds need showSeconds, but written zero seconds are the same minute.
 */
export function parseTime(value: string, showSeconds = false) {
  const text = halfWidth(value).trim();
  const first = text.match(meridiemFirst);
  const last = first ? null : text.match(meridiemLast);
  const half = first?.[1] ?? last?.[2];
  const clock = first?.[2] ?? last?.[1] ?? text;
  const written =
    clock.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/) ||
    clock.match(
      /^(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분(?:\s*(\d{1,2})\s*초)?)?$/
    );
  const match =
    written ||
    clock.match(
      showSeconds ? /^(\d{1,2})(\d{2})(\d{2})?$/ : /^(\d{1,2})(\d{2})$/
    ) ||
    clock.match(/^(\d{1,2})$/);
  if (!match) return null;
  const second = Number(match[3] ?? 0);
  if (!showSeconds && second) return null;
  let hour = Number(match[1]);
  if (half) {
    // 12 AM is midnight and 12 PM is noon. 오후 15:30 repeats what the hour already says.
    const afternoon = /^(오후|p)/i.test(half);
    if (hour <= 12) hour = (hour % 12) + (afternoon ? 12 : 0);
    else if (!afternoon) return null;
  }
  return timeOfDay(hour, Number(match[2] ?? 0), second, showSeconds);
}

const validStep = (step: number) =>
  Number.isInteger(step) && step >= 1 && step <= 60 && 60 % step === 0;

/** Throws unless both steps divide an hour and a minute evenly. */
export function assertTimeSteps(minuteStep: number, secondStep: number) {
  if (!validStep(minuteStep)) throw new RangeError(stepErrors.minute);
  if (!validStep(secondStep)) throw new RangeError(stepErrors.second);
}

/** Minutes or seconds of one hour or minute at the given step. */
export const stepValues = (step: number) =>
  Array.from({ length: 60 / step }, (_, index) => index * step);

/** First and last seconds on the step between a minute's inclusive limits. */
export const secondBounds = (
  low: number,
  high: number,
  step: number,
  showSeconds: boolean
) => ({
  first: showSeconds ? Math.ceil(low / step) * step : 0,
  last: showSeconds ? Math.floor(high / step) * step : 0,
});

/** The preferred second rounded up to the step and kept within bounds. */
export const snapSecond = (
  preferred: number,
  bounds: { first: number; last: number },
  step: number
) =>
  Math.max(bounds.first, Math.min(bounds.last, Math.ceil(preferred / step) * step));
