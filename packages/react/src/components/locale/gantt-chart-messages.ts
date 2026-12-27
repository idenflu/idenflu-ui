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
  /** Read out when a change was cancelled or refused by a rule. */
  kept: (task: string) => string;
  /** Read out while the app has not stored a change. It may be saving, so this claims no result. */
  changeRequested?: (task: string) => string;
  /** Calendar days that a dragged date moved, after the old and the new date. An app may leave these out. */
  dayShift?: (days: number) => string;
  /** The old value of a date that the task did not have. */
  noDate?: string;
  /** Task management. These came after the first dictionaries, so an app may leave them out. */
  addTask?: string;
  /** Button and menu of the current task. */
  manageTask?: string;
  /** Accessible name of the same button once a row is current. */
  manageTaskOf?: (task: string) => string;
  editTask?: string;
  addSubtask?: string;
  /** Title of the dialog for a task below another one. */
  addSubtaskTo?: (task: string) => string;
  duplicateTask?: string;
  deleteTask?: string;
  deleteTaskTitle?: (task: string) => string;
  /** What else goes with the task: the tasks below it and the links of the others. */
  deleteTaskDescription?: (subtasks: number, links: number) => string;
  /** The task changed while its deletion was being confirmed. */
  deleteTaskChanged?: string;
  /** Reason that a task stays. */
  taskLocked?: string;
  subtaskLocked?: string;
  parentLocked?: string;
  successorLocked?: string;
  taskName?: string;
  taskNameRequired?: string;
  parentTask?: string;
  noParent?: string;
  /** Reason that a task cannot move below the chosen parent. */
  parentCycle?: string;
  /** The two tasks are linked with each other. */
  parentLinked?: string;
  statusField?: string;
  noStatus?: string;
  assigneeField?: string;
  descriptionField?: string;
  /** Shown instead of the dates of a task with subtasks. */
  computedDates?: string;
  /** Name of a copy. */
  copyOf?: (task: string) => string;
  /** Read out once the app kept the change. */
  taskAdded?: (task: string) => string;
  taskDuplicated?: (task: string) => string;
  taskDeleted?: (task: string) => string;
  taskUpdated?: (task: string) => string;
  /** Export. An app may leave these out too. */
  exportLabel?: string;
  /** Accessible name of the export button. */
  exportChart?: (chart: string) => string;
  /** Read out while a file is made and once it was handed to the browser. */
  exporting?: (format: string) => string;
  exported?: (format: string) => string;
  exportFailed?: (format: string) => string;
  /** The chart has too many tasks for a file of this format. */
  exportTooLarge?: (format: string) => string;
  /** Sheet name when the name of the chart has no usable character. */
  sheetName?: string;
  /** Headers of the Excel columns that no other text covers. */
  wbs?: string;
  taskType?: string;
  summaryTask?: string;
  workdaysHeader?: string;
  predecessorsHeader?: string;
  baselineStart?: string;
  baselineEnd?: string;
  issuesHeader?: string;
  /** Position of a PDF page. */
  pageOf?: (page: number, pages: number) => string;
  /** Links between tasks. An app may leave these out too. */
  linkTasks?: string;
  /** The task that waits. */
  linkTask?: string;
  linkPredecessor?: string;
  linkTypeField?: string;
  /** FS, SS, FF or SF written out. */
  linkType?: (type: "FS" | "SS" | "FF" | "SF") => string;
  /** Accessible name of the fields of one link, counted from 1. */
  linkNumber?: (number: number) => string;
  addPredecessor?: string;
  removePredecessor?: (number: number) => string;
  noPredecessors?: string;
  /** Tasks left out of a list that is long. */
  moreTasks?: (count: number) => string;
  /** Tells the kind of link apart where only the names are listed. */
  linkedName?: (name: string, type: string) => string;
  /** Two tasks while a link is pulled from one to the other. */
  linkPair?: (from: string, to: string) => string;
  /** Shown while no bar is under the pointer. */
  linkDrop?: string;
  /** Reasons that two tasks cannot be linked. */
  linkSelf?: string;
  linkRepeated?: string;
  linkFamily?: string;
  linkCircle?: string;
  linkLocked?: string;
  /** Read out once the app kept the links of a task. */
  linksChanged?: (task: string, names: string) => string;
  linksRemoved?: (task: string) => string;
  linksKept?: string;
  /** The same as changeRequested for links. */
  linksRequested?: string;
  /** Issue of a link that is not FS. */
  linkConflict?: (names: string, days: number) => string;
  predecessorNotStarted?: (names: string) => string;
  /** Columns beside the names. An app may leave these out too. */
  columnSettings?: string;
  /** Tells why no column shows while the chart is narrow. */
  columnsFolded?: string;
  durationHeader?: string;
  /** Calendar days from the start to the end, both included. */
  durationDays?: (days: number) => string;
  /** Header and choice of the column before the names. */
  taskId?: string;
  taskIdFormat?: string;
  /** Outline number, position in the whole tree and the id of the data. */
  taskIdWbs?: string;
  taskIdSequence?: string;
  taskIdData?: string;
  /** Tells why the ID stands inside the names while the chart is narrow. */
  taskIdBesideName?: string;
  /** Accessible name of an ID, which copies itself. */
  copyTaskId?: (id: string) => string;
  /** Shown and read out after copying. */
  taskIdCopied?: (id: string) => string;
  taskIdNotCopied?: string;
  /** Accessible name of the handle that changes the order and the parent of a task. */
  moveTask?: (task: string) => string;
  moveUp?: string;
  moveDown?: string;
  indentTask?: string;
  outdentTask?: string;
  undoMove?: string;
  /** Read out when the keyboard takes a task. Names the keys. */
  moveGrabbed?: (task: string) => string;
  /** New outline number and parent during a move. Without a parent the task goes to the top level. */
  moveTarget?: (number: string, parent: string | null) => string;
  taskMoved?: (task: string, number: string, parent: string | null) => string;
  moveKept?: (task: string) => string;
  moveUndone?: (task: string) => string;
}

export const koMessages: Required<GanttChartMessages> = {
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
  changeRequested: (task) => `${task} 일정 변경을 요청했습니다. 반영되면 알려 드립니다.`,
  dayShift: (days) => `${days > 0 ? "+" : ""}${days}일`,
  noDate: "미정",
  addTask: "작업 추가",
  manageTask: "작업 관리",
  manageTaskOf: (task) => `${task} 작업 관리`,
  editTask: "작업 수정",
  addSubtask: "하위 작업 추가",
  addSubtaskTo: (task) => `${task}의 하위 작업 추가`,
  duplicateTask: "작업 복제",
  deleteTask: "작업 삭제",
  deleteTaskTitle: (task) => `${task} 작업을 삭제할까요?`,
  deleteTaskDescription: (subtasks, links) =>
    [subtasks > 0 && `하위 작업 ${subtasks}개도 함께 삭제합니다.`, links > 0 && `다른 작업과 이어진 선후 관계 ${links}개도 지웁니다.`]
      .filter(Boolean).join(" ") || "이 작업만 목록에서 삭제합니다.",
  deleteTaskChanged: "확인하는 동안 작업이 바뀌었습니다. 삭제할 내용을 다시 확인하세요.",
  taskLocked: "읽기 전용 작업입니다.",
  subtaskLocked: "읽기 전용 하위 작업이 있습니다.",
  parentLocked: "상위 작업이 읽기 전용입니다.",
  successorLocked: "읽기 전용 작업의 선행 작업입니다.",
  taskName: "작업 이름",
  taskNameRequired: "작업 이름을 입력하세요.",
  parentTask: "상위 작업",
  noParent: "없음",
  parentLinked: "선후 관계로 이어진 작업은 상위 작업으로 지정할 수 없습니다. 연결을 먼저 지우세요.",
  parentCycle: "선후 관계가 순환하게 되어 이 작업을 상위 작업으로 지정할 수 없습니다.",
  statusField: "상태",
  noStatus: "지정 안 함",
  assigneeField: "담당자",
  descriptionField: "설명",
  computedDates: "기간과 진행률은 하위 작업에서 계산합니다.",
  copyOf: (task) => `${task} 복사본`,
  taskAdded: (task) => `${task} 작업을 추가했습니다.`,
  taskDuplicated: (task) => `${task} 작업을 복제해 추가했습니다.`,
  taskDeleted: (task) => `${task} 작업을 삭제했습니다.`,
  taskUpdated: (task) => `${task} 작업을 수정했습니다.`,
  exportLabel: "내보내기",
  exportChart: (chart) => `${chart} 내보내기`,
  exporting: (format) => `${format} 파일을 만드는 중입니다.`,
  exported: (format) => `${format} 파일을 내보냈습니다.`,
  exportFailed: (format) => `${format} 파일을 만들지 못했습니다. 다시 시도하세요.`,
  exportTooLarge: (format) => `작업이 너무 많아 ${format} 파일에 담을 수 없습니다. 상위 작업을 접거나 다른 형식으로 내보내세요.`,
  sheetName: "일정",
  wbs: "번호",
  taskType: "구분",
  summaryTask: "상위 작업",
  workdaysHeader: "영업일",
  predecessorsHeader: "선행 작업",
  baselineStart: "기준 시작일",
  baselineEnd: "기준 종료일",
  issuesHeader: "확인할 내용",
  pageOf: (page, pages) => `${page} / ${pages}쪽`,
  linkTasks: "작업 연결",
  linkTask: "연결할 작업",
  linkPredecessor: "선행 작업",
  linkTypeField: "연결 방식",
  linkType: (type) =>
    ({ FS: "종료 후 시작(FS)", SS: "시작 후 시작(SS)", FF: "종료 후 종료(FF)", SF: "시작 후 종료(SF)" })[type],
  linkNumber: (number) => `선행 작업 ${number}`,
  addPredecessor: "선행 작업 추가",
  removePredecessor: (number) => `선행 작업 ${number} 연결 삭제`,
  noPredecessors: "연결한 선행 작업이 없습니다.",
  moreTasks: (count) => `${count}개가 더 있습니다. 이름으로 검색하세요.`,
  linkedName: (name, type) => `${name}(${type})`,
  linkPair: (from, to) => `${from} → ${to}`,
  linkDrop: "연결할 막대의 시작이나 끝에 놓으세요.",
  linkSelf: "같은 작업은 연결할 수 없습니다.",
  linkRepeated: "이미 연결한 선행 작업입니다.",
  linkFamily: "상위 작업과 하위 작업은 연결할 수 없습니다.",
  linkCircle: "선후 관계가 순환하게 되어 연결할 수 없습니다.",
  linkLocked: "읽기 전용 작업의 선행 작업은 바꿀 수 없습니다.",
  linksChanged: (task, names) => `${task}의 선행 작업 변경: ${names}`,
  linksRemoved: (task) => `${task}의 선행 작업 연결을 모두 삭제했습니다.`,
  linksKept: "작업 연결을 바꾸지 않았습니다.",
  linksRequested: "작업 연결 변경을 요청했습니다. 반영되면 알려 드립니다.",
  linkConflict: (names, days) => `연결 기준보다 ${days}일 빠름: ${names}`,
  predecessorNotStarted: (names) => `선행 작업 미시작: ${names}`,
  columnSettings: "열 설정",
  columnsFolded: "차트가 좁아 열 대신 작업 이름 아래에 요약합니다.",
  durationHeader: "기간",
  durationDays: (days) => `${days}일`,
  taskId: "작업 ID",
  taskIdFormat: "작업 ID 형식",
  taskIdWbs: "계층 번호",
  taskIdSequence: "자동 순번",
  taskIdData: "실제 ID",
  taskIdBesideName: "차트가 좁아 작업 ID를 작업 이름 앞에 표시합니다.",
  copyTaskId: (id) => `작업 ID ${id} 복사`,
  taskIdCopied: (id) => `작업 ID를 복사했습니다: ${id}`,
  taskIdNotCopied: "작업 ID를 복사하지 못했습니다. 다시 시도하세요.",
  moveTask: (task) => `${task} 순서와 단계 변경`,
  moveUp: "위로 이동",
  moveDown: "아래로 이동",
  indentTask: "들여쓰기",
  outdentTask: "내어쓰기",
  undoMove: "이동 실행 취소",
  moveGrabbed: (task) =>
    `${task} 작업을 옮깁니다. 위아래 방향키로 위치를, 좌우 방향키로 단계를 바꾸세요. Enter로 놓고 Escape로 취소합니다.`,
  moveTarget: (number, parent) => `${number} · ${parent === null ? "최상위" : `상위 작업: ${parent}`}`,
  taskMoved: (task, number, parent) => `${task} 작업을 옮겼습니다. 번호 ${number}, ${parent === null ? "최상위" : `상위 작업: ${parent}`}`,
  moveKept: (task) => `${task} 작업의 위치를 바꾸지 않았습니다.`,
  moveUndone: (task) => `${task} 작업의 이동을 취소했습니다.`,
};

const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;
const tasks = (count: number) => `${count} ${count === 1 ? "task" : "tasks"}`;

export const enMessages: Required<GanttChartMessages> = {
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
  changeRequested: (task) => `Requested the change to ${task}. You will hear when it is applied.`,
  dayShift: (count) => `${count > 0 ? "+" : ""}${count} ${Math.abs(count) === 1 ? "day" : "days"}`,
  noDate: "none",
  addTask: "Add task",
  manageTask: "Manage task",
  manageTaskOf: (task) => `Manage ${task}`,
  editTask: "Edit task",
  addSubtask: "Add subtask",
  addSubtaskTo: (task) => `Add a subtask to ${task}`,
  duplicateTask: "Duplicate task",
  deleteTask: "Delete task",
  deleteTaskTitle: (task) => `Delete ${task}?`,
  deleteTaskDescription: (subtasks, links) =>
    [
      subtasks > 0 && `This also deletes ${subtasks} ${subtasks === 1 ? "subtask" : "subtasks"}.`,
      links > 0 && `${links} ${links === 1 ? "dependency" : "dependencies"} of other tasks will be removed.`,
    ].filter(Boolean).join(" ") || "Only this task is deleted.",
  deleteTaskChanged: "The task changed while you were confirming. Check again what will be deleted.",
  taskLocked: "This task is read-only.",
  subtaskLocked: "A subtask is read-only.",
  parentLocked: "The parent task is read-only.",
  successorLocked: "A read-only task depends on this one.",
  taskName: "Task name",
  taskNameRequired: "Enter a task name.",
  parentTask: "Parent task",
  noParent: "None",
  parentLinked: "A task cannot go below one it is linked with. Remove the link first.",
  parentCycle: "This parent would make the tasks wait for each other.",
  statusField: "Status",
  noStatus: "Not set",
  assigneeField: "Assignee",
  descriptionField: "Description",
  computedDates: "The dates and progress come from the subtasks.",
  copyOf: (task) => `${task} copy`,
  taskAdded: (task) => `${task} was added.`,
  taskDuplicated: (task) => `${task} was added as a copy.`,
  taskDeleted: (task) => `${task} was deleted.`,
  taskUpdated: (task) => `${task} was updated.`,
  exportLabel: "Export",
  exportChart: (chart) => `Export ${chart}`,
  exporting: (format) => `Preparing the ${format} file.`,
  exported: (format) => `The ${format} file was exported.`,
  exportFailed: (format) => `The ${format} file could not be created. Try again.`,
  exportTooLarge: (format) => `There are too many tasks for one ${format} file. Collapse parent tasks or export another format.`,
  sheetName: "Schedule",
  wbs: "No.",
  taskType: "Type",
  summaryTask: "Summary",
  workdaysHeader: "Working days",
  predecessorsHeader: "Predecessors",
  baselineStart: "Baseline start",
  baselineEnd: "Baseline end",
  issuesHeader: "To check",
  pageOf: (page, pages) => `Page ${page} of ${pages}`,
  linkTasks: "Link tasks",
  linkTask: "Task to link",
  linkPredecessor: "Predecessor",
  linkTypeField: "Link type",
  linkType: (type) =>
    ({ FS: "Finish to start (FS)", SS: "Start to start (SS)", FF: "Finish to finish (FF)", SF: "Start to finish (SF)" })[type],
  linkNumber: (number) => `Predecessor ${number}`,
  addPredecessor: "Add predecessor",
  removePredecessor: (number) => `Remove predecessor ${number}`,
  noPredecessors: "No predecessors linked.",
  moreTasks: (count) => `${count} more. Search by name.`,
  linkedName: (name, type) => `${name} (${type})`,
  linkPair: (from, to) => `${from} → ${to}`,
  linkDrop: "Drop on the start or end of the bar to link.",
  linkSelf: "A task cannot be linked to itself.",
  linkRepeated: "This predecessor is already linked.",
  linkFamily: "A parent and its subtask cannot be linked.",
  linkCircle: "This link would make the tasks wait for each other.",
  linkLocked: "The predecessors of a read-only task cannot change.",
  linksChanged: (task, names) => `Predecessors of ${task} changed: ${names}`,
  linksRemoved: (task) => `All predecessors of ${task} were removed.`,
  linksKept: "The links did not change.",
  linksRequested: "Requested the change to the links. You will hear when it is applied.",
  linkConflict: (names, count) => `${days(count)} earlier than the link allows: ${names}`,
  predecessorNotStarted: (names) => `Predecessor not started: ${names}`,
  columnSettings: "Columns",
  columnsFolded: "The chart is too narrow for columns, so each task lists these below its name.",
  durationHeader: "Duration",
  durationDays: days,
  taskId: "Task ID",
  taskIdFormat: "Task ID format",
  taskIdWbs: "Outline number",
  taskIdSequence: "Sequence number",
  taskIdData: "Actual ID",
  taskIdBesideName: "The chart is narrow, so the task ID is shown before the task name.",
  copyTaskId: (id) => `Copy task ID ${id}`,
  taskIdCopied: (id) => `Task ID copied: ${id}`,
  taskIdNotCopied: "The task ID could not be copied. Try again.",
  moveTask: (task) => `Move ${task}`,
  moveUp: "Move up",
  moveDown: "Move down",
  indentTask: "Indent",
  outdentTask: "Outdent",
  undoMove: "Undo move",
  moveGrabbed: (task) =>
    `Moving ${task}. Use the up and down arrow keys for the position, and left and right for the level. Press Enter to drop or Escape to cancel.`,
  moveTarget: (number, parent) => `${number} · ${parent === null ? "Top level" : `Parent: ${parent}`}`,
  taskMoved: (task, number, parent) => `${task} was moved. Number ${number}, ${parent === null ? "top level" : `parent: ${parent}`}`,
  moveKept: (task) => `${task} was not moved.`,
  moveUndone: (task) => `The move of ${task} was undone.`,
};
