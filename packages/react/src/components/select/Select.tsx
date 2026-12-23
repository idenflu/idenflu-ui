import { useInheritedControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { RequiredMark } from "../../shared/RequiredMark";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import type { LabelPositionProps } from "../../shared/field-types";
import { type Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { useFormReset } from "../../shared/use-form-reset";
import { useSearchText } from "../../shared/use-search-text";
import { useOutsidePress } from "../../shared/use-outside-press";
import { InlineSelectTags } from "./InlineSelectTags";
import { useEscapeLayer } from "../../shared/escape-layer";
import { PopupLayer } from "../../shared/PopupLayer";
import { inertProps } from "../../shared/inert";
import { clampPopupPosition, popupViewport } from "../../shared/popup-position";
import { Checkbox } from "../selection";
import { Button } from "../button/Button";
import { CheckIcon, KeyboardArrowDownIcon, XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";
import { NativeSelect } from "./NativeSelect";

const selectClasses = cva("idsControl idsSelect-root", {
  variants: {
    search: { true: "idsSelect-search" },
    open: { true: "idsSelect-open" },
    variant: { default: null, fill: "idsSelect-fill" },
  },
});

/** Values must be unique and stable; option icons are decorative. */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  description?: string;
  icon?: React.ReactNode;
}

/** The list owns focus and selection. Render only the non-interactive content of a row. */
export interface SelectOptionState {
  selected: boolean;
  active: boolean;
  disabled: boolean;
}

/**
 * Classes added to Select's inner elements after the package classes.
 * className targets the outer field, like every field. Select has no native
 * input, so trigger takes the place of the input key.
 */
export interface SelectClassNames {
  /** Visible label element. */
  label?: string;
  /** Visible input box: the trigger button, the SearchSelect search group or the inline tag box. */
  trigger?: string;
  /** Option list popup, including the read-only list of all inline tags. */
  popup?: string;
  /** Each option in the list. */
  option?: string;
  /** helperText message below the field. */
  helperText?: string;
  /** error or required message below the field. */
  error?: string;
}

interface SelectShared<Option extends SelectOption = SelectOption>
  extends FocusWithinProps, LabelPositionProps {
  options: readonly Option[];
  /** Replaces an option's content. Include its label in the non-interactive content for screen readers. */
  renderOption?: (option: Option, state: SelectOptionState) => React.ReactNode;
  /** Displays each selected option in the field or tag. SearchSelect keeps the actual input for editing. */
  renderValue?: (option: Option) => React.ReactNode;
  label: string;
  /** Keep the label accessible while hiding it visually. */
  hideLabel?: boolean;
  /**
   * 트리거 버튼이나 SearchSelect 검색 입력의 id이며 라벨과 설명을 연결하는 기준입니다.
   * @defaultValue 자동 생성
   */
  id?: string;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  /** Added to the outer field that holds the label, selection area and messages. */
  className?: string;
  /** Classes for inner elements. Supported keys: label, trigger, popup, option, helperText, error. */
  classNames?: SelectClassNames;
  size?: Size;
  required?: boolean;
  /** Content of the mark beside a required label. Overrides LocaleProvider requiredMark; false or null hides it. Visual only: required still decides validation. Defaults to the LocaleProvider mark, then the field.required text. */
  requiredMark?: React.ReactNode;
  helperText?: React.ReactNode;
  error?: React.ReactNode;
  /** Decorative icon shown before the value or placeholder. */
  prefixIcon?: React.ReactNode;
  /** Show checkboxes instead of a check icon on selected options. Defaults to true only in MultiSelect. */
  checkbox?: boolean;
  /** The list opens in the top layer by default. Use absolute to position it within the field. */
  popupStrategy?: "absolute" | "fixed";
  /** Input area style. fill uses a filled background with a transparent border until hover or focus. The popup search, list and options keep their style. Defaults to "default". */
  variant?: "default" | "fill";
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}

export interface SelectProps<Option extends SelectOption = SelectOption> extends SelectShared<Option> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Show a button in the field that resets the selection to ''. Hidden while empty, disabled or read-only. Clearing the search text keeps the selection. Defaults to false. */
  clearable?: boolean;
}

/**
 * Search shared by SearchSelect and searchable MultiSelect. The app owns requests,
 * cancellation and response order; the field reports the search text, shows the
 * results it receives with their status and offers a retry.
 */
interface SelectSearch<Option extends SelectOption = SelectOption> {
  /** local filters options by label. server shows options as given, for results the app fetched for the search text. Defaults to "local". */
  searchMode?: "local" | "server";
  /** Called with the search text whenever it changes, including '' when closing the list or resetting the form clears it. Never changes the selection. */
  onQueryChange?: (query: string) => void;
  /** Status of the results for the current search text. While loading or after an error the list shows only the status, so no option can be chosen. Defaults to "success". */
  searchStatus?: "success" | "loading" | "error";
  /** With searchStatus "error", show a retry action in the list. Called with the current search text, which stays in the field. */
  onRetry?: (query: string) => void;
  /** Saved labels and icons for server selections outside the results. A changed disabled flag updates availability, but a label alone cannot re-enable a selection. */
  selectedOptions?: readonly Option[];
}

export interface SearchSelectProps<Option extends SelectOption = SelectOption>
  extends SelectProps<Option>, SelectSearch<Option> {}

export interface MultiSelectProps<Option extends SelectOption = SelectOption>
  extends SelectShared<Option>, SelectSearch<Option> {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  searchable?: boolean;
  presentation?: "default" | "inline";
  /** Show a button that clears every selected value. Defaults to false. */
  clearable?: boolean;
  /** With searchable, show an action that selects every enabled option matching the search, or deselects them when all are selected. An empty search targets every enabled option. Defaults to false. */
  showSelectAll?: boolean;
  /** Summarize additional labels as a count. Positive integers only; ignored for inline tags. */
  maxVisibleLabels?: number;
  /** Fit inline tags to the available width, optionally limiting their number. Zero shows only the count. */
  maxVisibleTags?: number | "responsive";
}

interface SelectCoreProps extends SelectShared, SelectSearch {
  selected: readonly string[];
  onSelect: (value: string) => void;
  onReset: () => void;
  multiple?: boolean;
  searchable?: boolean;
  presentation?: "default" | "inline";
  clearable?: boolean;
  maxVisibleLabels?: number;
  maxVisibleTags?: number | "responsive";
  showSelectAll?: boolean;
  onClear?: () => void;
  /** Replaces the whole multiple selection in one change. */
  onSelectMany?: (values: readonly string[]) => void;
  buttonRef?: React.ForwardedRef<HTMLButtonElement>;
  inputRef?: React.ForwardedRef<HTMLInputElement>;
}

const SelectCore = ({
  options,
  renderOption,
  renderValue,
  label,
  hideLabel = false,
  labelPosition = "top",
  id: idProp,
  name,
  disabled,
  readOnly,
  placeholder: placeholderProp,
  className,
  classNames,
  size: sizeProp,
  required,
  requiredMark,
  helperText,
  error,
  prefixIcon,
  popupStrategy,
  selected,
  onSelect,
  onReset,
  multiple,
  checkbox = multiple ?? false,
  searchable,
  presentation = "default",
  clearable = false,
  maxVisibleLabels,
  maxVisibleTags = "responsive",
  showSelectAll = false,
  onClear,
  onSelectMany,
  variant,
  searchMode = "local",
  onQueryChange,
  searchStatus = "success",
  onRetry,
  selectedOptions: knownOptions,
  buttonRef,
  inputRef,
  onFocus,
  onBlur,
  ...rest
}: SelectCoreProps) => {
  const size = useInheritedControlSize(sizeProp);
  const text = useLocale().messages.select;
  const placeholder = placeholderProp ?? text.placeholder;
  const generatedId = React.useId();
  const id = idProp ?? generatedId;
  const triggerId = idProp ?? `${id}-trigger`;
  const forwarded = dataAttributes(rest);
  const visit = focusWithin({ onFocus, onBlur });
  const labelLeft = labelPosition === "left" && !hideLabel;
  const root = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(buttonRef, () => trigger.current!, [
    presentation,
    searchable,
    multiple,
  ]);
  React.useImperativeHandle(inputRef, () => search.current!, [
    searchable,
    multiple,
  ]);
  const popupElement = React.useRef<HTMLDivElement>(null);
  const popupOptions = React.useRef<HTMLUListElement>(null);
  const control = React.useRef<HTMLDivElement>(null);
  const valuesPopup = React.useRef<HTMLDivElement>(null);
  const valuesList = React.useRef<HTMLUListElement>(null);
  const [open, setOpen] = React.useState(false);
  const [valuesOpen, setValuesOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const searchText = useSearchText(query);
  const [active, setActive] = React.useState<string | null>(null);
  const [attempted, setAttempted] = React.useState(false);
  // Counts clear-button activations so the commit that applies one can restore focus.
  const [clearRequest, setClearRequest] = React.useState(0);
  // Set while focus returns to the SearchSelect input after clearing, which must not open the list.
  const quietFocus = React.useRef(false);
  // The search text last reported to onQueryChange, so each change is reported once.
  const reportedQuery = React.useRef("");
  const changeQuery = (next: string) => {
    setQuery(next);
    searchText.release();
    if (reportedQuery.current === next) return;
    reportedQuery.current = next;
    onQueryChange?.(next);
  };
  // Server results replace options on every search, so a selection may be missing from them.
  const server = Boolean(searchable) && searchMode === "server";
  const status = searchable ? searchStatus : "success";
  // Results that do not belong to the current search text can neither be shown nor chosen.
  const resultsPending = status !== "success";
  const retryAvailable =
    status === "error" && Boolean(onRetry) && !disabled && !readOnly;
  // The option last shown for each selected value. Its disabled flag is the
  // latest availability: only a successful result, the user's choice or a
  // change in saved availability updates it, so a value missing from the results or
  // stale options shown while loading or after an error never re-enables it.
  // Saved values stay after deselection because form reset can bring them back.
  const remembered = React.useRef(new Map<string, SelectOption>());
  // The disabled flag of each saved option as last applied.
  const savedDisabled = React.useRef(new Set<string>());
  const remember = (items: readonly SelectOption[]) => {
    if (server) for (const item of items) remembered.current.set(item.value, item);
  };
  // A bulk selection may contain every option. Look up each value once per row.
  const selectedSet = new Set(selected);
  const selectedOptions: SelectOption[] = [];
  // A server value without a record has no app-specific fields. Never pass
  // this temporary label to a typed renderer or cache it as a real option.
  let unresolved: Set<string> | undefined;
  const savedByValue = new Map<string, SelectOption>();
  if (server) {
    // Index once per result set, even when every row is selected.
    const current = new Map<string, SelectOption>();
    for (const option of knownOptions ?? []) savedByValue.set(option.value, option);
    for (const option of options)
      if (selectedSet.has(option.value)) current.set(option.value, option);
    for (const value of selectedSet) {
      if (value === "") continue;
      const saved = savedByValue.get(value);
      const memory = remembered.current.get(value);
      // Labels: the current results take precedence over the saved and remembered options.
      const shown = current.get(value) ?? saved ?? memory;
      if (!shown) {
        (unresolved ??= new Set()).add(value);
        selectedOptions.push({ value, label: value });
        continue;
      }
      // A saved option that newly arrives disabled, or whose flag the app flips, is new
      // information. One that arrives with only a label keeps what is already known.
      const savedChange =
        saved !== undefined && savedDisabled.current.has(value) !== Boolean(saved.disabled);
      const result = status === "success" ? current.get(value) : undefined;
      const availability = result ?? (savedChange ? saved : memory) ?? saved;
      const unavailable = Boolean(availability?.disabled);
      selectedOptions.push(
        Boolean(shown.disabled) === unavailable ? shown : { ...shown, disabled: unavailable }
      );
    }
  } else {
    for (const option of options)
      if (selectedSet.has(option.value)) selectedOptions.push(option);
  }
  useClientLayoutEffect(() => {
    const memory = remembered.current,
      seen = savedDisabled.current;
    if (!server) {
      memory.clear();
      seen.clear();
      return;
    }
    for (const value of [...memory.keys()])
      if (!selectedSet.has(value) && !savedByValue.has(value)) memory.delete(value);
    for (const value of seen)
      if (!savedByValue.has(value)) seen.delete(value);
    // Keep labels provided with saved values even if the parent later drops that list.
    for (const option of selectedOptions) {
      if (unresolved?.has(option.value)) continue;
      memory.set(option.value, option);
      if (savedByValue.get(option.value)?.disabled) seen.add(option.value);
      else seen.delete(option.value);
    }
  });
  // Values shown as selected that the form cannot submit. A disabled field submits nothing.
  const unavailableOptions = disabled
    ? []
    : selectedOptions.filter((option) => option.value !== "" && option.disabled);
  const selectedLabels = selectedOptions.map((option) => option.label);
  const labelLimit =
    maxVisibleLabels !== undefined &&
    Number.isInteger(maxVisibleLabels) &&
    maxVisibleLabels > 0
      ? maxVisibleLabels
      : Infinity;
  const searchInput = searchable && !multiple;
  const inline = multiple && presentation === "inline";
  const summarized = multiple && !inline && selectedOptions.length > labelLimit;
  const shownOptions = summarized
    ? selectedOptions.slice(0, labelLimit)
    : selectedOptions;
  // Reuse the same content for visible tags, their width measurements and the read-only list.
  const customValues =
    renderValue && !(searchInput && open)
      ? shownOptions.map((option) =>
          unresolved?.has(option.value) ? null : renderValue(option)
        )
      : undefined;
  // Null while nothing is selected, so the field shows its placeholder in the muted color.
  const renderDisplayValue = () => {
    if (!selectedOptions.length) return null;
    const labels = customValues
      ? shownOptions.map((option, index) => (
          <React.Fragment key={option.value}>
            {index > 0 && ", "}
            {customValues[index] ?? option.label}
          </React.Fragment>
        ))
      : (summarized ? selectedLabels.slice(0, labelLimit) : selectedLabels).join(", ");
    if (!summarized) return labels || null;
    return (
      <span className="idsSelect-valueSummary">
        <span className="idsSelect-summaryLabels">{labels}</span>
        <span className="idsSelect-summaryCount">
          {text.moreSelected(selectedLabels.length - labelLimit)}
        </span>
      </span>
    );
  };
  const displayValue = renderDisplayValue();
  const validSelected = selectedOptions
    .filter((option) => option.value !== "" && !option.disabled)
    .map((option) => option.value);
  const requiredInvalid = Boolean(
    attempted && required && !readOnly && !validSelected.length
  );
  const externalError = hasFieldError(error);
  // Shown as soon as a selection becomes unavailable, not only after submitting.
  const unavailableMessage = unavailableOptions.length
    ? text.unavailableSelected(unavailableOptions.map((option) => option.label))
    : null;
  const message = externalError
    ? error
    : requiredInvalid
    ? unavailableMessage
      ? `${text.required} ${unavailableMessage}`
      : text.required
    : unavailableMessage;
  const invalid =
    message != null ||
    rest["aria-invalid"] === true ||
    rest["aria-invalid"] === "true";
  const describedBy =
    [
      rest["aria-describedby"],
      helperText != null && `${id}-help`,
      message != null && `${id}-error`,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  // Server results already match the search text, such as an employee number missing from the label.
  const filter = searchable && !server && searchText.text.toLocaleLowerCase();
  // The first enabled option whose label matches typed text. Server results are not known yet.
  const localMatch = (next: string) =>
    server
      ? null
      : options.find(
          (option) =>
            !option.disabled &&
            option.label.toLocaleLowerCase().includes(next.toLocaleLowerCase())
        )?.value ?? null;
  const typeQuery = (event: React.ChangeEvent<HTMLInputElement>) => {
    changeQuery(event.target.value);
    // Results kept during a composition keep their active option too.
    const next = searchText.read(event);
    if (server || next !== searchText.text) setActive(localMatch(next));
  };
  const endComposition = (event: React.CompositionEvent<HTMLInputElement>) => {
    const { value } = event.currentTarget;
    if (!open || value === searchText.text) return;
    searchText.release();
    setActive(localMatch(value));
  };
  const visible = resultsPending
    ? []
    : filter
    ? options.filter((option) => option.label.toLocaleLowerCase().includes(filter))
    : options;
  const enabled = visible.filter((option) => !option.disabled);
  // New server results arrive without a keyboard position; start from the first enabled result.
  const activeValue =
    server && !enabled.some((option) => option.value === active)
      ? enabled[0]?.value ?? null
      : active;
  // The bulk action covers enabled options matching the search among those provided, never unloaded data.
  const bulkAvailable = Boolean(
    multiple && searchable && showSelectAll && onSelectMany
  );
  const bulkValues = bulkAvailable
    ? enabled.map((option) => option.value).filter(Boolean)
    : [];
  const bulkDeselect =
    bulkValues.length > 0 &&
    bulkValues.every((value) => selectedSet.has(value));
  const applyBulk = () => {
    if (disabled || readOnly || !onSelectMany || !bulkValues.length) return;
    const next = new Set(selectedSet);
    for (const value of bulkValues) {
      if (bulkDeselect) next.delete(value);
      else next.add(value);
    }
    if (!bulkDeselect) remember(enabled);
    onSelectMany([...next]);
  };
  // Single selection hides its clear button when nothing visible is selected.
  const canClear =
    !disabled &&
    !readOnly &&
    (multiple ? selected.length > 0 : selectedOptions.length > 0);
  const clearSelection = () => {
    if (!canClear || !onClear) return;
    setClearRequest((count) => count + 1);
    onClear();
  };
  useClientLayoutEffect(() => {
    const field = root.current;
    if (!clearRequest || selected.length || !field) return;
    // The clear button is now disabled or hidden. Replace only the focus it loses,
    // never focus the user or the parent already moved elsewhere.
    const owner = field.ownerDocument,
      focused = owner.activeElement;
    if (focused && focused !== owner.body && !field.contains(focused)) return;
    if (searchInput) {
      quietFocus.current = true;
      search.current?.focus();
      quietFocus.current = false;
    } else (open && searchable ? search : trigger).current?.focus();
  }, [clearRequest]);
  useFormReset(root, () => {
    onReset();
    setOpen(false);
    setValuesOpen(false);
    changeQuery("");
    setActive(null);
    setAttempted(false);
  });

  useClientLayoutEffect(() => {
    const popup = popupElement.current,
      anchor = root.current,
      win = popup?.ownerDocument.defaultView;
    if (!open || popupStrategy !== "absolute" || !popup || !anchor || !win) return;
    const update = () => {
      // Measure from the stylesheet position so a wider list can shift back inside the viewport.
      popup.style.left = "";
      const bounds = popup.getBoundingClientRect(),
        anchorBounds = anchor.getBoundingClientRect();
      if (!bounds.width) return;
      const rtl = win.getComputedStyle(anchor).direction === "rtl";
      const viewport = popupViewport(popup, win);
      const left = clampPopupPosition(
        rtl ? anchorBounds.right - bounds.width : anchorBounds.left,
        viewport.left,
        viewport.right,
        bounds.width
      );
      const scale = popup.offsetWidth ? bounds.width / popup.offsetWidth : 1;
      if (Math.abs(left - bounds.left) >= 0.5)
        popup.style.left = `${(left - bounds.left) / (scale || 1)}px`;
    };
    update();
    win.addEventListener("resize", update);
    return () => {
      win.removeEventListener("resize", update);
      popup.style.left = "";
    };
  }, [open, popupStrategy, options, query, visible.length, status]);

  useOutsidePress(open, root, "pointerdown", () => {
    setOpen(false);
    changeQuery("");
  });
  React.useEffect(() => {
    if (disabled || readOnly) {
      if (
        readOnly &&
        open &&
        popupElement.current?.contains(
          popupElement.current.ownerDocument.activeElement
        )
      )
        trigger.current?.focus();
      setOpen(false);
      changeQuery("");
      setActive(null);
      setAttempted(false);
    }
  }, [disabled, readOnly]);
  React.useEffect(() => {
    if (open && multiple && searchable)
      search.current?.focus({ preventScroll: true });
  }, [open, multiple, searchable]);
  const openMenu = () => {
    if (disabled || readOnly) return;
    setOpen(true);
    setActive(
      enabled.find((option) => selectedSet.has(option.value))?.value ??
        enabled[0]?.value ??
        null
    );
  };
  // Focus that returns to the SearchSelect input must not reopen the list or clear its text.
  const focusSearchQuietly = () => {
    quietFocus.current = true;
    search.current?.focus();
    quietFocus.current = false;
  };
  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    changeQuery("");
    if (!restoreFocus) return;
    if (searchInput) focusSearchQuietly();
    else trigger.current?.focus();
  };
  const focusInlineControl = () => {
    if (open && searchable) search.current?.focus();
    else trigger.current?.focus();
  };
  const openInlineMenu = () => {
    if (disabled || readOnly) return;
    focusInlineControl();
    if (!open) openMenu();
  };
  useEscapeLayer(open, root, () => closeMenu(true));
  // Read-only inline tags list every selected value from the count without changing them.
  const valuesAvailable = Boolean(inline && readOnly && !disabled);
  const showValues = valuesOpen && valuesAvailable;
  const valuesId = `${id}-values`;
  const closeValues = (restoreFocus = false) => {
    setValuesOpen(false);
    if (restoreFocus)
      root.current?.querySelector<HTMLButtonElement>("button.idsSelect-more")?.focus();
  };
  useEscapeLayer(showValues, valuesPopup, () => closeValues(true));
  React.useEffect(() => {
    if (!valuesAvailable) setValuesOpen(false);
  }, [valuesAvailable]);
  React.useEffect(() => {
    const owner = root.current?.ownerDocument;
    if (!showValues || !owner) return;
    const dismiss = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setValuesOpen(false);
    };
    owner.addEventListener("pointerdown", dismiss);
    owner.addEventListener("focusin", dismiss);
    return () => {
      owner.removeEventListener("pointerdown", dismiss);
      owner.removeEventListener("focusin", dismiss);
    };
  }, [showValues]);
  const move = (delta: number) => {
    if (!enabled.length) {
      setActive(null);
      return;
    }
    const index = enabled.findIndex((option) => option.value === activeValue);
    setActive(
      enabled[
        index < 0
          ? delta > 0
            ? 0
            : enabled.length - 1
          : (index + delta + enabled.length) % enabled.length
      ].value
    );
  };
  const selectOption = (value: string) => {
    const option = options.find((item) => item.value === value);
    if (readOnly || resultsPending || !option || option.disabled) return;
    remember([option]);
    onSelect(value);
    if (!multiple) closeMenu(true);
  };
  const retry = () => {
    if (!retryAvailable || !onRetry) return;
    // The retry action leaves with the error, so focus stays in the search with its text.
    if (search.current?.ownerDocument.activeElement !== search.current)
      focusSearchQuietly();
    onRetry(query);
  };
  // Tab from the popup search reaches the search clear and bulk buttons before leaving the list.
  const popupActionAfterSearch =
    bulkAvailable && (query !== "" || bulkValues.length > 0);
  const closeOnTabOut = (event: React.KeyboardEvent, last: boolean) => {
    if (event.key === "Tab" && !event.shiftKey && last) {
      setOpen(false);
      changeQuery("");
    }
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (readOnly) return;
    if (event.key === "Tab") {
      // The retry action follows the search, after the search clear and bulk buttons.
      if (
        !event.shiftKey &&
        open &&
        event.currentTarget === search.current &&
        ((multiple && popupActionAfterSearch) || retryAvailable)
      )
        return;
      setOpen(false);
      changeQuery("");
      return;
    }
    // Keys pressed while an input method composes text, including Safari's Enter
    // that ends the composition (keyCode 229), belong to the input method.
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
      return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) openMenu();
      else move(event.key === "ArrowDown" ? 1 : -1);
    } else if (
      open &&
      (event.key === "Home" || event.key === "End") &&
      !(event.target instanceof HTMLInputElement)
    ) {
      event.preventDefault();
      setActive(
        (event.key === "Home" ? enabled[0] : enabled[enabled.length - 1])
          ?.value ?? null
      );
    } else if (
      open &&
      event.key === "Enter" &&
      retryAvailable &&
      event.currentTarget === search.current
    ) {
      // A failed search has no options, so Enter in its search repeats the request.
      event.preventDefault();
      retry();
    } else if (
      open &&
      (event.key === "Enter" ||
        (event.key === " " && !(event.target instanceof HTMLInputElement)))
    ) {
      event.preventDefault();
      if (activeValue) selectOption(activeValue);
    }
  };
  const activeIndex = visible.findIndex((option) => option.value === activeValue);
  const listId = `${id}-list`;
  const prefix =
    prefixIcon != null ? (
      <span
        className={searchInput ? "idsField-prefix idsSelect-prefixIcon" : "idsSelect-prefixIcon"}
        aria-hidden="true"
        onClick={() => {
          if (disabled) return;
          if (searchInput) search.current?.focus();
        }}
      >
        {prefixIcon}
      </span>
    ) : null;
  React.useEffect(() => {
    const list = popupOptions.current;
    if (!open || !list || activeIndex < 0) return;
    const option = list.ownerDocument.getElementById(`${id}-option-${activeIndex}`);
    if (!option) return;
    const listBounds = list.getBoundingClientRect();
    const optionBounds = option.getBoundingClientRect();
    if (optionBounds.top < listBounds.top)
      list.scrollTop += optionBounds.top - listBounds.top;
    else if (optionBounds.bottom > listBounds.bottom)
      list.scrollTop += optionBounds.bottom - listBounds.bottom;
  }, [open, activeIndex, id]);
  // Select places it over the trigger, which cannot hold a button; SearchSelect ends its search group with it.
  const valueClear =
    clearable && !multiple ? (
      <button
        type="button"
        tabIndex={0}
        className="idsField-action idsSelect-valueClear"
        aria-label={text.clearSelection(label)}
        hidden={!canClear}
        onClick={clearSelection}
      >
        <XIcon className="idsSelect-clearIcon" />
      </button>
    ) : null;
  const triggerClass = classNames?.trigger ? ` ${classNames.trigger}` : "";
  const popupClass = classNames?.popup ? ` ${classNames.popup}` : "";
  const optionClass = classNames?.option ? ` ${classNames.option}` : "";
  // Only a search that succeeded without results is reported as empty.
  const listStatus =
    status === "loading"
      ? text.searching
      : status === "error"
      ? text.searchFailed
      : visible.length
      ? null
      : server && !query.trim()
      ? text.searchPrompt
      : text.noResults;
  const popup = (
    <PopupLayer
      open={open}
      anchorRef={searchInput || inline ? control : trigger}
      popupRef={popupElement}
      scrollAreaRef={popupOptions}
      matchAnchorWidth
      onAnchorHidden={closeMenu}
      strategy={popupStrategy}
      className={`idsSelect-popup${popupClass}`}
      data-popup-strategy={popupStrategy === "fixed" ? "fixed" : undefined}
      onMouseDown={(event) => {
        // A pointer press keeps focus where it is, so the search keeps its text and the
        // field does not lose focus to a message or the space around the options.
        if (!(event.target as Element).closest("input")) event.preventDefault();
      }}
    >
      {multiple && searchable && (
        <div className="idsField-group idsSelect-popupSearch">
          <input
            ref={search}
            className="idsField-input idsSelect-popupInput"
            type="search"
            role="combobox"
            aria-label={text.search(label)}
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={
              open && activeIndex >= 0
                ? `${id}-option-${activeIndex}`
                : undefined
            }
            value={query}
            onChange={typeQuery}
            onCompositionEnd={endComposition}
            onKeyDown={onKeyDown}
          />
          {query && (
            <button
              type="button"
              tabIndex={0}
              className="idsField-action"
              aria-label={text.clearSearch}
              onClick={() => {
                changeQuery("");
                setActive(localMatch(""));
                search.current?.focus();
              }}
              onKeyDown={(event) =>
                closeOnTabOut(
                  event,
                  bulkAvailable && !bulkValues.length && !retryAvailable
                )
              }
            >
              <XIcon className="idsSelect-clearIcon" />
            </button>
          )}
        </div>
      )}
      {bulkAvailable && (
        <button
          type="button"
          tabIndex={0}
          className="idsSelect-bulkAction"
          disabled={!bulkValues.length}
          onClick={applyBulk}
          onKeyDown={(event) => closeOnTabOut(event, !retryAvailable)}
        >
          {(bulkDeselect ? text.deselectResults : text.selectResults)(
            bulkValues.length
          )}
        </button>
      )}
      <ul
        ref={popupOptions}
        id={listId}
        className="idsSelect-options"
        role="listbox"
        aria-label={label}
        hidden={visible.length === 0 && status !== "loading"}
        aria-multiselectable={multiple || undefined}
        aria-busy={status === "loading" || undefined}
      >
        {/* A closed list keeps only its element, so aria-controls resolves without any options. */}
        {open && visible.map((option, index) => {
          const isSelected = selectedSet.has(option.value);
          const isActive = activeValue === option.value;
          const content = renderOption?.(option, {
            selected: isSelected,
            active: isActive,
            disabled: Boolean(option.disabled),
          });
          return (
            <li
              key={option.value}
              id={`${id}-option-${index}`}
              className={`idsSelect-option${optionClass}`}
              data-active={isActive ? "" : undefined}
              role="option"
              aria-selected={isSelected}
              aria-disabled={option.disabled || undefined}
              onMouseMove={() => {
                if (!option.disabled) setActive(option.value);
              }}
              onClick={() => selectOption(option.value)}
            >
              {checkbox ? (
                // Detach the visual checkbox from the enclosing form so a native reset leaves it in sync with aria-selected.
                // inert keeps the native input, which forced colors draw, out of focus and the option's content.
                <Checkbox
                  size="sm"
                  label={null}
                  checked={isSelected}
                  disabled={option.disabled}
                  readOnly
                  tabIndex={-1}
                  aria-hidden="true"
                  {...inertProps}
                  form=""
                  className="idsSelect-optionCheckbox"
                />
              ) : (
                <CheckIcon className="idsSelect-optionCheck" />
              )}
              {content != null ? (
                <span className="idsSelect-optionContent idsSelect-customOption">
                  {content}
                </span>
              ) : (
                <span className="idsSelect-optionContent">
                  {option.icon && (
                    <span className="idsSelect-optionIcon" aria-hidden="true">
                      {option.icon}
                    </span>
                  )}
                  <span className="idsSelect-optionCopy">
                    <span className="idsSelect-optionLabel">{option.label}</span>
                    {option.description && (
                      <span className="idsSelect-optionDescription">
                        {option.description}
                      </span>
                    )}
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {listStatus != null && (
        <p
          className="idsSelect-empty"
          role="status"
          data-status={status === "success" ? undefined : status}
        >
          {listStatus}
        </p>
      )}
      {retryAvailable && (
        <button
          type="button"
          tabIndex={0}
          className="idsSelect-retry"
          onClick={retry}
          onKeyDown={(event) => closeOnTabOut(event, true)}
        >
          {text.retry}
        </button>
      )}
    </PopupLayer>
  );
  return (
    <div
      className={`idsSelect-field${hideLabel ? " idsField-labelHidden" : ""}${
        labelLeft ? " idsField-horizontal idsControl" : ""
      }${className ? ` ${className}` : ""}`}
      data-size={labelLeft ? size ?? "md" : undefined}
    >
      <label
        className={`idsField-label${
          classNames?.label ? ` ${classNames.label}` : ""
        }`}
        htmlFor={triggerId}
      >
        {label}
        {required && !hideLabel && <RequiredMark mark={requiredMark} />}
      </label>
      <div
        ref={root}
        className={selectClasses({
          search: searchInput,
          open,
          variant,
        })}
        data-size={size}
        data-multiselect={multiple ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        {...visit}
      >
        <NativeSelect
          name={name}
          multiple={multiple}
          required={required && !readOnly}
          disabled={disabled}
          value={multiple ? validSelected : validSelected[0] ?? ""}
          controlRef={searchInput ? search : trigger}
          onInvalid={() => setAttempted(true)}
        >
          {!multiple && <option value="">{placeholder}</option>}
          {/* The form needs only the selection, not every option it was chosen from. */}
          {selectedOptions
            .filter((option) => option.value !== "")
            .map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.label}
              </option>
            ))}
        </NativeSelect>
        {searchInput ? (
          <div
            className={`idsField-group idsSelect-searchControl${triggerClass}`}
            ref={control}
          >
            {prefix}
            <input
              {...forwarded}
              id={triggerId}
              ref={search}
              className="idsField-input idsSelect-searchInput"
              role="combobox"
              aria-label={label}
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={
                open && activeIndex >= 0
                  ? `${id}-option-${activeIndex}`
                  : undefined
              }
              aria-required={(required && !readOnly) || undefined}
              aria-readonly={readOnly || undefined}
              aria-describedby={describedBy}
              aria-invalid={invalid || rest["aria-invalid"]}
              disabled={disabled}
              readOnly={readOnly}
              placeholder={placeholder}
              value={open ? query : selectedLabels[0] ?? ""}
              onFocus={() => {
                // Focus returning from the list's own buttons keeps the search text.
                if (quietFocus.current || open) return;
                changeQuery("");
                openMenu();
              }}
              onClick={() => {
                if (!open) openMenu();
              }}
              onChange={(event) => {
                typeQuery(event);
                setOpen(true);
              }}
              onCompositionEnd={endComposition}
              onKeyDown={onKeyDown}
            />
            {customValues?.[0] != null && (
              <span className="idsSelect-searchValue" aria-hidden="true" {...inertProps}>
                {customValues[0]}
              </span>
            )}
            {valueClear}
          </div>
        ) : inline ? (
          <div
            className={`idsSelect-inlineControl${triggerClass}`}
            ref={control}
            onMouseDown={(event) => {
              // Read-only tags stay selectable text; only editable fields keep focus on the trigger.
              if (
                !disabled &&
                !readOnly &&
                event.button === 0 &&
                !(event.target as Element).closest("button")
              )
                event.preventDefault();
            }}
            onClick={(event) => {
              if (
                disabled ||
                readOnly ||
                (event.target as Element).closest("button, .idsSelect-tag")
              )
                return;
              openInlineMenu();
            }}
          >
            {prefix}
            <InlineSelectTags
              label={label}
              placeholder={placeholder}
              options={selectedOptions}
              customValues={customValues}
              size={size}
              disabled={disabled}
              readOnly={readOnly}
              maxVisibleTags={maxVisibleTags}
              open={open}
              listId={listId}
              valuesOpen={showValues}
              valuesId={valuesAvailable ? valuesId : undefined}
              onValuesOpenChange={setValuesOpen}
              onRemove={(value) => {
                onSelect(value);
                focusInlineControl();
              }}
              onOpen={openInlineMenu}
              onFocusControl={focusInlineControl}
            />
            {clearable && (
              <button
                type="button"
                tabIndex={0}
                className="idsField-action idsSelect-inlineClear"
                aria-label={text.clearAllLabel(label)}
                disabled={!canClear}
                onClick={clearSelection}
              >
                <XIcon className="idsSelect-clearIcon" />
              </button>
            )}
            <button
              {...forwarded}
              id={triggerId}
              ref={trigger}
              type="button"
              tabIndex={0}
              className="idsField-action idsSelect-inlineTrigger"
              role="combobox"
              aria-label={`${label}: ${
                selectedLabels.join(", ") || placeholder
              }`}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={
                open && activeIndex >= 0
                  ? `${id}-option-${activeIndex}`
                  : undefined
              }
              aria-required={(required && !readOnly) || undefined}
              aria-readonly={readOnly || undefined}
              aria-describedby={describedBy}
              aria-invalid={invalid || rest["aria-invalid"]}
              disabled={disabled}
              onClick={() => (open ? closeMenu() : openMenu())}
              onKeyDown={onKeyDown}
            >
              <KeyboardArrowDownIcon className="idsSelect-chevron" />
            </button>
          </div>
        ) : (
          <button
            {...forwarded}
            id={triggerId}
            ref={trigger}
            type="button"
            // Safari focuses a clicked button, here or in the list, only when it has a tabindex.
            tabIndex={0}
            className={`idsSelect-trigger${triggerClass}`}
            role="combobox"
            aria-label={`${label}: ${selectedLabels.join(", ") || placeholder}`}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={
              open && activeIndex >= 0
                ? `${id}-option-${activeIndex}`
                : undefined
            }
            aria-required={(required && !readOnly) || undefined}
            aria-readonly={readOnly || undefined}
            aria-describedby={describedBy}
            aria-invalid={invalid || rest["aria-invalid"]}
            disabled={disabled}
            onClick={() => (open ? closeMenu() : openMenu())}
            onKeyDown={onKeyDown}
          >
            <span data-select-label className="idsSelect-valueContent">
              {prefix}
              {!multiple && customValues?.[0] == null && selectedOptions[0]?.icon && (
                <span className="idsSelect-optionIcon" aria-hidden="true">
                  {selectedOptions[0].icon}
                </span>
              )}
              <span
                className="idsSelect-valueText"
                data-placeholder={displayValue == null ? "" : undefined}
              >
                {displayValue ?? placeholder}
              </span>
            </span>
            <KeyboardArrowDownIcon className="idsSelect-chevron" />
          </button>
        )}
        {!searchable && valueClear}
        {popup}
        {valuesAvailable && (
          <PopupLayer
            open={showValues}
            anchorRef={control}
            popupRef={valuesPopup}
            scrollAreaRef={valuesList}
            matchAnchorWidth
            onAnchorHidden={closeValues}
            strategy={popupStrategy}
            className={`idsSelect-popup idsSelect-valuesPopup${popupClass}`}
            id={valuesId}
            data-popup-strategy={popupStrategy === "fixed" ? "fixed" : undefined}
          >
            {/* Focusable so a long list can scroll from the keyboard; values remain selectable text. */}
            <ul
              ref={valuesList}
              className="idsSelect-values"
              aria-label={text.selectedCount(label, selectedOptions.length)}
              tabIndex={0}
            >
              {selectedOptions.map((option, index) => (
                <li
                  key={option.value}
                  className="idsSelect-value"
                  data-unavailable={option.disabled ? "" : undefined}
                >
                  {customValues?.[index] == null && option.icon && (
                    <span className="idsSelect-optionIcon" aria-hidden="true">
                      {option.icon}
                    </span>
                  )}
                  <span className="idsSelect-valueLabel">{customValues?.[index] ?? option.label}</span>
                </li>
              ))}
            </ul>
          </PopupLayer>
        )}
        {multiple && !inline && clearable && (
          <Button
            variant="ghost"
            color="secondary"
            size={size}
            className="idsSelect-clear"
            tabIndex={0}
            disabled={!canClear}
            onClick={clearSelection}
          >
            {text.clearAll}
          </Button>
        )}
      </div>
      {helperText != null && (
        <p
          id={`${id}-help`}
          className={`idsField-helper${
            classNames?.helperText ? ` ${classNames.helperText}` : ""
          }`}
        >
          {helperText}
        </p>
      )}
      {message != null && (
        <p
          id={`${id}-error`}
          className={`idsField-helper idsField-error${
            classNames?.error ? ` ${classNames.error}` : ""
          }`}
          role={!externalError && requiredInvalid ? "alert" : undefined}
        >
          {message}
        </p>
      )}
    </div>
  );
};

// Restore the option type erased by forwardRef so both renderers infer application fields.
export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  function Select({ value, defaultValue = "", onValueChange, ...props }, ref) {
    const [selected, setSelected, reset] = useValue(
      value,
      defaultValue,
      onValueChange
    );
    return (
      <SelectCore
        {...props}
        buttonRef={ref}
        selected={selected ? [selected] : []}
        onSelect={setSelected}
        onClear={() => setSelected("")}
        onReset={reset}
      />
    );
  }
) as <Option extends SelectOption = SelectOption>(
  props: SelectProps<Option> & React.RefAttributes<HTMLButtonElement>
) => React.ReactElement | null;

export const SearchSelect = React.forwardRef<HTMLInputElement, SearchSelectProps>(
  function SearchSelect(
    { value, defaultValue = "", onValueChange, ...props },
    ref
  ) {
    const [selected, setSelected, reset] = useValue(
      value,
      defaultValue,
      onValueChange
    );
    return (
      <SelectCore
        {...props}
        inputRef={ref}
        searchable
        selected={selected ? [selected] : []}
        onSelect={setSelected}
        onClear={() => setSelected("")}
        onReset={reset}
      />
    );
  }
) as <Option extends SelectOption = SelectOption>(
  props: SearchSelectProps<Option> & React.RefAttributes<HTMLInputElement>
) => React.ReactElement | null;

export const MultiSelect = React.forwardRef<
  HTMLButtonElement,
  MultiSelectProps
>(function MultiSelect(
  { value, defaultValue = [], onValueChange, ...props },
  ref
) {
  const [selected, setSelected, reset] = useValue<readonly string[]>(
    value,
    defaultValue,
    (next) => onValueChange?.([...next])
  );
  return (
    <SelectCore
      {...props}
      buttonRef={ref}
      multiple
      selected={selected}
      onClear={() => setSelected([])}
      onSelectMany={setSelected}
      onSelect={(next) =>
        setSelected(
          selected.includes(next)
            ? selected.filter((item) => item !== next)
            : [...selected, next]
        )
      }
      onReset={reset}
    />
  );
}) as <Option extends SelectOption = SelectOption>(
  props: MultiSelectProps<Option> & React.RefAttributes<HTMLButtonElement>
) => React.ReactElement | null;
