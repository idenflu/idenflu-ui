import * as React from "react";

import { RequiredMarkContext } from "../../shared/required-mark-context";
import {
  LocaleContext,
  languageOf,
  mergeGroup,
  type LocaleValue,
  type SeparateGroup,
  type SharedMessages,
} from "./locale-context";
import { englishMessages, koreanMessages, type PartialLocaleMessages } from "./messages";

export type * from "./messages";

export interface LocaleProviderProps {
  /**
   * BCP 47 언어 태그입니다. ko와 en은 문구와 날짜 표시를 모두 제공합니다. 그 밖의 언어는 월,
   * 요일, 날짜만 Intl로 표시하고, 문구는 messages로 전달하지 않으면 한국어를 유지합니다.
   * @defaultValue 상위 LocaleProvider의 값, 없으면 'ko'
   */
  locale?: string;
  /**
   * 바꿀 문구만 그룹별로 전달합니다. 빠진 문구는 같은 언어의 기본 문구나 상위
   * LocaleProvider의 값을 사용합니다.
   * @defaultValue undefined
   */
  messages?: PartialLocaleMessages;
  /**
   * 영역 안의 모든 필수 필드와 선택 묶음의 라벨 옆에 표시할 내용입니다. 필드에 직접 지정한
   * requiredMark가 우선하며 false나 null은 표시를 숨깁니다. 화면 표시만 바꾸므로
   * field.required 문구는 읽을 수 있는 번역으로 유지합니다. CheckboxGroup이 이 문구를
   * 필수 안내로 읽습니다.
   * @defaultValue 상위 LocaleProvider의 값, 없으면 현재 언어의 필수 문구
   */
  requiredMark?: React.ReactNode;
  /** 언어와 문구를 적용할 화면입니다. */
  children?: React.ReactNode;
}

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
    weekday = format({ weekday: "short" }),
    yearOnly = format({ year: "numeric" }),
    // Compact names fit the header and the three-column grid. Grid labels keep the full month.
    monthOnly = format({ month: "short" });
  return {
    formatMonth: (year: number, value: number) =>
      month.format(date(year, value, 1)),
    formatDay: (year: number, value: number, number: number) =>
      day.format(date(year, value, number)),
    // 2023-01-01 is a Sunday.
    weekdays: Array.from({ length: 7 }, (_, index) =>
      weekday.format(date(2023, 1, 1 + index))
    ),
    formatYear: (year: number) => yearOnly.format(date(year, 1, 1)),
    formatMonthName: (value: number) => monthOnly.format(date(2000, value, 1)),
  };
}

function builtIn(locale: string): SharedMessages {
  const language = languageOf(locale);
  if (language === "ko") return koreanMessages;
  // Other languages keep the Korean text until `messages` supplies it.
  const text = language === "en" ? englishMessages : koreanMessages;
  return {
    ...text,
    datePicker: { ...text.datePicker, ...intlDates(locale) },
  };
}

const merge = (base: LocaleValue, changes?: PartialLocaleMessages): LocaleValue => {
  if (!changes) return base;
  const messages = { ...base.messages }, overrides = { ...base.overrides };
  // Enumerate only when merging. A top-level Object.keys call retains the whole
  // dictionary in bundles that never use a translated control or a provider.
  const groups = Object.keys(koreanMessages) as (keyof SharedMessages)[];
  for (const group of groups)
    Object.assign(messages, { [group]: mergeGroup(base.messages[group], changes[group]) });
  // Large components add these to their own text.
  const separate: SeparateGroup[] = ["kanbanBoard", "ganttChart", "transferList", "richTextEditor", "colorPicker", "splitButton", "dataGrid"];
  for (const group of separate)
    if (changes[group])
      Object.assign(overrides, { [group]: mergeGroup(base.overrides[group] ?? {}, changes[group]) });
  return { ...base, messages, overrides };
};

/**
 * Sets the language of built-in labels and date display for its descendants.
 * A nested provider without `locale` keeps the outer language and messages and
 * overrides only what it passes; a nested `locale` starts from that language.
 * `requiredMark` is inherited in both cases.
 * Component props such as Toast `closeLabel` or DatePicker `messages` win.
 */
export function LocaleProvider({
  locale,
  messages,
  requiredMark,
  children,
}: LocaleProviderProps) {
  const parent = React.useContext(LocaleContext);
  const outerMark = React.useContext(RequiredMarkContext);
  const value = React.useMemo(
    () =>
      merge(
        locale === undefined ? parent : { locale, messages: builtIn(locale), overrides: {} },
        messages
      ),
    [parent, locale, messages]
  );
  return (
    <LocaleContext.Provider value={value}>
      <RequiredMarkContext.Provider
        value={requiredMark === undefined ? outerMark : requiredMark}
      >
        {children}
      </RequiredMarkContext.Provider>
    </LocaleContext.Provider>
  );
}

/**
 * Current locale and the text that components share. The package entry exports `useLocale` of
 * use-locale.ts under this name, which adds the text of large components.
 */
export function useLocale(): { locale: string; messages: SharedMessages } {
  return React.useContext(LocaleContext);
}
