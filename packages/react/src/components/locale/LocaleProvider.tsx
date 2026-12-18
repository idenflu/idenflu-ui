import * as React from "react";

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

export interface LocaleMessages {
  datePicker: DatePickerMessages;
  toast: ToastMessages;
}

/** Any subset of messages. Missing entries keep the inherited or built-in value. */
export type PartialLocaleMessages = {
  [Group in keyof LocaleMessages]?: Partial<LocaleMessages[Group]>;
};

export interface LocaleProviderProps {
  /**
   * BCP 47 tag. "ko" (the default) and "en" have built-in text; other languages
   * format months, weekdays and dates with Intl and keep Korean text until
   * `messages` supplies it.
   */
  locale?: string;
  messages?: PartialLocaleMessages;
  children?: React.ReactNode;
}

const korean: LocaleMessages = {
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
};

const english: {
  datePicker: Omit<DatePickerMessages, "formatMonth" | "formatDay" | "weekdays">;
  toast: ToastMessages;
} = {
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
};

/** Dates are built and formatted in UTC so the server and browser time zones agree. */
function intlDates(locale: string) {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
  const date = (year: number, month: number, day: number) => {
    const value = new Date(Date.UTC(2000, 0, 1, 12));
    value.setUTCFullYear(year, month - 1, day);
    return value;
  };
  const month = format({ year: "numeric", month: "long" }),
    day = format({ year: "numeric", month: "long", day: "numeric" }),
    weekday = format({ weekday: "short" });
  return {
    formatMonth: (year: number, value: number) =>
      month.format(date(year, value, 1)),
    formatDay: (year: number, value: number, number: number) =>
      day.format(date(year, value, number)),
    // 2023-01-01 is a Sunday.
    weekdays: Array.from({ length: 7 }, (_, index) =>
      weekday.format(date(2023, 1, 1 + index))
    ),
  };
}

function builtIn(locale: string): LocaleMessages {
  const language = locale.toLowerCase().split(/[-_]/)[0];
  if (language === "ko") return korean;
  const text = language === "en" ? english : korean;
  return {
    datePicker: { ...text.datePicker, ...intlDates(locale) },
    toast: text.toast,
  };
}

const merge = (
  base: LocaleMessages,
  messages?: PartialLocaleMessages
): LocaleMessages =>
  messages
    ? {
        datePicker: { ...base.datePicker, ...messages.datePicker },
        toast: { ...base.toast, ...messages.toast },
      }
    : base;

const LocaleContext = React.createContext({
  locale: "ko",
  messages: korean,
});

/**
 * Sets the language of built-in labels and date display for its descendants.
 * A nested provider without `locale` keeps the outer language and messages and
 * overrides only what it passes; a nested `locale` starts from that language.
 * Component props such as Toast `dismissLabel` or DatePicker `messages` win.
 */
export function LocaleProvider({
  locale,
  messages,
  children,
}: LocaleProviderProps) {
  const parent = React.useContext(LocaleContext);
  const language = locale ?? parent.locale;
  const value = React.useMemo(
    () => ({
      locale: language,
      messages: merge(
        locale === undefined ? parent.messages : builtIn(language),
        messages
      ),
    }),
    [parent, language, locale === undefined, messages]
  );
  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

/** Current locale and resolved messages. */
export function useLocale(): { locale: string; messages: LocaleMessages } {
  return React.useContext(LocaleContext);
}
