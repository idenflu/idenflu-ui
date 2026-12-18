export type TimeUnit = "hour" | "minute" | "second";

/** Built-in text shared by TimePicker and the date and time pickers. */
export const timeText = {
  hour: "시",
  minute: "분",
  second: "초",
  cancel: "취소",
  confirm: "확인",
  minuteStepError: "minuteStep은 60을 나누어떨어지게 하는 양의 정수여야 합니다.",
  secondStepError: "secondStep은 60을 나누어떨어지게 하는 양의 정수여야 합니다.",
  minuteUnit: (step: number) => `분은 ${step}분 단위로 입력해주세요.`,
  secondUnit: (step: number) => `초는 ${step}초 단위로 입력해주세요.`,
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
export function timeOfDay(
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

/** Reads H:mm, HH:mm or HHmm, and with seconds also the :ss or ss suffix. */
export function parseTime(value: string, showSeconds = false) {
  const text = value.trim();
  const match =
    text.match(
      showSeconds ? /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/ : /^(\d{1,2}):(\d{2})$/
    ) ||
    text.match(showSeconds ? /^(\d{2})(\d{2})(\d{2})?$/ : /^(\d{2})(\d{2})$/);
  return match
    ? timeOfDay(
        Number(match[1]),
        Number(match[2]),
        Number(match[3] ?? 0),
        showSeconds
      )
    : null;
}

const validStep = (step: number) =>
  Number.isInteger(step) && step >= 1 && step <= 60 && 60 % step === 0;

/** Throws unless both steps divide an hour and a minute evenly. */
export function assertTimeSteps(minuteStep: number, secondStep: number) {
  if (!validStep(minuteStep)) throw new RangeError(timeText.minuteStepError);
  if (!validStep(secondStep)) throw new RangeError(timeText.secondStepError);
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
