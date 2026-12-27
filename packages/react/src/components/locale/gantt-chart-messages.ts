/** Built-in text of GanttChart. Dates arrive already formatted for the locale. */
export interface GanttChartMessages {
  /** Header of the task names. */
  task: string;
  /** Header of the bars. */
  schedule: string;
  /** Accessible name of the scale switch. */
  scale: string;
  day: string;
  week: string;
  month: string;
  quarter: string;
  /** The scale that shows the whole period at once. */
  fit: string;
  /** Label of one quarter on the time axis, 1 to 4. */
  quarterLabel: (quarter: number) => string;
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
  /** Names of the tasks that wait for this one. */
  successors: (names: string) => string;
  unscheduled: string;
  invalidDate: string;
  reversedDates: string;
  beforeRange: string;
  afterRange: string;
  empty: string;
  statusNormal: string;
  statusDelayed: string;
  statusDone: string;
  statusOnHold: string;
  milestone: string;
  critical: string;
  assignee: (name: string) => string;
  workdays: (days: number) => string;
  holidays: (names: string) => string;
  /** A holiday without a name. */
  holiday: string;
  baseline: (period: string) => string;
  /** How far the end is from the baseline. Positive days are late. */
  baselineShift: (days: number) => string;
  childTasks: (count: number) => string;
  expand: (task: string) => string;
  collapse: (task: string) => string;
  expandAll: string;
  collapseAll: string;
  /** Accessible name of the handle that sets the width of the task names. */
  resizeNames: string;
  /** Button that moves to the next task with an issue. */
  issues: (count: number) => string;
  /** Issues of the tasks inside a collapsed parent. */
  childIssues: (count: number) => string;
  /** Task names of an issue that are too many to list. */
  andMore: (names: string, count: number) => string;
  dateConflict: (names: string, days: number) => string;
  predecessorIncomplete: (names: string) => string;
  assigneeOverlap: (names: string) => string;
  dependencyCycle: (names: string) => string;
  /** Accessible name of the button that opens the editor. */
  edit: (task: string) => string;
  editTitle: string;
  startDate: string;
  endDate: string;
  milestoneDate: string;
  progressField: string;
  save: string;
  cancel: string;
  /** Read out after a change that the app kept. */
  changed: (task: string, value: string) => string;
  /** Read out when a change was cancelled or refused. */
  kept: (task: string) => string;
}

export const koMessages: GanttChartMessages = {
  task: "작업",
  schedule: "일정",
  scale: "기간 배율",
  day: "일",
  week: "주",
  month: "월",
  quarter: "분기",
  fit: "전체",
  quarterLabel: (quarter) => `${quarter}분기`,
  today: "오늘",
  period: (start, end) => `${start} ~ ${end}`,
  startOnly: (start) => `${start} 시작, 종료일 미정`,
  endOnly: (end) => `시작일 미정, ${end} 종료`,
  progress: (percent) => `진행률 ${percent}%`,
  predecessors: (names) => `선행 작업: ${names}`,
  successors: (names) => `후속 작업: ${names}`,
  unscheduled: "일정 미정",
  invalidDate: "날짜 형식을 확인하세요.",
  reversedDates: "종료일이 시작일보다 빠릅니다.",
  beforeRange: "표시 기간 이전 작업",
  afterRange: "표시 기간 이후 작업",
  empty: "등록된 작업이 없습니다.",
  statusNormal: "정상",
  statusDelayed: "지연",
  statusDone: "완료",
  statusOnHold: "보류",
  milestone: "마일스톤",
  critical: "핵심 경로",
  assignee: (name) => `담당자: ${name}`,
  workdays: (days) => `영업일 ${days}일`,
  holidays: (names) => `휴일: ${names}`,
  holiday: "휴일",
  baseline: (period) => `기준 일정: ${period}`,
  baselineShift: (days) =>
    days > 0 ? `기준보다 ${days}일 늦게 종료` : days < 0 ? `기준보다 ${-days}일 일찍 종료` : "기준과 같은 날 종료",
  childTasks: (count) => `하위 작업 ${count}개`,
  expand: (task) => `${task} 펼치기`,
  collapse: (task) => `${task} 접기`,
  expandAll: "모두 펼치기",
  collapseAll: "모두 접기",
  resizeNames: "작업 이름 칸 너비",
  issues: (count) => `확인할 작업 ${count}건`,
  childIssues: (count) => `하위 작업 ${count}건 확인 필요`,
  andMore: (names, count) => `${names} 외 ${count}개`,
  dateConflict: (names, days) => `선행 작업이 끝나기 전에 시작(${days}일 빠름): ${names}`,
  predecessorIncomplete: (names) => `선행 작업 미완료: ${names}`,
  assigneeOverlap: (names) => `담당자 기간 겹침: ${names}`,
  dependencyCycle: (names) => `선후 관계 순환: ${names}`,
  edit: (task) => `${task} 일정 수정`,
  editTitle: "일정 수정",
  startDate: "시작일",
  endDate: "종료일",
  milestoneDate: "날짜",
  progressField: "진행률",
  save: "저장",
  cancel: "취소",
  changed: (task, value) => `${task} 변경: ${value}`,
  kept: (task) => `${task} 일정을 바꾸지 않았습니다.`,
};

const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;
const tasks = (count: number) => `${count} ${count === 1 ? "task" : "tasks"}`;

export const enMessages: GanttChartMessages = {
  task: "Task",
  schedule: "Schedule",
  scale: "Time scale",
  day: "Day",
  week: "Week",
  month: "Month",
  quarter: "Quarter",
  fit: "Fit",
  quarterLabel: (quarter) => `Q${quarter}`,
  today: "Today",
  period: (start, end) => `${start} – ${end}`,
  startOnly: (start) => `Starts ${start}, no end date`,
  endOnly: (end) => `No start date, ends ${end}`,
  progress: (percent) => `${percent}% complete`,
  predecessors: (names) => `Depends on: ${names}`,
  successors: (names) => `Followed by: ${names}`,
  unscheduled: "Not scheduled",
  invalidDate: "Check the date format.",
  reversedDates: "The end date is before the start date.",
  beforeRange: "Before the shown period",
  afterRange: "After the shown period",
  empty: "No tasks yet.",
  statusNormal: "On track",
  statusDelayed: "Delayed",
  statusDone: "Done",
  statusOnHold: "On hold",
  milestone: "Milestone",
  critical: "Critical path",
  assignee: (name) => `Assignee: ${name}`,
  workdays: (count) => `${count} working ${count === 1 ? "day" : "days"}`,
  holidays: (names) => `Holidays: ${names}`,
  holiday: "Holiday",
  baseline: (period) => `Baseline: ${period}`,
  baselineShift: (count) =>
    count > 0 ? `Ends ${days(count)} after the baseline`
      : count < 0 ? `Ends ${days(-count)} before the baseline` : "Ends on the baseline date",
  childTasks: (count) => `${count} ${count === 1 ? "subtask" : "subtasks"}`,
  expand: (task) => `Expand ${task}`,
  collapse: (task) => `Collapse ${task}`,
  expandAll: "Expand all",
  collapseAll: "Collapse all",
  resizeNames: "Width of the task names",
  issues: (count) => `${tasks(count)} to check`,
  childIssues: (count) => `${count} ${count === 1 ? "subtask" : "subtasks"} to check`,
  andMore: (names, count) => `${names} and ${count} more`,
  dateConflict: (names, count) => `Starts ${days(count)} before a predecessor is finished: ${names}`,
  predecessorIncomplete: (names) => `Predecessor not finished: ${names}`,
  assigneeOverlap: (names) => `Same assignee, overlapping dates: ${names}`,
  dependencyCycle: (names) => `Tasks wait for each other: ${names}`,
  edit: (task) => `Edit the schedule of ${task}`,
  editTitle: "Edit schedule",
  startDate: "Start date",
  endDate: "End date",
  milestoneDate: "Date",
  progressField: "Progress",
  save: "Save",
  cancel: "Cancel",
  changed: (task, value) => `${task} changed: ${value}`,
  kept: (task) => `The schedule of ${task} did not change.`,
};
