import * as React from "react";
import {
  koreanMessages,
  type LocaleMessages,
  type PartialLocaleMessages,
} from "./messages";

/** Text that every screen may need. */
export type SharedMessages = typeof koreanMessages;
/** Large components keep their built-in text themselves, so other screens do not download it. */
export type SeparateGroup = Exclude<keyof LocaleMessages, keyof SharedMessages>;
export type GroupMessages<Group extends SeparateGroup> = Required<NonNullable<LocaleMessages[Group]>>;

export interface LocaleValue {
  locale: string;
  messages: SharedMessages;
  /** What apps changed in the groups of large components. */
  overrides: Pick<PartialLocaleMessages, SeparateGroup>;
}

export const LocaleContext = React.createContext<LocaleValue>({
  locale: "ko",
  messages: koreanMessages,
  overrides: {},
});

/** Languages without built-in text keep the Korean text until `messages` supplies it. */
export const languageOf = (locale: string) => locale.toLowerCase().split(/[-_]/)[0];

/**
 * A partial dictionary can contain explicit undefined values. Those entries keep the
 * inherited translations, including formatter functions.
 */
export function mergeGroup<T extends object>(base: T, overrides: Partial<T> | undefined): T {
  if (!overrides) return base;
  const entries = Object.entries(overrides).filter(([, value]) => value !== undefined);
  return { ...base, ...Object.fromEntries(entries) };
}

export const resolveGroup = <Group extends SeparateGroup>(
  { locale, overrides }: LocaleValue,
  group: Group,
  korean: GroupMessages<Group>,
  english: GroupMessages<Group>
): GroupMessages<Group> =>
  mergeGroup(
    languageOf(locale) === "en" ? english : korean,
    overrides[group] as Partial<GroupMessages<Group>> | undefined
  );

/** Text of a large component, which passes its own built-in text. */
export function useGroupMessages<Group extends SeparateGroup>(
  group: Group,
  korean: GroupMessages<Group>,
  english: GroupMessages<Group>
): GroupMessages<Group> {
  const value = React.useContext(LocaleContext);
  return React.useMemo(() => resolveGroup(value, group, korean, english), [value, group, korean, english]);
}
