import { shares, type ChartValue } from "./chart-math";

/** id stays the same in every chart and table, so a chosen week survives a change of view. */
export type ChartWeek = { id: string; label: string; tick: string };
/** slot fixes the color, marker and line pattern of a series. It never follows the display order. */
export type ChartSeries = { key: string; label: string; slot: 1 | 2 | 3 | 4; values: readonly ChartValue[] };

// The same months and totals as the dashboard pattern, split by channel.
const months = [
  { value: "2026-11", label: "2026년 11월", short: "11월" },
  { value: "2026-10", label: "2026년 10월", short: "10월" },
  { value: "2026-09", label: "2026년 9월", short: "9월" },
  { value: "2026-08", label: "2026년 8월", short: "8월" },
  { value: "2026-07", label: "2026년 7월", short: "7월" },
];
/** July is listed only as the month before August. */
export const monthOptions = months.slice(0, -1).map(({ value, label }) => ({ value, label }));

export const channels = [
  { key: "web", label: "홈페이지", slot: 1 },
  { key: "phone", label: "전화", slot: 2 },
  { key: "mail", label: "이메일", slot: 3 },
  { key: "visit", label: "방문", slot: 4 },
] as const;

type Weekly = readonly [number, number, number, number];
type MonthRecord = { channels: Record<(typeof channels)[number]["key"], Weekly>; completed: Weekly; overdue: Weekly };
const none: Weekly = [0, 0, 0, 0];
// September was counted without a single request. August and July have no record.
const records: Record<string, MonthRecord | undefined> = {
  "2026-11": {
    channels: { web: [18, 23, 22, 28], phone: [12, 14, 12, 14], mail: [8, 10, 9, 10], visit: [4, 4, 4, 6] },
    completed: [38, 44, 46, 52], overdue: [3, 5, 2, 4],
  },
  "2026-10": {
    channels: { web: [15, 19, 17, 23], phone: [11, 13, 12, 13], mail: [7, 8, 7, 9], visit: [3, 4, 4, 4] },
    completed: [30, 37, 36, 41], overdue: [6, 7, 4, 5],
  },
  "2026-09": { channels: { web: none, phone: none, mail: none, visit: none }, completed: none, overdue: none },
};

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);
const weekIndexes = [0, 1, 2, 3];
const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : null);

function monthRows(value: string) {
  const record = records[value];
  const received = weekIndexes.map((week) => (record ? sum(channels.map(({ key }) => record.channels[key][week])) : null));
  return weekIndexes.map((week) => ({
    received: received[week],
    completed: record ? record.completed[week] : null,
    overdue: record ? record.overdue[week] : null,
    rate: record ? percent(record.completed[week], received[week] ?? 0) : null,
  }));
}

function totalsOf(value: string) {
  const record = records[value];
  if (!record) return null;
  const received = sum(channels.map(({ key }) => sum(record.channels[key])));
  const completed = sum(record.completed);
  return { received, completed, overdue: sum(record.overdue), rate: percent(completed, received) };
}

/** Everything the dashboard shows for one month. null when the month was never counted. */
export function monthReport(value: string) {
  const position = months.findIndex((month) => month.value === value);
  const month = months[position], previous = months[position + 1];
  const record = records[value];
  const totals = totalsOf(value);
  if (!record || !totals || !previous) return null;
  const weeksOf = (item: typeof month): ChartWeek[] =>
    weekIndexes.map((week) => ({ id: `${item.value}-${week + 1}`, label: `${item.short} ${week + 1}주`, tick: `${week + 1}주` }));
  const recent = [...monthRows(previous.value), ...monthRows(value)];
  const totalsByChannel = channels.map(({ key }) => sum(record.channels[key]));
  const share = shares(totalsByChannel);
  return {
    month,
    previous,
    totals,
    previousTotals: totalsOf(previous.value),
    /** The four weeks of the month, and the eight weeks ending with it. */
    weeks: weeksOf(month),
    recentWeeks: [...weeksOf(previous), ...weeksOf(month)],
    rows: monthRows(value),
    trends: {
      received: recent.map((row) => row.received),
      completed: recent.map((row) => row.completed),
      rate: recent.map((row) => row.rate),
      overdue: recent.map((row) => row.overdue),
    },
    channels: channels.map((channel, index) => {
      const before = records[previous.value]?.channels[channel.key];
      return {
        ...channel,
        total: totalsByChannel[index],
        previousTotal: before ? sum(before) : null,
        share: share[index],
        values: [...(before ?? weekIndexes.map(() => null)), ...record.channels[channel.key]] as ChartValue[],
      };
    }),
  };
}
export type MonthReport = NonNullable<ReturnType<typeof monthReport>>;

export const count = (value: number) => `${value.toLocaleString("ko-KR")}건`;
export const countOrNone = (value: ChartValue) => (value === null ? "없음" : count(value));

/** The direction is written out. better is set only for figures with a preferred direction. */
export function compare(current: ChartValue, previous: ChartValue, unit: "건" | "%p", better?: "higher" | "lower") {
  if (current === null || previous === null) return { text: "비교할 값 없음" };
  const difference = Math.round((current - previous) * 10) / 10;
  if (!difference) return { text: "변화 없음" };
  const amount = unit === "건" ? count(Math.abs(difference)) : `${Math.abs(difference)}%p`;
  return {
    text: `${amount} ${difference > 0 ? "증가" : "감소"}`,
    judged: better && ((better === "higher") === (difference > 0) ? "개선" : "악화"),
  };
}
