import type { KanbanBoardMessages } from "./kanban-board-messages";
import type { GanttChartMessages } from "./gantt-chart-messages";
import type { TransferListMessages } from "./transfer-list-messages";
import type { RichTextEditorMessages } from "./rich-text-editor-messages";

export type {
  KanbanBoardMessages,
  GanttChartMessages,
  TransferListMessages,
  RichTextEditorMessages,
};

/** Text and date labels of DatePicker and DateRangePicker. Months are 1-12. */
export interface DatePickerMessages {
  openCalendar: string;
  previousMonth: string;
  nextMonth: string;
  calendar: string;
  rangeCalendar: string;
  startLabel: string;
  endLabel: string;
  selectStart: string;
  selectEnd: string;
  emptyRange: string;
  today: string;
  clear: string;
  invalidDate: string;
  required: string;
  rangeOrder: string;
  outOfRange: string;
  /** Calendar heading, such as "2026년 11월". */
  formatMonth: (year: number, month: number) => string;
  /** Accessible name of a date button, such as "2026년 11월 2일". */
  formatDay: (year: number, month: number, day: number) => string;
  /** Seven column labels from Sunday. */
  weekdays: readonly string[];
  /** Year button and year list text, such as "2026년". */
  formatYear?: (year: number) => string;
  /** Month button and month list text without the year, such as "11월" or "Nov". */
  formatMonthName?: (month: number) => string;
  /** Accessible name of the header year button from its text, such as "2026년, 연도 선택". */
  chooseYear?: (label: string) => string;
  /** Accessible name of the header month button from its text, such as "11월, 월 선택". */
  chooseMonth?: (label: string) => string;
  /** Header arrows while the month list is shown. */
  previousYear?: string;
  nextYear?: string;
  /** Header arrows while the year list of 12 years is shown. */
  previousYears?: string;
  nextYears?: string;
  /** Error for a typed date that DatePicker isDateDisabled rejects, such as a holiday. */
  unavailableDate?: string;
}

/** Shared by TimePicker and the time panel of DateTimePicker. */
export interface TimePickerMessages {
  hour: string;
  minute: string;
  second: string;
  cancel: string;
  confirm: string;
  minuteUnit: (step: number) => string;
  secondUnit: (step: number) => string;
  /** Popup name of a field with a text label. */
  select: (label: string) => string;
  /** Popup name used when the label is not text. */
  selectUnnamed: string;
  open: (popup: string) => string;
  invalid: (showSeconds: boolean) => string;
  required: string;
  outOfRange: string;
  noOptions: string;
}

/** DateTimePicker text. The calendar uses the datePicker month, day and weekday labels. */
export interface DateTimePickerMessages {
  startLabel: string;
  endLabel: string;
  open: string;
  openRange: string;
  popup: string;
  rangePopup: string;
  endpoints: string;
  emptyEndpoint: string;
  emptySummary: string;
  emptyStart: string;
  emptyEnd: string;
  previous: string;
  next: string;
  invalid: (showSeconds: boolean) => string;
  required: string;
  incompleteRange: string;
  outOfRange: string;
  rangeOrder: string;
}

export interface ToastMessages {
  /** Accessible name of the close button. */
  dismiss: string;
  /** Accessible name of the ToastProvider region. */
  region: string;
}

/** Shared field text: the required mark, clear buttons and the password toggle. */
export interface FieldMessages {
  /**
   * Readable text for required. Shown next to a required label unless
   * requiredMark replaces it, and always kept in CheckboxGroup's description.
   */
  required: string;
  /** Clear button of a search field without a text label. */
  clearSearch: string;
  /** Clear button of a text field without a text label. */
  clearInput: string;
  /** Clear button of a field with a text label. */
  clearLabel: (label: string) => string;
  /** Field name used when the label is not text. */
  password: string;
  showPassword: (label: string) => string;
  hidePassword: (label: string) => string;
}

export interface SelectMessages {
  placeholder: string;
  /** Required selection error. */
  required: string;
  /** Count after the first selected label, such as " 외 2개". */
  moreSelected: (count: number) => string;
  search: (label: string) => string;
  clearSearch: string;
  noResults: string;
  clearAll: string;
  clearAllLabel: (label: string) => string;
  clearSelection?: (label: string) => string;
  selectResults?: (count: number) => string;
  deselectResults?: (count: number) => string;
  /** List text while results for the search text load (searchStatus "loading"). */
  searching?: string;
  /** List text after the results failed to load (searchStatus "error"). */
  searchFailed?: string;
  /** Action that requests the results for the same search text again. */
  retry?: string;
  /** Server search list without results while the search text is empty. */
  searchPrompt?: string;
  /** List without any item to choose and without search text. */
  noOptions?: string;
  /** List item that uses the typed text as a value (allowCustomValue). */
  customValue?: (text: string) => string;
  /** Field message for selected values that are disabled, so the form does not submit them. */
  unavailableSelected?: (labels: readonly string[]) => string;
  selectedGroup: (label: string) => string;
  selectedCount: (label: string, count: number) => string;
  /** Hidden tag counter, such as "+3개". */
  moreTags: (count: number) => string;
  moreTagsLabel: (label: string, count: number) => string;
  removeOption: (label: string) => string;
}

export interface NumberFieldMessages {
  thousandsSeparator: string;
  notNumber: string;
  maxDecimals: (decimals: number) => string;
  integer: string;
  min: (value: string) => string;
  max: (value: string) => string;
  required: string;
  /** Field name used when the label is not text. */
  value: string;
  increase: (label: string) => string;
  decrease: (label: string) => string;
}

export interface FileUploadMessages {
  label: string;
  trigger: string;
  addFiles?: string;
  unsupportedType: string;
  tooLarge: string;
  keepExisting: (message: string, count: number) => string;
  dropHint: string;
  selectedFiles: string;
  remove: (name: string) => string;
  /** Error when a pick or drop would hold more files than maxFiles. */
  tooManyFiles?: (max: number) => string;
  /** Error when the files would add up to more than maxTotalSizeBytes. `max` includes the size unit. */
  totalTooLarge?: (max: string) => string;
  /** maxFiles usage, such as "2/3개". */
  countUsage?: (count: number, max: number) => string;
  /** maxTotalSizeBytes usage from two formatted sizes, such as "650 B/1,000 B". */
  sizeUsage?: (size: string, max: string) => string;
  /** Name of the FileUpload list when it takes saved attachments. */
  attachmentList?: string;
  /** Marks a saved attachment. */
  savedFile?: string;
  /** Marks a newly picked file next to saved attachments. */
  newFile?: string;
  /** Delete button of a saved attachment. remove stays for new files. */
  removeAttachment?: (name: string) => string;
  unknownSize?: string;
  /** Saved attachments that the total size leaves out. */
  unknownSizes?: (count: number) => string;
}

export interface PaginationMessages {
  navigation: string;
  previous: string;
  next: string;
  page: (page: number) => string;
  jump?: string;
  jumpRange?: (from: number, to: number) => string;
  pageNumber?: string;
  go?: string;
  invalidPage?: (count: number) => string;
}

export interface TabsMessages {
  allTabs?: string;
  previousTabs?: string;
  nextTabs?: string;
  menuActions?: string;
  closeOthers?: string;
  closeAll?: string;
  close: (label: string) => string;
  closeUnnamed: string;
  closeGroup: (label: string) => string;
  closeHint: string;
}

export interface TableMessages {
  label: string;
  verticalScroll: (label: string) => string;
  horizontalScroll: (label: string) => string;
}

export interface CodeBlockMessages {
  copy: string;
  copied: string;
  copyFailed: string;
  region: (label: string) => string;
}

// Keep these independent of the full dictionaries for apps using one language.
const koreanCodeCopy = "코드 복사";
const englishCodeCopy = "Copy code";

// Shorten only built-in labels. Custom translations keep their full text.
export function codeBlockCopyText(label: string) {
  if (label === koreanCodeCopy) return "복사";
  if (label === englishCodeCopy) return "Copy";
  return label;
}

export interface SpinnerMessages {
  loading: string;
}

export interface LinkMessages {
  /** Read after the name of a link with target="_blank". The icon is visual only. */
  opensInNewTab: string;
}

export interface ChipMessages {
  remove: string;
  removeLabel: (label: string) => string;
}

export interface SlidesMessages {
  label: string;
  roleDescription: string;
  content: string;
  previous: string;
  next: string;
}

export interface StepperMessages {
  /** Read after the name of a completed step. The check mark is visual only. */
  completed: string;
}

/** Buttons and states of ConfirmDialog. */
export interface DialogMessages {
  confirm: string;
  cancel: string;
  /** Confirm button after an error. */
  retry: string;
  /** Announced while the request is pending. */
  pending: string;
}

/** Tools, states and announcements of ImageViewer. */
export interface ImageViewerMessages {
  /** Name of the viewer when it has no image to be named after. */
  viewer: string;
  close: string;
  download: string;
  previous: string;
  next: string;
  /** Group name of the zoom and turn buttons. */
  tools: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  actualSize: string;
  rotate: string;
  reset: string;
  loading: string;
  loadFailed: string;
  loadFailedHint: string;
  retry: string;
  empty: string;
  downloadFailed: string;
  /** Read aloud when another image is shown. index starts at 1. */
  position: (name: string, index: number, count: number) => string;
  /** Read aloud after a zoom button or key. */
  zoomed: (percent: number) => string;
  /** Read aloud after a turn. 0, 90, 180 or 270 clockwise from the original. */
  rotated: (degrees: number) => string;
  resetDone: string;
}

export interface DescriptionListMessages {
  /** Read in place of the dash that stands for an empty value. */
  noValue: string;
}

export interface FilterBarMessages {
  /** Button that shows and hides the detailed conditions. */
  details: string;
}

/** File formats are "CSV" or "Excel". */
export interface DataGridMessages {
  search: string;
  searchPlaceholder: string;
  clearSearch: string;
  loading: string;
  loadFailed: string;
  empty: string;
  noResults: string;
  noResultsHint: string;
  resetConditions: string;
  retry: string;
  resetFilters: string;
  itemCount: (count: number) => string;
  /** Beside the title while a new query runs or after it failed. */
  previousItemCount?: (count: number) => string;
  pageRange: (start: number, end: number, count: number) => string;
  selectedCount: (count: number) => string;
  table: (label: string) => string;
  pagination: (label: string) => string;
  rowsPerPage: string;
  pageSize: (size: number) => string;
  selectRow: (row: string) => string;
  selectPage: string;
  selectResults: string;
  selectionScope: string;
  allResultsSelected: (count: number) => string;
  someResultsSelected: (count: number, selected: number) => string;
  pageSelected: (count: number) => string;
  selectAllResults: (count: number) => string;
  clearResultSelection: string;
  clearSelection: string;
  selectedRows?: string;
  exportSelected: (format: string) => string;
  exportSelectedTooltip: (format: string) => string;
  exportAll: (format: string) => string;
  exportAllTooltip: (format: string) => string;
  /** With rows from the server: selected rows on this page, and selected rows outside it. */
  selectedElsewhere?: (page: number, elsewhere: number) => string;
  exportPage?: (format: string) => string;
  exportPageTooltip?: (format: string) => string;
  exportPageSelected?: (format: string) => string;
  exportPageSelectedTooltip?: (format: string) => string;
  /** Names the button that offers the file formats in a menu. `page` is true with one page from the server. */
  exportMenu?: (selected: boolean, page: boolean) => string;
  /** Names the one export button of a narrow toolbar. Its menu offers every scope below. */
  export?: string;
  /** Names the rows that go into the file, above their formats. `page` is true with one page from the server. */
  exportScope?: (selected: boolean, page: boolean, count: number) => string;
  exportFailed: (format: string) => string;
  columnFilters: string;
  showColumnFilters: string;
  hideColumnFilters: string;
  compactRows: string;
  useCompactRows: string;
  useDefaultRows: string;
  visibleColumns: string;
  visibleColumnsGroup: (label: string) => string;
  visibleColumnsTitle: string;
  resetColumns?: string;
  visibleColumnsHint: string;
  hiddenFilters: string;
  /** Filters in effect while cards hide their inputs. */
  appliedFilters?: string;
  removeFilter: (column: string, value: string) => string;
  filter: (column: string) => string;
  filterContains: string;
  filterAll: string;
  filterMin: (column: string) => string;
  filterMax: (column: string) => string;
  minPlaceholder: string;
  maxPlaceholder: string;
  atLeast: (value: string) => string;
  atMost: (value: string) => string;
  filterFrom?: (column: string) => string;
  filterTo?: (column: string) => string;
  dateFrom?: (date: string) => string;
  dateTo?: (date: string) => string;
  sortHelp: string;
  sortState: (priority: number, ascending: boolean) => string;
  unsorted: string;
  /** Sort controls above the cards, which have no column headers. */
  sortBy?: string;
  /** Names the button that reverses the sort. `ascending` is the order it changes to. */
  sortDirection?: (ascending: boolean) => string;
  columnWidth: (column: string) => string;
  resizeHelp: string;
  resizeHint: string;
  /** Moving a column. Positions count the visible columns. */
  moveColumn?: (column: string) => string;
  moveHelp?: string;
  movePosition?: (column: string, position: number, count: number) => string;
  moved?: (column: string, position: number, count: number) => string;
  moveKept?: (column: string) => string;
  editCell: (row: string, column: string) => string;
  editor: (label: string) => string;
  save: (label: string) => string;
  cancel: (label: string) => string;
  invalidNumber: string;
  /** Shown in the cell editor when an unsaved draft keeps the grid from moving on. */
  unsavedEdit?: string;
  /** Saving a cell on a server. */
  saving?: string;
  saveFailed?: string;
  saveRefused?: (reason: string) => string;
  cellSaving?: (row: string, column: string) => string;
  cellSaved?: (row: string, column: string) => string;
  cellSaveFailed?: (row: string, column: string) => string;
  sheetName: string;
  fileType: (format: string) => string;
  fileNamePrompt: (format: string) => string;
}

export interface DataStateMessages {
  search: string;
  loading: string;
  loadFailed: string;
  empty: string;
  noResults: string;
  showing: (count: number) => string;
  loadingAction: string;
  retry: string;
  load: string;
  clearSearch: string;
  refresh: string;
}

/** Chart labels, controls and summaries. */
export interface ChartMessages {
  increase?: string;
  decrease?: string;
  change?: string;
  target?: string;
  leftAxis?: string;
  rightAxis?: string;
  /** Accessible name of the plot from the chart label. */
  plot: (label: string) => string;
  /** Read for the item in focus before one is chosen. */
  firstItem: (item: string) => string;
  lastItem: (item: string) => string;
  /** A category without data, unlike 0. */
  noValue: string;
  noData: string;
  noTrend: string;
  incomplete: string;
  /** Legend entry of the hatching when the axis has no room for `incomplete`. */
  incompleteHint: string;
  /** Description of the reference line. */
  reference: (label: string, value: string) => string;
  /** Sum of the series of a stacked bar. */
  total?: string;
  zeroTotal: string;
  invalidShare: string;
  /** Accessible name of the interactive legend. */
  seriesGroup?: (label: string) => string;
  showAllSeries?: string;
  allSeriesHidden?: string;
  /** Accessible name of the controls for selecting a category range. */
  rangeGroup?: (label: string) => string;
  rangeStart?: string;
  rangeEnd?: string;
  showFullRange?: string;
  rangeStatus?: (start: string, end: string, shown: number, total: number) => string;
  /** Button that opens the file formats. */
  exportLabel?: string;
  /** Accessible name of that button. Contains the text of `exportLabel`. */
  exportChart?: (label: string) => string;
  exportFailed?: (format: string) => string;
  /** Headers of a CSV file: the categories, and the values of a PieChart. */
  categoryColumn?: string;
  valueColumn?: string;
}

export interface LocaleMessages {
  datePicker: DatePickerMessages;
  timePicker: TimePickerMessages;
  dateTimePicker: DateTimePickerMessages;
  toast: ToastMessages;
  field: FieldMessages;
  select: SelectMessages;
  numberField: NumberFieldMessages;
  fileUpload: FileUploadMessages;
  pagination: PaginationMessages;
  tabs: TabsMessages;
  table: TableMessages;
  codeBlock: CodeBlockMessages;
  spinner: SpinnerMessages;
  chip: ChipMessages;
  slides: SlidesMessages;
  dataGrid: DataGridMessages;
  treeGrid?: {
    expand: (row: string) => string;
    collapse: (row: string) => string;
    /** Name of the control that selects a row. */
    selectRow?: (row: string) => string;
    /** Description of a row that isRowSelectable excludes. */
    notSelectable?: string;
    /** Description of a header that sorts. null keeps the order of the data. */
    sortState?: (direction: "asc" | "desc" | null) => string;
    /** States of rows that are loaded when their parent opens, shown below it. */
    loadingChildRows?: string;
    loadFailed?: string;
    noChildRows?: string;
    /** Read aloud when the rows arrive. */
    childRowsLoaded?: (count: number) => string;
    /** One of the states above with the name of its parent, for screen readers. */
    childRowsStatus?: (row: string, status: string) => string;
    retry?: string;
    /** Accessible name of the retry button. Contains the text of `retry`. */
    retryRow?: (row: string) => string;
  };
  dataState: DataStateMessages;
  chart: ChartMessages;
  stepper?: StepperMessages;
  link?: LinkMessages;
  descriptionList?: DescriptionListMessages;
  filterBar?: FilterBarMessages;
  dialog?: DialogMessages;
  imageViewer?: ImageViewerMessages;
  kanbanBoard?: KanbanBoardMessages;
  ganttChart?: GanttChartMessages;
  transferList?: TransferListMessages;
  richTextEditor?: RichTextEditorMessages;
}

/** Any subset of messages. Missing entries keep the inherited or built-in value. */
export type PartialLocaleMessages = {
  [Group in keyof LocaleMessages]?: Partial<LocaleMessages[Group]>;
};

/** Date formatting that Intl provides for languages other than Korean. */
export type IntlDateMessages = Pick<
  DatePickerMessages,
  "formatMonth" | "formatDay" | "weekdays" | "formatYear" | "formatMonthName"
>;

/** Built-in text of a language; Intl supplies the date formats. */
export type LanguageMessages = {
  [Group in keyof LocaleMessages]: Group extends "datePicker"
    ? Omit<DatePickerMessages, keyof IntlDateMessages>
    : LocaleMessages[Group];
};

// Older app dictionaries may omit new labels and groups. Both built-in languages must supply them.
// Large components import their own text, so it is not part of the dictionaries that every screen loads.
type BuiltInMessages<T> = {
  [Group in Exclude<keyof T, "kanbanBoard" | "ganttChart" | "transferList" | "richTextEditor">]-?: Required<
    NonNullable<T[Group]>
  >;
};

export const koreanMessages: BuiltInMessages<LocaleMessages> = {
  datePicker: {
    openCalendar: "달력 열기",
    previousMonth: "이전 달",
    nextMonth: "다음 달",
    calendar: "날짜 선택 달력",
    rangeCalendar: "기간 선택 달력",
    startLabel: "시작일",
    endLabel: "종료일",
    selectStart: "시작일을 선택하세요.",
    selectEnd: "종료일을 선택하세요.",
    emptyRange: "기간을 선택해주세요.",
    today: "오늘",
    clear: "지우기",
    invalidDate: "올바른 날짜를 YYYY-MM-DD 형식으로 입력해주세요.",
    required: "날짜를 입력해주세요.",
    rangeOrder: "종료일은 시작일보다 빠를 수 없습니다.",
    outOfRange: "허용된 날짜 범위를 확인해주세요.",
    formatMonth: (year, month) => `${year}년 ${month}월`,
    formatDay: (year, month, day) => `${year}년 ${month}월 ${day}일`,
    weekdays: ["일", "월", "화", "수", "목", "금", "토"],
    formatYear: (year) => `${year}년`,
    formatMonthName: (month) => `${month}월`,
    chooseYear: (label) => `${label}, 연도 선택`,
    chooseMonth: (label) => `${label}, 월 선택`,
    previousYear: "이전 해",
    nextYear: "다음 해",
    previousYears: "이전 12년",
    nextYears: "다음 12년",
    unavailableDate: "선택할 수 없는 날짜입니다. 다른 날짜를 선택해주세요.",
  },
  timePicker: {
    hour: "시",
    minute: "분",
    second: "초",
    cancel: "취소",
    confirm: "확인",
    minuteUnit: (step) => `분은 ${step}분 단위로 입력해주세요.`,
    secondUnit: (step) => `초는 ${step}초 단위로 입력해주세요.`,
    select: (label) => `${label} 선택`,
    selectUnnamed: "시간 선택",
    open: (popup) => `${popup} 열기`,
    invalid: (showSeconds) =>
      `올바른 시간을 ${showSeconds ? "HH:mm:ss" : "HH:mm"} 형식으로 입력해주세요.`,
    required: "시간을 입력해주세요.",
    outOfRange: "허용된 시간 범위를 확인해주세요.",
    noOptions: "선택 가능한 시간이 없습니다.",
  },
  dateTimePicker: {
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
    invalid: (showSeconds) =>
      `올바른 날짜와 시간을 ${
        showSeconds ? "YYYY-MM-DD HH:mm:ss" : "YYYY-MM-DD HH:mm"
      } 형식으로 입력해주세요.`,
    required: "날짜와 시간을 입력해주세요.",
    incompleteRange: "시작 일시와 종료 일시를 모두 입력해주세요.",
    outOfRange: "허용된 날짜와 시간 범위를 확인해주세요.",
    rangeOrder: "종료 일시는 시작 일시보다 빠를 수 없습니다.",
  },
  toast: { dismiss: "알림 닫기", region: "알림" },
  field: {
    required: "필수",
    clearSearch: "검색어 지우기",
    clearInput: "입력값 지우기",
    clearLabel: (label) => `${label} 지우기`,
    password: "비밀번호",
    showPassword: (label) => `${label} 표시`,
    hidePassword: (label) => `${label} 숨기기`,
  },
  select: {
    placeholder: "선택하세요",
    required: "항목을 선택해주세요.",
    moreSelected: (count) => ` 외 ${count}개`,
    search: (label) => `${label} 검색`,
    clearSearch: "검색어 지우기",
    noResults: "검색 결과가 없습니다.",
    clearAll: "모두 지우기",
    clearAllLabel: (label) => `${label} 모두 지우기`,
    clearSelection: (label) => `${label} 선택 지우기`,
    selectResults: (count) => `검색 결과 ${count}개 선택`,
    deselectResults: (count) => `검색 결과 ${count}개 해제`,
    searching: "검색 결과를 불러오는 중입니다.",
    searchFailed: "검색 결과를 불러오지 못했습니다.",
    retry: "다시 시도",
    searchPrompt: "검색어를 입력하세요.",
    noOptions: "선택할 항목이 없습니다.",
    customValue: (text) => `‘${text}’ 직접 입력`,
    unavailableSelected: (labels) => `제출에서 제외된 항목(${labels.join(", ")})`,
    selectedGroup: (label) => `${label} 선택 항목`,
    selectedCount: (label, count) => `${label} 선택 항목 ${count}개`,
    moreTags: (count) => `+${count}개`,
    moreTagsLabel: (label, count) => `${label} 선택 항목 ${count}개 더 보기`,
    removeOption: (label) => `${label} 제거`,
  },
  numberField: {
    thousandsSeparator: "천 단위 쉼표 위치를 확인해주세요.",
    notNumber: "숫자로 입력해주세요.",
    maxDecimals: (decimals) => `소수점은 최대 ${decimals}자리까지 입력해주세요.`,
    integer: "정수만 입력해주세요.",
    min: (value) => `${value} 이상 입력해주세요.`,
    max: (value) => `${value} 이하로 입력해주세요.`,
    required: "값을 입력해주세요.",
    value: "값",
    increase: (label) => `${label} 증가`,
    decrease: (label) => `${label} 감소`,
  },
  fileUpload: {
    label: "첨부 파일",
    trigger: "파일 선택",
    addFiles: "파일 추가",
    unsupportedType: "지원하지 않는 파일 형식입니다.",
    tooLarge: "파일 크기가 허용 범위를 초과합니다.",
    keepExisting: (message, count) => `${message} 기존 파일 ${count}개를 유지합니다.`,
    dropHint: "마우스를 놓으면 파일이 업로드 됩니다.",
    selectedFiles: "선택한 파일",
    remove: (name) => `${name} 제거`,
    tooManyFiles: (max) => `파일 개수가 허용 범위(최대 ${max}개)를 초과합니다.`,
    totalTooLarge: (max) => `파일 크기 합계가 허용 범위(최대 ${max})를 초과합니다.`,
    countUsage: (count, max) => `${count}/${max}개`,
    sizeUsage: (size, max) => `${size}/${max}`,
    attachmentList: "첨부 목록",
    savedFile: "저장됨",
    newFile: "새 파일",
    removeAttachment: (name) => `저장된 ${name} 삭제`,
    unknownSize: "크기 알 수 없음",
    unknownSizes: (count) => `크기를 알 수 없는 ${count}개 제외`,
  },
  pagination: {
    navigation: "페이지 탐색",
    previous: "이전",
    next: "다음",
    page: (page) => `${page}페이지`,
    jump: "페이지 바로 이동",
    jumpRange: (from, to) => `${from}~${to}페이지 바로 이동`,
    pageNumber: "페이지 번호",
    go: "이동",
    invalidPage: (count) => `1부터 ${count}까지의 정수를 입력하세요.`,
  },
  tabs: {
    close: (label) => `${label} 탭 닫기`,
    allTabs: "전체 탭",
    previousTabs: "이전 탭 보기",
    nextTabs: "다음 탭 보기",
    menuActions: "탭 작업",
    closeOthers: "다른 탭 닫기",
    closeAll: "모두 닫기",
    closeUnnamed: "탭 닫기",
    closeGroup: (label) => `${label} 탭 닫기`,
    closeHint: "Delete 키로 탭을 닫을 수 있습니다.",
  },
  table: {
    label: "테이블",
    verticalScroll: (label) => `${label} 세로 스크롤`,
    horizontalScroll: (label) => `${label} 가로 스크롤`,
  },
  codeBlock: {
    copy: koreanCodeCopy,
    copied: "코드를 복사했습니다.",
    copyFailed: "코드를 복사하지 못했습니다.",
    region: (label) => `${label} 코드`,
  },
  spinner: { loading: "로딩 중" },
  chip: { remove: "제거", removeLabel: (label) => `${label} 제거` },
  slides: {
    label: "슬라이드",
    roleDescription: "슬라이드 모음",
    content: "슬라이드 내용",
    previous: "이전",
    next: "다음",
  },
  dataGrid: {
    search: "검색",
    searchPlaceholder: "검색어를 입력하세요",
    clearSearch: "검색 초기화",
    loading: "데이터를 불러오는 중입니다.",
    loadFailed: "데이터를 불러오지 못했습니다.",
    empty: "등록된 데이터가 없습니다.",
    noResults: "검색 결과가 없습니다.",
    noResultsHint: "검색어나 필터를 바꾸거나 초기화해주세요.",
    resetConditions: "조건 초기화",
    retry: "다시 시도",
    resetFilters: "필터 초기화",
    itemCount: (count) => `${count}개 항목`,
    previousItemCount: (count) => `이전 조회 ${count}개 항목`,
    pageRange: (start, end, count) => `${start}–${end} / ${count}개 항목`,
    selectedCount: (count) => `${count}개 선택됨`,
    table: (label) => `${label} 표`,
    pagination: (label) => `${label} 페이지 탐색`,
    rowsPerPage: "페이지당 행 수",
    pageSize: (size) => `${size}개`,
    selectRow: (row) => `${row} 선택`,
    selectPage: "현재 페이지 전체 선택",
    selectResults: "검색 결과 전체 선택",
    selectionScope: "선택 범위",
    allResultsSelected: (count) => `검색 결과 전체 ${count}건 선택됨`,
    someResultsSelected: (count, selected) =>
      `검색 결과 ${count}건 중 ${selected}건 선택됨`,
    pageSelected: (count) => `현재 페이지 ${count}건 선택됨`,
    selectAllResults: (count) => `검색 결과 전체 ${count}건 선택`,
    clearResultSelection: "검색 결과 선택 해제",
    clearSelection: "선택 해제",
    selectedRows: "선택한 행",
    exportSelected: (format) =>
      format === "Excel" ? "선택한 행 Excel 내보내기" : "선택한 행 내보내기",
    exportSelectedTooltip: (format) =>
      `선택한 행 ${format === "Excel" ? "Excel (.xlsx)" : format} 내보내기`,
    exportAll: (format) => `${format} 내보내기`,
    exportAllTooltip: (format) =>
      `검색 결과 전체 ${format === "Excel" ? "Excel (.xlsx)" : format} 내보내기`,
    selectedElsewhere: (page, elsewhere) =>
      `현재 페이지 ${page}건, 현재 페이지 밖 ${elsewhere}건 선택됨`,
    exportPage: (format) => `현재 페이지 ${format} 내보내기`,
    exportPageTooltip: (format) =>
      `현재 페이지만 ${format === "Excel" ? "Excel (.xlsx)" : format} 내보내기`,
    exportPageSelected: (format) =>
      `현재 페이지에서 선택한 행 ${format} 내보내기`,
    exportPageSelectedTooltip: (format) =>
      `현재 페이지에서 선택한 행만 ${format === "Excel" ? "Excel (.xlsx)" : format} 내보내기`,
    exportMenu: (selected, page) =>
      `${page ? (selected ? "현재 페이지에서 선택한 행" : "현재 페이지") : selected ? "선택한 행" : "검색 결과 전체"} 내보내기`,
    export: "내보내기",
    exportScope: (selected, page, count) =>
      `${page ? (selected ? "현재 페이지에서 선택한 행" : "현재 페이지") : selected ? "선택한 행" : "검색 결과 전체"} ${count}건`,
    exportFailed: (format) =>
      `${format} 파일을 저장하지 못했습니다. 다시 시도해주세요.`,
    columnFilters: "컬럼 필터",
    showColumnFilters: "컬럼 필터 켜기",
    hideColumnFilters: "컬럼 필터 끄기",
    compactRows: "촘촘한 행 간격",
    useCompactRows: "촘촘한 행 간격으로 전환",
    useDefaultRows: "기본 행 간격으로 전환",
    visibleColumns: "표시 열",
    visibleColumnsGroup: (label) => `${label} 표시 열`,
    visibleColumnsTitle: "표시할 열",
    resetColumns: "기본 열 복원",
    visibleColumnsHint: "최소 한 개의 열을 표시합니다.",
    hiddenFilters: "숨긴 열 필터",
    appliedFilters: "적용한 필터",
    removeFilter: (column, value) => `${column} 필터 해제: ${value}`,
    filter: (column) => `${column} 필터`,
    filterContains: "포함하는 값",
    filterAll: "전체",
    filterMin: (column) => `${column} 최솟값`,
    filterMax: (column) => `${column} 최댓값`,
    minPlaceholder: "최소",
    maxPlaceholder: "최대",
    atLeast: (value) => `${value} 이상`,
    atMost: (value) => `${value} 이하`,
    filterFrom: (column) => `${column} 시작일`,
    filterTo: (column) => `${column} 종료일`,
    dateFrom: (date) => `${date}부터`,
    dateTo: (date) => `${date}까지`,
    sortHelp:
      "클릭하면 단일 정렬을 변경합니다. Shift 키를 누르고 클릭하면 정렬 조건을 추가하거나 변경합니다.",
    sortState: (priority, ascending) =>
      `${priority}순위 ${ascending ? "오름차순" : "내림차순"}`,
    unsorted: "정렬 안 함",
    sortBy: "정렬 기준",
    sortDirection: (ascending) =>
      ascending ? "오름차순으로 바꾸기" : "내림차순으로 바꾸기",
    columnWidth: (column) => `${column} 열 너비`,
    resizeHelp:
      "방향키로 10px, Shift와 함께 1px 조절합니다. Home과 End로 최소·최대 너비를 선택하고 Enter 또는 더블클릭으로 원래 너비 설정을 복구합니다.",
    resizeHint: "드래그·방향키로 조절 · 더블클릭·Enter로 원래 너비 복구",
    moveColumn: (column) => `${column} 열 이동`,
    moveHelp:
      "Space나 Enter로 열을 잡고 좌우 방향키로 위치를 고른 뒤 Space나 Enter로 놓습니다. Escape를 누르면 취소합니다.",
    movePosition: (column, position, count) =>
      `${column} 열, ${count}개 중 ${position}번째 위치`,
    moved: (column, position, count) =>
      `${column} 열을 ${count}개 중 ${position}번째로 옮겼습니다.`,
    moveKept: (column) => `${column} 열의 위치를 바꾸지 않았습니다.`,
    editCell: (row, column) => `${row} ${column} 편집`,
    editor: (label) => `${label} 편집`,
    save: (label) => `${label} 저장`,
    cancel: (label) => `${label} 취소`,
    invalidNumber: "올바른 숫자를 입력해주세요.",
    unsavedEdit: "바꾼 값을 저장하거나 취소한 뒤 계속해주세요.",
    saving: "저장하고 있습니다.",
    saveFailed: "저장하지 못했습니다. 잠시 후 다시 저장해주세요.",
    saveRefused: (reason) => `저장하지 못했습니다. ${reason}`,
    cellSaving: (row, column) => `${row} ${column} 저장 중`,
    cellSaved: (row, column) => `${row} ${column} 저장 완료`,
    cellSaveFailed: (row, column) => `${row} ${column} 저장 실패, 다시 편집`,
    sheetName: "데이터",
    fileType: (format) => `${format} 파일`,
    fileNamePrompt: (format) =>
      `${format} 파일명을 입력해주세요.\n저장 위치는 브라우저의 다운로드 설정을 따릅니다.`,
  },
  dataState: {
    search: "검색",
    loading: "목록을 불러오는 중입니다.",
    loadFailed: "목록을 불러오지 못했습니다.",
    empty: "등록된 항목이 없습니다.",
    noResults: "검색 결과가 없습니다.",
    showing: (count) => `${count}개 항목을 표시합니다.`,
    loadingAction: "불러오는 중",
    retry: "다시 시도",
    load: "목록 불러오기",
    clearSearch: "검색 초기화",
    refresh: "새로고침",
  },
  treeGrid: {
    expand: (row) => `${row} 펼치기`,
    collapse: (row) => `${row} 접기`,
    selectRow: (row) => `${row} 선택`,
    notSelectable: "선택할 수 없는 행",
    sortState: (direction) =>
      direction === "asc" ? "오름차순" : direction === "desc" ? "내림차순" : "정렬 안 함",
    loadingChildRows: "하위 항목을 불러오는 중입니다.",
    loadFailed: "불러오지 못했습니다.",
    noChildRows: "하위 항목이 없습니다.",
    childRowsLoaded: (count) => `하위 항목 ${count}개를 불러왔습니다.`,
    childRowsStatus: (row, status) => `${row}: ${status}`,
    retry: "다시 시도",
    retryRow: (row) => `${row} 다시 시도`,
  },
  chart: {
    increase: "증가", decrease: "감소", change: "증감", target: "목표",
    plot: (label) => `${label}, 확인할 항목`,
    firstItem: (item) => `첫 항목 ${item}`,
    lastItem: (item) => `마지막 항목 ${item}`,
    noValue: "없음",
    noData: "표시할 데이터가 없습니다.",
    noTrend: "추이 없음",
    incomplete: "집계 중",
    incompleteHint: "빗금은 집계 중",
    reference: (label, value) => `기준선 ${label}, 값 ${value}`,
    total: "합계",
    zeroTotal: "합계가 0이라 비중을 표시할 수 없습니다.",
    invalidShare: "비중을 계산할 수 없는 값이 있습니다.",
    seriesGroup: (label) => `${label}, 표시할 계열`,
    showAllSeries: "모두 표시",
    allSeriesHidden: "모든 계열을 숨겼습니다.",
    rangeGroup: (label) => `${label}, 표시할 구간`,
    rangeStart: "시작",
    leftAxis: "왼쪽 축",
    rightAxis: "오른쪽 축",
    rangeEnd: "끝",
    showFullRange: "전체 보기",
    rangeStatus: (start, end, shown, total) => `${start}부터 ${end}까지, 전체 ${total}개 중 ${shown}개 표시`,
    exportLabel: "내보내기",
    exportChart: (label) => `${label}, 내보내기`,
    exportFailed: (format) => `${format} 파일을 저장하지 못했습니다. 다시 시도해주세요.`,
    categoryColumn: "항목",
    valueColumn: "값",
  },
  stepper: { completed: "완료" },
  link: { opensInNewTab: "새 탭에서 열림" },
  descriptionList: { noValue: "값 없음" },
  filterBar: { details: "상세 필터" },
  dialog: { confirm: "확인", cancel: "취소", retry: "다시 시도", pending: "처리하고 있습니다." },
  imageViewer: {
    viewer: "이미지 보기",
    close: "닫기",
    download: "원본 다운로드",
    previous: "이전 이미지",
    next: "다음 이미지",
    tools: "보기 조절",
    zoomIn: "확대",
    zoomOut: "축소",
    fit: "화면에 맞춤",
    actualSize: "실제 크기 1:1",
    rotate: "오른쪽으로 90° 회전",
    reset: "처음 상태로",
    loading: "이미지를 불러오고 있습니다.",
    loadFailed: "이미지를 표시할 수 없습니다.",
    loadFailedHint: "파일이 손상되었거나 지원하지 않는 형식일 수 있습니다.",
    retry: "다시 시도",
    empty: "표시할 이미지가 없습니다.",
    downloadFailed: "원본을 다운로드하지 못했습니다. 네트워크 연결과 접근 권한을 확인해주세요.",
    position: (name, index, count) => `${count}개 중 ${index}번째 이미지, ${name}`,
    zoomed: (percent) => `배율 ${percent}%`,
    rotated: (degrees) => `회전 각도 ${degrees}°`,
    resetDone: "처음 상태로 되돌렸습니다.",
  },
};

export const englishMessages: BuiltInMessages<LanguageMessages> = {
  datePicker: {
    openCalendar: "Open calendar",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    calendar: "Choose date",
    rangeCalendar: "Choose date range",
    startLabel: "Start date",
    endLabel: "End date",
    selectStart: "Select a start date.",
    selectEnd: "Select an end date.",
    emptyRange: "Select a date range.",
    today: "Today",
    clear: "Clear",
    invalidDate: "Enter a valid date as YYYY-MM-DD.",
    required: "Enter a date.",
    rangeOrder: "The end date cannot be before the start date.",
    outOfRange: "Choose a date within the allowed range.",
    chooseYear: (label) => `${label}, choose year`,
    chooseMonth: (label) => `${label}, choose month`,
    previousYear: "Previous year",
    nextYear: "Next year",
    previousYears: "Previous 12 years",
    nextYears: "Next 12 years",
    unavailableDate: "This date is unavailable. Choose another date.",
  },
  timePicker: {
    hour: "Hour",
    minute: "Minute",
    second: "Second",
    cancel: "Cancel",
    confirm: "Done",
    minuteUnit: (step) => `Enter minutes in steps of ${step}.`,
    secondUnit: (step) => `Enter seconds in steps of ${step}.`,
    select: (label) => `${label} picker`,
    selectUnnamed: "Time picker",
    open: (popup) => `Open ${popup}`,
    invalid: (showSeconds) =>
      `Enter a valid time as ${showSeconds ? "HH:mm:ss" : "HH:mm"}.`,
    required: "Enter a time.",
    outOfRange: "Choose a time within the allowed range.",
    noOptions: "No times are available.",
  },
  dateTimePicker: {
    startLabel: "Start",
    endLabel: "End",
    open: "Open date and time picker",
    openRange: "Open date and time range picker",
    popup: "Choose date and time",
    rangePopup: "Choose date and time range",
    endpoints: "Date and time to edit",
    emptyEndpoint: "Choose date and time",
    emptySummary: "Choose a date and time.",
    emptyStart: "Choose start",
    emptyEnd: "Choose end",
    previous: "Previous",
    next: "Next",
    invalid: (showSeconds) =>
      `Enter a valid date and time as ${
        showSeconds ? "YYYY-MM-DD HH:mm:ss" : "YYYY-MM-DD HH:mm"
      }.`,
    required: "Enter a date and time.",
    incompleteRange: "Enter both the start and the end.",
    outOfRange: "Choose a date and time within the allowed range.",
    rangeOrder: "The end cannot be before the start.",
  },
  toast: { dismiss: "Dismiss notification", region: "Notifications" },
  field: {
    required: "Required",
    clearSearch: "Clear search",
    clearInput: "Clear input",
    clearLabel: (label) => `Clear ${label}`,
    password: "Password",
    showPassword: (label) => `Show ${label}`,
    hidePassword: (label) => `Hide ${label}`,
  },
  select: {
    placeholder: "Select",
    required: "Select an option.",
    moreSelected: (count) => ` and ${count} more`,
    search: (label) => `Search ${label}`,
    clearSearch: "Clear search",
    noResults: "No results found.",
    clearAll: "Clear all",
    clearAllLabel: (label) => `Clear all ${label}`,
    clearSelection: (label) => `Clear selection for ${label}`,
    selectResults: (count) => `Select ${count} result${count === 1 ? "" : "s"}`,
    deselectResults: (count) => `Deselect ${count} result${count === 1 ? "" : "s"}`,
    searching: "Loading results.",
    searchFailed: "Couldn't load results.",
    retry: "Try again",
    searchPrompt: "Type to search.",
    noOptions: "No options to choose from.",
    customValue: (text) => `Use “${text}”`,
    unavailableSelected: (labels) => `Excluded from submission (${labels.join(", ")})`,
    selectedGroup: (label) => `Selected ${label}`,
    selectedCount: (label, count) => `${count} selected in ${label}`,
    moreTags: (count) => `+${count}`,
    moreTagsLabel: (label, count) => `Show ${count} more selected in ${label}`,
    removeOption: (label) => `Remove ${label}`,
  },
  numberField: {
    thousandsSeparator: "Check the position of the thousands separators.",
    notNumber: "Enter a number.",
    maxDecimals: (decimals) =>
      `Enter up to ${decimals} decimal place${decimals === 1 ? "" : "s"}.`,
    integer: "Enter a whole number.",
    min: (value) => `Enter ${value} or more.`,
    max: (value) => `Enter ${value} or less.`,
    required: "Enter a value.",
    value: "Value",
    increase: (label) => `Increase ${label}`,
    decrease: (label) => `Decrease ${label}`,
  },
  fileUpload: {
    label: "Attachments",
    trigger: "Choose files",
    addFiles: "Add files",
    unsupportedType: "This file type is not supported.",
    tooLarge: "The file is larger than allowed.",
    keepExisting: (message, count) =>
      `${message} Keeping ${count} existing file${count === 1 ? "" : "s"}.`,
    dropHint: "Release to upload the files.",
    selectedFiles: "Selected files",
    remove: (name) => `Remove ${name}`,
    tooManyFiles: (max) => `You can attach up to ${max} file${max === 1 ? "" : "s"}.`,
    totalTooLarge: (max) => `The files add up to more than ${max}.`,
    countUsage: (count, max) => `${count}/${max} file${max === 1 ? "" : "s"}`,
    sizeUsage: (size, max) => `${size}/${max}`,
    attachmentList: "Attachments",
    savedFile: "Saved",
    newFile: "New",
    removeAttachment: (name) => `Delete saved ${name}`,
    unknownSize: "Unknown size",
    unknownSizes: (count) => `${count} of unknown size not included`,
  },
  pagination: {
    navigation: "Pagination",
    previous: "Previous",
    next: "Next",
    page: (page) => `Page ${page}`,
    jump: "Jump to page",
    jumpRange: (from, to) => `Jump to a page, ${from}–${to}`,
    pageNumber: "Page number",
    go: "Go",
    invalidPage: (count) => `Enter a whole number from 1 to ${count}.`,
  },
  tabs: {
    close: (label) => `Close ${label} tab`,
    allTabs: "All tabs",
    previousTabs: "Show previous tabs",
    nextTabs: "Show next tabs",
    menuActions: "Tab actions",
    closeOthers: "Close other tabs",
    closeAll: "Close all tabs",
    closeUnnamed: "Close tab",
    closeGroup: (label) => `Close ${label} tabs`,
    closeHint: "Press Delete to close the tab.",
  },
  table: {
    label: "Table",
    verticalScroll: (label) => `${label} vertical scroll`,
    horizontalScroll: (label) => `${label} horizontal scroll`,
  },
  codeBlock: {
    copy: englishCodeCopy,
    copied: "Copied the code.",
    copyFailed: "Couldn't copy the code.",
    region: (label) => `${label} code`,
  },
  spinner: { loading: "Loading" },
  chip: { remove: "Remove", removeLabel: (label) => `Remove ${label}` },
  slides: {
    label: "Slides",
    roleDescription: "carousel",
    content: "Slide content",
    previous: "Previous",
    next: "Next",
  },
  dataGrid: {
    search: "Search",
    searchPlaceholder: "Enter a search term",
    clearSearch: "Clear search",
    loading: "Loading data.",
    loadFailed: "Couldn't load the data.",
    empty: "No data yet.",
    noResults: "No results found.",
    noResultsHint: "Change or reset the search and filters.",
    resetConditions: "Reset search and filters",
    retry: "Try again",
    resetFilters: "Reset filters",
    itemCount: (count) => `${count} item${count === 1 ? "" : "s"}`,
    previousItemCount: (count) =>
      `Previous query: ${count} item${count === 1 ? "" : "s"}`,
    pageRange: (start, end, count) => `${start}–${end} of ${count}`,
    selectedCount: (count) => `${count} selected`,
    table: (label) => `${label} table`,
    pagination: (label) => `${label} pagination`,
    rowsPerPage: "Rows per page",
    pageSize: (size) => String(size),
    selectRow: (row) => `Select ${row}`,
    selectPage: "Select all on this page",
    selectResults: "Select all results",
    selectionScope: "Selection scope",
    allResultsSelected: (count) => `All ${count} results selected`,
    someResultsSelected: (count, selected) =>
      `${selected} of ${count} results selected`,
    pageSelected: (count) => `${count} selected on this page`,
    selectAllResults: (count) => `Select all ${count} results`,
    clearResultSelection: "Clear result selection",
    clearSelection: "Clear selection",
    selectedRows: "Selected rows",
    exportSelected: (format) => `Export selected rows as ${format}`,
    exportSelectedTooltip: (format) =>
      `Export selected rows as ${format === "Excel" ? "Excel (.xlsx)" : format}`,
    exportAll: (format) => `Export as ${format}`,
    exportAllTooltip: (format) =>
      `Export all results as ${format === "Excel" ? "Excel (.xlsx)" : format}`,
    selectedElsewhere: (page, elsewhere) =>
      `${page} selected on this page, ${elsewhere} outside it`,
    exportPage: (format) => `Export this page as ${format}`,
    exportPageTooltip: (format) =>
      `Export only this page as ${format === "Excel" ? "Excel (.xlsx)" : format}`,
    exportPageSelected: (format) =>
      `Export selected rows on this page as ${format}`,
    exportPageSelectedTooltip: (format) =>
      `Export only selected rows on this page as ${format === "Excel" ? "Excel (.xlsx)" : format}`,
    exportMenu: (selected, page) =>
      `Export ${selected ? "selected rows" : page ? "this page" : "all results"}${selected && page ? " on this page" : ""}`,
    export: "Export",
    exportScope: (selected, page, count) =>
      `${selected ? "Selected rows" : page ? "This page" : "All results"}${selected && page ? " on this page" : ""} (${count})`,
    exportFailed: (format) => `Couldn't save the ${format} file. Try again.`,
    columnFilters: "Column filters",
    showColumnFilters: "Show column filters",
    hideColumnFilters: "Hide column filters",
    compactRows: "Compact rows",
    useCompactRows: "Use compact rows",
    useDefaultRows: "Use default rows",
    visibleColumns: "Columns",
    visibleColumnsGroup: (label) => `${label} columns`,
    visibleColumnsTitle: "Visible columns",
    resetColumns: "Restore default columns",
    visibleColumnsHint: "At least one column stays visible.",
    hiddenFilters: "Filters on hidden columns",
    appliedFilters: "Applied filters",
    removeFilter: (column, value) => `Remove ${column} filter: ${value}`,
    filter: (column) => `Filter ${column}`,
    filterContains: "Contains",
    filterAll: "All",
    filterMin: (column) => `${column} minimum`,
    filterMax: (column) => `${column} maximum`,
    minPlaceholder: "Min",
    maxPlaceholder: "Max",
    atLeast: (value) => `${value} or more`,
    atMost: (value) => `${value} or less`,
    filterFrom: (column) => `${column} start date`,
    filterTo: (column) => `${column} end date`,
    dateFrom: (date) => `From ${date}`,
    dateTo: (date) => `Through ${date}`,
    sortHelp:
      "Click to sort by this column. Shift-click to add or change a sort condition.",
    sortState: (priority, ascending) =>
      `Sort ${priority}, ${ascending ? "ascending" : "descending"}`,
    unsorted: "Not sorted",
    sortBy: "Sort by",
    sortDirection: (ascending) =>
      ascending ? "Sort ascending" : "Sort descending",
    columnWidth: (column) => `${column} column width`,
    resizeHelp:
      "Arrow keys resize by 10px, or 1px with Shift. Home and End choose the minimum and maximum width, and Enter or a double click restores the original width.",
    resizeHint: "Drag or use arrow keys to resize · Double-click or Enter to restore",
    moveColumn: (column) => `Move ${column} column`,
    moveHelp:
      "Press Space or Enter to pick up the column, use the left and right arrow keys to choose a position, then press Space or Enter to drop it. Press Escape to cancel.",
    movePosition: (column, position, count) =>
      `${column} column, position ${position} of ${count}`,
    moved: (column, position, count) =>
      `${column} column moved to position ${position} of ${count}.`,
    moveKept: (column) => `${column} column was not moved.`,
    editCell: (row, column) => `Edit ${column} of ${row}`,
    editor: (label) => `Edit ${label}`,
    save: (label) => `Save ${label}`,
    cancel: (label) => `Cancel editing ${label}`,
    invalidNumber: "Enter a valid number.",
    unsavedEdit: "Save or cancel your change before you continue.",
    saving: "Saving.",
    saveFailed: "Couldn't save. Try again in a moment.",
    saveRefused: (reason) => `Couldn't save. ${reason}`,
    cellSaving: (row, column) => `Saving ${column} of ${row}`,
    cellSaved: (row, column) => `Saved ${column} of ${row}`,
    cellSaveFailed: (row, column) =>
      `Couldn't save ${column} of ${row}. Edit again`,
    sheetName: "Data",
    fileType: (format) => `${format} file`,
    fileNamePrompt: (format) =>
      `Enter a ${format} file name.\nThe browser's download settings choose where it is saved.`,
  },
  dataState: {
    search: "Search",
    loading: "Loading the list.",
    loadFailed: "Couldn't load the list.",
    empty: "No items yet.",
    noResults: "No results found.",
    showing: (count) => `Showing ${count} item${count === 1 ? "" : "s"}.`,
    loadingAction: "Loading",
    retry: "Try again",
    load: "Load list",
    clearSearch: "Clear search",
    refresh: "Refresh",
  },
  treeGrid: {
    expand: (row) => `Expand ${row}`,
    collapse: (row) => `Collapse ${row}`,
    selectRow: (row) => `Select ${row}`,
    notSelectable: "Row cannot be selected",
    sortState: (direction) =>
      direction === "asc" ? "Ascending" : direction === "desc" ? "Descending" : "Not sorted",
    loadingChildRows: "Loading rows.",
    loadFailed: "Couldn't load.",
    noChildRows: "No rows inside.",
    childRowsLoaded: (count) => `${count} ${count === 1 ? "row" : "rows"} loaded.`,
    childRowsStatus: (row, status) => `${row}: ${status}`,
    retry: "Try again",
    retryRow: (row) => `${row}: Try again`,
  },
  chart: {
    increase: "Increase", decrease: "Decrease", change: "Change", target: "Target",
    plot: (label) => `${label}, item to read`,
    firstItem: (item) => `First item ${item}`,
    lastItem: (item) => `Last item ${item}`,
    noValue: "No data",
    noData: "No data to show.",
    noTrend: "No trend",
    incomplete: "In progress",
    incompleteHint: "Hatched bars are in progress",
    reference: (label, value) => `Reference line ${label}, value ${value}`,
    total: "Total",
    zeroTotal: "The total is 0, so there are no shares to show.",
    invalidShare: "Some values cannot be shown as shares.",
    seriesGroup: (label) => `${label}, series to show`,
    showAllSeries: "Show all",
    allSeriesHidden: "Every series is hidden.",
    rangeGroup: (label) => `${label}, range to show`,
    rangeStart: "From",
    leftAxis: "Left axis",
    rightAxis: "Right axis",
    rangeEnd: "To",
    showFullRange: "Show full range",
    rangeStatus: (start, end, shown, total) => `${start} to ${end}, showing ${shown} of ${total}`,
    exportLabel: "Export",
    exportChart: (label) => `${label}, Export`,
    exportFailed: (format) => `Couldn't save the ${format} file. Try again.`,
    categoryColumn: "Item",
    valueColumn: "Value",
  },
  stepper: { completed: "Completed" },
  link: { opensInNewTab: "opens in a new tab" },
  descriptionList: { noValue: "No value" },
  filterBar: { details: "More filters" },
  dialog: { confirm: "Confirm", cancel: "Cancel", retry: "Try again", pending: "Working…" },
  imageViewer: {
    viewer: "Image viewer",
    close: "Close",
    download: "Download original",
    previous: "Previous image",
    next: "Next image",
    tools: "View controls",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit to screen",
    actualSize: "Actual size 1:1",
    rotate: "Rotate 90° clockwise",
    reset: "Reset view",
    loading: "Loading image",
    loadFailed: "This image cannot be shown.",
    loadFailedHint: "The file may be damaged or in a format that is not supported.",
    retry: "Try again",
    empty: "There are no images to show.",
    downloadFailed: "The original could not be downloaded. Check your connection and access.",
    position: (name, index, count) => `Image ${index} of ${count}, ${name}`,
    zoomed: (percent) => `Zoom ${percent}%`,
    rotated: (degrees) => `Rotated ${degrees}°`,
    resetDone: "View reset.",
  },
};
