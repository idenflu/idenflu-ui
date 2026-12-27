/** Built-in text of GanttChart. Dates arrive already formatted for the locale. */
export interface GanttChartMessages {
  /** Header of the task names. */
  task: string;
  /** Header of the bars. */
  schedule: string;
  /** Accessible name of the day and week switch. */
  scale: string;
  day: string;
  week: string;
  /** Mark on the time axis and the button that scrolls to it. */
  today: string;
  period: (start: string, end: string) => string;
  /** A task without an end date. */
  startOnly: (start: string) => string;
  /** A task without a start date. */
  endOnly: (end: string) => string;
  progress: (percent: number) => string;
  /** Names of the tasks that come before this one. */
  predecessors: (names: string) => string;
  unscheduled: string;
  invalidDate: string;
  reversedDates: string;
  beforeRange: string;
  afterRange: string;
  empty: string;
}

export const koMessages: GanttChartMessages = {
  task: "작업",
  schedule: "일정",
  scale: "기간 배율",
  day: "일",
  week: "주",
  today: "오늘",
  period: (start, end) => `${start} ~ ${end}`,
  startOnly: (start) => `${start} 시작, 종료일 미정`,
  endOnly: (end) => `시작일 미정, ${end} 종료`,
  progress: (percent) => `진행률 ${percent}%`,
  predecessors: (names) => `선행 작업: ${names}`,
  unscheduled: "일정 미정",
  invalidDate: "날짜 형식을 확인하세요.",
  reversedDates: "종료일이 시작일보다 빠릅니다.",
  beforeRange: "표시 기간 이전 작업",
  afterRange: "표시 기간 이후 작업",
  empty: "등록된 작업이 없습니다.",
};

export const enMessages: GanttChartMessages = {
  task: "Task",
  schedule: "Schedule",
  scale: "Time scale",
  day: "Day",
  week: "Week",
  today: "Today",
  period: (start, end) => `${start} – ${end}`,
  startOnly: (start) => `Starts ${start}, no end date`,
  endOnly: (end) => `No start date, ends ${end}`,
  progress: (percent) => `${percent}% complete`,
  predecessors: (names) => `Depends on: ${names}`,
  unscheduled: "Not scheduled",
  invalidDate: "Check the date format.",
  reversedDates: "The end date is before the start date.",
  beforeRange: "Before the shown period",
  afterRange: "After the shown period",
  empty: "No tasks yet.",
};
