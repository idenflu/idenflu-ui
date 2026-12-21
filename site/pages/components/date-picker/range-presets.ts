// The copyable code of range-presets-demo.tsx repeats this file from `export type` on;
// site/tests/date-range-presets.test.mjs checks that the two stay identical. Avoid
// backslashes, backticks and template literals here so the copy keeps the same text.
export type RangePreset = 'last7' | 'thisMonth' | 'lastMonth';
export type DateRange = readonly [string | null, string | null];

export const presets: { value: RangePreset; label: string }[] = [
  { value: 'last7', label: '최근 7일' },
  { value: 'thisMonth', label: '이번 달' },
  { value: 'lastMonth', label: '지난달' },
];

const pad = (value: number) => String(value).padStart(2, '0');
// Read the local date instead of toISOString so a time zone never moves the day.
const toKey = (date: Date) =>
  [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');

/** Inclusive range of a preset. Last 7 days include today; months run from the first to the last day. */
export function presetRange(preset: RangePreset, today: Date): [string, string] {
  const year = today.getFullYear(), month = today.getMonth(), day = today.getDate();
  if (preset === 'last7')
    return [toKey(new Date(year, month, day - 6, 12)), toKey(new Date(year, month, day, 12))];
  const offset = preset === 'lastMonth' ? -1 : 0;
  return [toKey(new Date(year, month + offset, 1, 12)), toKey(new Date(year, month + offset + 1, 0, 12))];
}

/** Whether both ends lie within the limits, so a preset is never shortened to fit. */
export const withinLimits = (range: DateRange, min: string, max: string) =>
  !!range[0] && !!range[1] && range[0] >= min && range[1] <= max;

/** The preset equal to the current value. Editing or clearing a date clears the pressed button. */
export const matchingPreset = (value: DateRange, today: Date) =>
  presets.find(({ value: preset }) => {
    const range = presetRange(preset, today);
    return range[0] === value[0] && range[1] === value[1];
  })?.value;
