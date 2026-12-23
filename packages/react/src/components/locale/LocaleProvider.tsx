import * as React from "react";

import { RequiredMarkContext } from "../../shared/required-mark-context";
import {
  englishMessages,
  koreanMessages,
  type LocaleMessages,
  type PartialLocaleMessages,
} from "./messages";

export type * from "./messages";

export interface LocaleProviderProps {
  /**
   * BCP 47 tag. "ko" (the default) and "en" have built-in text; other languages
   * format months, weekdays and dates with Intl and keep Korean text until
   * `messages` supplies it.
   */
  locale?: string;
  messages?: PartialLocaleMessages;
  /**
   * Mark shown beside the label of every required field and group below, such as
   * "*" or a decorative icon. A field's own requiredMark wins. false or null
   * hides the mark; undefined keeps the outer provider's mark, then the
   * field.required text. Visual only: keep field.required a readable
   * translation, because CheckboxGroup describes itself with it.
   */
  requiredMark?: React.ReactNode;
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

type ResolvedMessages = typeof koreanMessages;
const groups = Object.keys(koreanMessages) as (keyof LocaleMessages)[];

function builtIn(locale: string): ResolvedMessages {
  const language = locale.toLowerCase().split(/[-_]/)[0];
  if (language === "ko") return koreanMessages;
  // Other languages keep the Korean text until `messages` supplies it.
  const text = language === "en" ? englishMessages : koreanMessages;
  return {
    ...text,
    datePicker: { ...text.datePicker, ...intlDates(locale) },
  };
}

const merge = (
  base: ResolvedMessages,
  messages?: PartialLocaleMessages
): ResolvedMessages => {
  if (!messages) return base;
  // A partial dictionary can contain explicit undefined values. Keep the
  // inherited translations for those entries, including formatter functions.
  const result = { ...base };
  for (const group of groups) {
    const overrides = messages[group];
    if (!overrides) continue;
    const entries = Object.entries(overrides).filter(([, value]) => value !== undefined);
    Object.assign(result, { [group]: { ...base[group], ...Object.fromEntries(entries) } });
  }
  return result;
};

const LocaleContext = React.createContext({
  locale: "ko",
  messages: koreanMessages,
});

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
    <LocaleContext.Provider value={value}>
      <RequiredMarkContext.Provider
        value={requiredMark === undefined ? outerMark : requiredMark}
      >
        {children}
      </RequiredMarkContext.Provider>
    </LocaleContext.Provider>
  );
}

/** Current locale and resolved messages. */
export function useLocale(): { locale: string; messages: ResolvedMessages } {
  return React.useContext(LocaleContext);
}
