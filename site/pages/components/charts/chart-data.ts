/** null means the week was never counted, which differs from 0. */
type Counted = number | null;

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

/** marker fixes the color, shape and line pattern of a channel wherever it appears. */
export const channels = [
  { key: "web", label: "홈페이지", marker: "circle" },
  { key: "phone", label: "전화", marker: "square" },
  { key: "mail", label: "이메일", marker: "diamond" },
  { key: "visit", label: "방문", marker: "triangle" },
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
  const { short } = months.find((month) => month.value === value)!;
  const day = `${parseInt(short, 10)}/`;
  return weekIndexes.map((week) => ({
    id: `${value}-${week + 1}`,
    weekOfMonth: String(week + 1),
    label: `${short} ${week + 1}주`,
    // The first week names its month, so eight short names are not read as one month.
    tick: week ? `${week + 1}주` : `${short} 1주`,
    // The first 28 days of a month are counted as four weeks, as in the dashboard pattern.
    range: `${day}${week * 7 + 1}–${day}${week * 7 + 7}`,
    received: received[week],
    completed: record ? record.completed[week] : null,
    // Received already contains the completed requests, so a stack adds only what is left.
    open: record ? (received[week] ?? 0) - record.completed[week] : null,
    overdue: record ? record.overdue[week] : null,
    rate: record ? percent(record.completed[week], received[week] ?? 0) : null,
    web: record ? record.channels.web[week] : null,
    phone: record ? record.channels.phone[week] : null,
    mail: record ? record.channels.mail[week] : null,
    visit: record ? record.channels.visit[week] : null,
  }));
}
/** One row per week with every figure. id is the same in every chart and table, so a chosen week survives a change of view. */
export type WeekRow = ReturnType<typeof monthRows>[number];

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
  const rows = monthRows(value), recent = [...monthRows(previous.value), ...rows];
  return {
    month,
    previous,
    totals,
    previousTotals: totalsOf(previous.value),
    /** The four weeks of the month, and the eight weeks ending with it. */
    rows,
    recent,
    channels: channels.map((channel) => {
      const total = sum(record.channels[channel.key]), before = records[previous.value]?.channels[channel.key];
      return {
        ...channel,
        total,
        previousTotal: before ? sum(before) : null,
        /** A total of zero has no share, which differs from 0%. */
        share: totals.received ? total / totals.received : null,
      };
    }),
  };
}
export type MonthReport = NonNullable<ReturnType<typeof monthReport>>;

export const count = (value: number) => `${value.toLocaleString("ko-KR")}건`;
export const countOrNone = (value: Counted) => (value === null ? "없음" : count(value));

/** The direction is written out. better is set only for figures with a preferred direction. */
export function compare(current: Counted, previous: Counted, unit: "건" | "%p", better?: "higher" | "lower") {
  if (current === null || previous === null) return { text: "비교할 값 없음" };
  const difference = Math.round((current - previous) * 10) / 10;
  if (!difference) return { text: "변화 없음" };
  const amount = unit === "건" ? count(Math.abs(difference)) : `${Math.abs(difference)}%p`;
  return {
    text: `${amount} ${difference > 0 ? "증가" : "감소"}`,
    judged: better && ((better === "higher") === (difference > 0) ? "개선" : "악화"),
  };
}
