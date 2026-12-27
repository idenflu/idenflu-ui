// Option matching and selection calculations of the Select family. Nothing here reads React
// state or the DOM, so each rule can be checked without mounting a component.
import { searchKey } from "../../shared/search-key";
import type { SelectOption } from "./Select";

export type SelectSearchStatus = "success" | "loading" | "error";

export interface ResolvedSelection {
  /** The options to show as selected. */
  selectedOptions: SelectOption[];
  /**
   * Values without a record. Their temporary label has no application fields, so it is never
   * passed to a typed renderer or cached as a real option.
   */
  unresolved?: Set<string>;
  /** The saved options of a server search by value. */
  savedByValue: Map<string, SelectOption>;
}

/**
 * Finds the option to show for each selected value. The disabled flag of a remembered option is
 * the latest availability: only a successful result, the user's choice or a change in saved
 * availability updates it, so a value missing from the results or stale options shown while
 * loading or after an error never re-enables it.
 */
export function resolveSelection(
  /** Server results replace options on every search, so a selection may be missing from them. */
  server: boolean,
  /** Typed text that names no option is a value too. */
  custom: boolean,
  selected: ReadonlySet<string>,
  options: readonly SelectOption[],
  knownOptions: readonly SelectOption[] | undefined,
  status: SelectSearchStatus,
  /** The option last shown for each selected value of a server search. */
  memory: ReadonlyMap<string, SelectOption>,
  /** The values whose saved option was disabled when it was last applied. */
  savedDisabled: ReadonlySet<string>
): ResolvedSelection {
  const selectedOptions: SelectOption[] = [];
  let unresolved: Set<string> | undefined;
  const savedByValue = new Map<string, SelectOption>();
  const addUnresolved = (value: string) => {
    (unresolved ??= new Set()).add(value);
    selectedOptions.push({ value, label: value });
  };
  if (server) {
    // Index once per result set, even when every row is selected.
    const current = new Map<string, SelectOption>();
    for (const option of knownOptions ?? []) savedByValue.set(option.value, option);
    for (const option of options)
      if (selected.has(option.value)) current.set(option.value, option);
    for (const value of selected) {
      if (value === "") continue;
      const saved = savedByValue.get(value);
      const remembered = memory.get(value);
      // Labels: the current results take precedence over the saved and remembered options.
      const shown = current.get(value) ?? saved ?? remembered;
      if (!shown) {
        addUnresolved(value);
        continue;
      }
      // A saved option that newly arrives disabled, or whose flag the app flips, is new
      // information. One that arrives with only a label keeps what is already known.
      const savedChange =
        saved !== undefined && savedDisabled.has(value) !== Boolean(saved.disabled);
      const result = status === "success" ? current.get(value) : undefined;
      const availability = result ?? (savedChange ? saved : remembered) ?? saved;
      const unavailable = Boolean(availability?.disabled);
      selectedOptions.push(
        Boolean(shown.disabled) === unavailable ? shown : { ...shown, disabled: unavailable }
      );
    }
  } else {
    for (const option of options)
      if (selected.has(option.value)) selectedOptions.push(option);
    if (custom && selectedOptions.length < selected.size) {
      const found = new Set(selectedOptions.map((option) => option.value));
      for (const value of selected)
        if (value !== "" && !found.has(value)) addUnresolved(value);
    }
  }
  return { selectedOptions, unresolved, savedByValue };
}

/** Records a committed selection in the memory of a server search. */
export function updateSelectionMemory(
  memory: Map<string, SelectOption>,
  savedDisabled: Set<string>,
  selected: ReadonlySet<string>,
  { selectedOptions, unresolved, savedByValue }: ResolvedSelection
) {
  // Saved values stay after deselection because form reset can bring them back.
  for (const value of [...memory.keys()])
    if (!selected.has(value) && !savedByValue.has(value)) memory.delete(value);
  for (const value of savedDisabled)
    if (!savedByValue.has(value)) savedDisabled.delete(value);
  // Keep labels provided with saved values even if the parent later drops that list.
  for (const option of selectedOptions) {
    if (unresolved?.has(option.value)) continue;
    memory.set(option.value, option);
    if (savedByValue.get(option.value)?.disabled) savedDisabled.add(option.value);
    else savedDisabled.delete(option.value);
  }
}

/** Items for selected custom values that no option has, so the list can deselect them. */
export function customOptionsOf(
  values: Iterable<string>,
  options: readonly SelectOption[]
): SelectOption[] {
  const missing = new Set(values);
  if (missing.size) for (const option of options) missing.delete(option.value);
  return [...missing].map((value) => ({ value, label: value }));
}

/**
 * The value typed text adds when it names no listed option. Text that differs only in case or
 * spacing, or equals the value of an option, belongs to that option.
 */
export function newCustomValue(typed: string, listed: readonly SelectOption[]) {
  const value = typed.trim();
  if (!value) return null;
  const key = searchKey(value);
  return listed.some((option) => option.value === value || searchKey(option.label) === key)
    ? null
    : value;
}

/**
 * The value an open list starts from. The empty item is a starting position only for an empty
 * field, so Enter pressed right after opening the list never removes a selection.
 */
export function firstValue(
  items: readonly SelectOption[],
  emptyOption: SelectOption | null,
  hasSelection: boolean
) {
  return items.find((option) => option !== emptyOption || !hasSelection)?.value ?? null;
}

/** Whether the label contains the search key, without regard to case or spaces. */
export const matchesSearch = (option: SelectOption, key: string) =>
  searchKey(option.label).includes(key);

/** The listed options that belong in the results of the current search. */
export function searchResults(
  listed: readonly SelectOption[],
  /** The search key of a local search. */
  filter: string | false | undefined,
  /** The query of a server search, whose results already match it. */
  serverQuery: string | false,
  emptyOption: SelectOption | null,
  customOptions: readonly SelectOption[]
) {
  if (filter) return listed.filter((option) => matchesSearch(option, filter));
  if (!serverQuery || !serverQuery.trim()) return listed;
  // The empty item is not a result of the search, and the app does not search custom values.
  const key = searchKey(serverQuery);
  return listed.filter(
    (option) =>
      option !== emptyOption &&
      (!customOptions.includes(option) || matchesSearch(option, key))
  );
}

/** The enabled value a step of the arrow keys reaches, wrapping at either end. */
export function stepValue(
  enabled: readonly SelectOption[],
  current: string | null,
  delta: number
) {
  if (!enabled.length) return null;
  const index = enabled.findIndex((option) => option.value === current);
  return enabled[
    index < 0
      ? delta > 0
        ? 0
        : enabled.length - 1
      : (index + delta + enabled.length) % enabled.length
  ].value;
}

/** The option that text left in a SearchSelect names: by label first, then by value. */
export function optionForText(listed: readonly SelectOption[], text: string) {
  const key = searchKey(text);
  const enabled = listed.filter((option) => !option.disabled);
  return (
    enabled.find((option) => searchKey(option.label) === key) ??
    enabled.find((option) => option.value === text.trim())
  );
}

/** The selection with one value of a multiple selection added or removed. */
export const toggleValue = (selected: readonly string[], value: string) =>
  selected.includes(value)
    ? selected.filter((item) => item !== value)
    : [...selected, value];

/** Whether the bulk action deselects: every one of its values is already selected. */
export const bulkDeselects = (values: readonly string[], selected: ReadonlySet<string>) =>
  values.length > 0 && values.every((value) => selected.has(value));

/** The selection after the bulk action, which keeps values outside it. */
export function applyBulkValues(
  selected: ReadonlySet<string>,
  values: readonly string[],
  deselect: boolean
) {
  const next = new Set(selected);
  for (const value of values) {
    if (deselect) next.delete(value);
    else next.add(value);
  }
  return [...next];
}
