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
}

export interface ToastMessages {
  /** Accessible name of the close button. */
  dismiss: string;
  /** Accessible name of the ToastProvider region. */
  region: string;
}

/** Shared field text: the required mark, clear buttons and the password toggle. */
export interface FieldMessages {
  /** Text next to a required label. */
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
  unsupportedType: string;
  tooLarge: string;
  keepExisting: (message: string, count: number) => string;
  dropHint: string;
  selectedFiles: string;
  remove: (name: string) => string;
}

export interface PaginationMessages {
  navigation: string;
  previous: string;
  next: string;
  page: (page: number) => string;
}

export interface TabsMessages {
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

export interface SpinnerMessages {
  loading: string;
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

export interface LocaleMessages {
  datePicker: DatePickerMessages;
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
}

/** Any subset of messages. Missing entries keep the inherited or built-in value. */
export type PartialLocaleMessages = {
  [Group in keyof LocaleMessages]?: Partial<LocaleMessages[Group]>;
};

/** Date formatting that Intl provides for languages other than Korean. */
export type IntlDateMessages = Pick<
  DatePickerMessages,
  "formatMonth" | "formatDay" | "weekdays"
>;

/** Built-in text of a language; Intl supplies the date formats. */
export type LanguageMessages = {
  [Group in keyof LocaleMessages]: Group extends "datePicker"
    ? Omit<DatePickerMessages, keyof IntlDateMessages>
    : LocaleMessages[Group];
};

export const koreanMessages: LocaleMessages = {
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
    unsupportedType: "지원하지 않는 파일 형식입니다.",
    tooLarge: "파일 크기가 허용 범위를 초과합니다.",
    keepExisting: (message, count) => `${message} 기존 파일 ${count}개를 유지합니다.`,
    dropHint: "마우스를 놓으면 파일이 업로드 됩니다.",
    selectedFiles: "선택한 파일",
    remove: (name) => `${name} 제거`,
  },
  pagination: {
    navigation: "페이지 탐색",
    previous: "이전",
    next: "다음",
    page: (page) => `${page}페이지`,
  },
  tabs: {
    close: (label) => `${label} 탭 닫기`,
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
    copy: "코드 복사",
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
};

export const englishMessages: LanguageMessages = {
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
    unsupportedType: "This file type is not supported.",
    tooLarge: "The file is larger than allowed.",
    keepExisting: (message, count) =>
      `${message} Keeping ${count} existing file${count === 1 ? "" : "s"}.`,
    dropHint: "Release to upload the files.",
    selectedFiles: "Selected files",
    remove: (name) => `Remove ${name}`,
  },
  pagination: {
    navigation: "Pagination",
    previous: "Previous",
    next: "Next",
    page: (page) => `Page ${page}`,
  },
  tabs: {
    close: (label) => `Close ${label} tab`,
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
    copy: "Copy code",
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
};
