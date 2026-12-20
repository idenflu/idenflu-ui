import { useInheritedControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { RequiredMark } from "../../shared/RequiredMark";
import { hasFieldError } from "../../shared/field-error";
import { type Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { useFormReset } from "../../shared/use-form-reset";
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

interface SelectShared {
  options: readonly SelectOption[];
  label: string;
  /** Keep the label accessible while hiding it visually. */
  hideLabel?: boolean;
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
  helperText?: React.ReactNode;
  error?: React.ReactNode;
  /** Decorative icon shown before the value or placeholder. */
  prefixIcon?: React.ReactNode;
  /** Show a checkbox before each option. Set to false to show a check icon for selected options. Defaults to true. */
  checkbox?: boolean;
  /** The list opens in the top layer by default. Use absolute to position it within the field. */
  popupStrategy?: "absolute" | "fixed";
  /** Input area style. fill uses a filled background with a transparent border until hover or focus. The popup search, list and options keep their style. Defaults to "default". */
  variant?: "default" | "fill";
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}

export interface SelectProps extends SelectShared {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Show a button in the field that resets the selection to ''. Hidden while empty, disabled or read-only. Clearing the search text keeps the selection. Defaults to false. */
  clearable?: boolean;
}

export interface MultiSelectProps extends SelectShared {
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

interface SelectCoreProps extends SelectShared {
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
  label,
  hideLabel = false,
  name,
  disabled,
  readOnly,
  placeholder: placeholderProp,
  className,
  classNames,
  size: sizeProp,
  required,
  helperText,
  error,
  prefixIcon,
  checkbox = true,
  popupStrategy,
  selected,
  onSelect,
  onReset,
  multiple,
  searchable,
  presentation = "default",
  clearable = false,
  maxVisibleLabels,
  maxVisibleTags = "responsive",
  showSelectAll = false,
  onClear,
  onSelectMany,
  variant,
  buttonRef,
  inputRef,
  ...aria
}: SelectCoreProps) => {
  const size = useInheritedControlSize(sizeProp);
  const text = useLocale().messages.select;
  const placeholder = placeholderProp ?? text.placeholder;
  const id = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const native = React.useRef<HTMLSelectElement>(null);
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
  const [active, setActive] = React.useState<string | null>(null);
  const [attempted, setAttempted] = React.useState(false);
  // Counts clear-button activations so the commit that applies one can restore focus.
  const [clearRequest, setClearRequest] = React.useState(0);
  // Set while focus returns to the SearchSelect input after clearing, which must not open the list.
  const quietFocus = React.useRef(false);
  // A bulk selection may contain every option. Look up each value once per row.
  const selectedSet = new Set(selected);
  const selectedOptions = options.filter((option) =>
    selectedSet.has(option.value)
  );
  const selectedLabels = selectedOptions.map((option) => option.label);
  const labelLimit =
    maxVisibleLabels !== undefined &&
    Number.isInteger(maxVisibleLabels) &&
    maxVisibleLabels > 0
      ? maxVisibleLabels
      : Infinity;
  const displayValue =
    multiple && selectedLabels.length > labelLimit ? (
      <span className="idsSelect-valueSummary">
        <span className="idsSelect-summaryLabels">
          {selectedLabels.slice(0, labelLimit).join(", ")}
        </span>
        <span className="idsSelect-summaryCount">
          {text.moreSelected(selectedLabels.length - labelLimit)}
        </span>
      </span>
    ) : (
      selectedLabels.join(", ")
    );
  const validSelected = selectedOptions
    .filter((option) => option.value !== "" && !option.disabled)
    .map((option) => option.value);
  useClientLayoutEffect(() => {
    // A user-triggered native reset can run after reset listeners and React updates.
    // Keep its defaults aligned with the committed selection so it cannot overwrite
    // React's value with a stale placeholder after those updates have finished.
    const values = new Set(multiple ? validSelected : [validSelected[0] ?? ""]);
    for (const option of native.current?.options ?? []) {
      const isSelected = values.has(option.value);
      if (option.defaultSelected !== isSelected)
        option.defaultSelected = isSelected;
    }
  });
  const requiredInvalid = Boolean(
    attempted && required && !readOnly && !validSelected.length
  );
  const externalError = hasFieldError(error);
  const message = externalError
    ? error
    : requiredInvalid
    ? text.required
    : null;
  const invalid =
    message != null ||
    aria["aria-invalid"] === true ||
    aria["aria-invalid"] === "true";
  const describedBy =
    [
      aria["aria-describedby"],
      helperText != null && `${id}-help`,
      message != null && `${id}-error`,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const filter = searchable && query.toLocaleLowerCase();
  const visible = filter
    ? options.filter((option) => option.label.toLocaleLowerCase().includes(filter))
    : options;
  const enabled = visible.filter((option) => !option.disabled);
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
    if (searchable && !multiple) {
      quietFocus.current = true;
      search.current?.focus();
      quietFocus.current = false;
    } else (open && searchable ? search : trigger).current?.focus();
  }, [clearRequest]);
  useFormReset(root, () => {
    onReset();
    setOpen(false);
    setValuesOpen(false);
    setQuery("");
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
  }, [open, popupStrategy, options, query, visible.length]);

  useOutsidePress(open, root, "pointerdown", () => {
    setOpen(false);
    setQuery("");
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
      setQuery("");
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
  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    if (restoreFocus)
      (searchable && !multiple ? search : trigger).current?.focus();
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
  const valuesAvailable = Boolean(
    multiple && presentation === "inline" && readOnly && !disabled
  );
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
    const index = enabled.findIndex((option) => option.value === active);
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
    if (readOnly || !option || option.disabled) return;
    onSelect(value);
    if (!multiple) closeMenu(true);
  };
  // Tab from the popup search reaches the search clear and bulk buttons before leaving the list.
  const popupActionAfterSearch =
    bulkAvailable && (query !== "" || bulkValues.length > 0);
  const closeOnTabOut = (event: React.KeyboardEvent, last: boolean) => {
    if (event.key === "Tab" && !event.shiftKey && last) {
      setOpen(false);
      setQuery("");
    }
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (readOnly) return;
    if (event.key === "Tab") {
      if (
        !event.shiftKey &&
        multiple &&
        event.currentTarget === search.current &&
        popupActionAfterSearch
      )
        return;
      setOpen(false);
      setQuery("");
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
      (event.key === "Enter" ||
        (event.key === " " && !(event.target instanceof HTMLInputElement)))
    ) {
      event.preventDefault();
      if (active) selectOption(active);
    }
  };
  const activeIndex = options.findIndex(
    (option) => option.value === active && visible.includes(option)
  );
  const listId = `${id}-list`;
  const prefix =
    prefixIcon != null ? (
      <span
        className={searchable && !multiple ? "idsField-prefix idsSelect-prefixIcon" : "idsSelect-prefixIcon"}
        aria-hidden="true"
        onClick={() => {
          if (disabled) return;
          if (searchable && !multiple) search.current?.focus();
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
  const popup = (
    <PopupLayer
      open={open}
      anchorRef={(searchable && !multiple) || presentation === "inline" ? control : trigger}
      popupRef={popupElement}
      scrollAreaRef={popupOptions}
      matchAnchorWidth
      onAnchorHidden={closeMenu}
      strategy={popupStrategy}
      className={`idsSelect-popup${popupClass}`}
      data-popup-strategy={popupStrategy === "fixed" ? "fixed" : undefined}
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
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              setActive(
                options.find(
                  (option) =>
                    !option.disabled &&
                    option.label
                      .toLocaleLowerCase()
                      .includes(next.toLocaleLowerCase())
                )?.value ?? null
              );
            }}
            onKeyDown={onKeyDown}
          />
          {query && (
            <button
              type="button"
              className="idsField-action"
              aria-label={text.clearSearch}
              onClick={() => {
                setQuery("");
                setActive(
                  options.find((option) => !option.disabled)?.value ?? null
                );
                search.current?.focus();
              }}
              onKeyDown={(event) =>
                closeOnTabOut(event, bulkAvailable && !bulkValues.length)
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
          className="idsSelect-bulkAction"
          disabled={!bulkValues.length}
          // A pointer press keeps focus in the search so the next query can follow.
          onMouseDown={(event) => event.preventDefault()}
          onClick={applyBulk}
          onKeyDown={(event) => closeOnTabOut(event, true)}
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
        aria-multiselectable={multiple || undefined}
      >
        {visible.map((option) => {
          const index = options.indexOf(option);
          const isSelected = selectedSet.has(option.value);
          return (
            <li
              key={option.value}
              id={`${id}-option-${index}`}
              className={`idsSelect-option${optionClass}`}
              data-active={active === option.value ? "" : undefined}
              role="option"
              aria-selected={isSelected}
              aria-disabled={option.disabled || undefined}
              onMouseDown={(event) => event.preventDefault()}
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
            </li>
          );
        })}
      </ul>
      {!visible.length && (
        <p className="idsSelect-empty" role="status">
          {text.noResults}
        </p>
      )}
    </PopupLayer>
  );
  return (
    <div
      className={`idsSelect-field${hideLabel ? " idsField-labelHidden" : ""}${
        className ? ` ${className}` : ""
      }`}
    >
      <label
        className={`idsField-label${
          classNames?.label ? ` ${classNames.label}` : ""
        }`}
        htmlFor={`${id}-trigger`}
      >
        {label}
        {required && !hideLabel && <RequiredMark />}
      </label>
      <div
        ref={root}
        className={selectClasses({
          search: searchable && !multiple,
          open,
          variant,
        })}
        data-size={size}
        data-multiselect={multiple ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
      >
        <select
          ref={native}
          className="idsSelect-native"
          aria-hidden="true"
          tabIndex={-1}
          name={name}
          multiple={multiple}
          required={required && !readOnly}
          disabled={disabled}
          value={multiple ? validSelected : validSelected[0] ?? ""}
          onChange={() => {}}
          onInvalid={(event) => {
            event.preventDefault();
            setAttempted(true);
            const control = event.currentTarget;
            const firstInvalid =
              control.form &&
              Array.from(control.form.elements).find((element) => {
                const candidate = element as HTMLInputElement;
                return candidate.willValidate && !candidate.validity.valid;
              });
            if (!firstInvalid || firstInvalid === control)
              (searchable && !multiple ? search : trigger).current?.focus();
          }}
        >
          {!multiple && <option value="">{placeholder}</option>}
          {options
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
        </select>
        {searchable && !multiple ? (
          <div
            className={`idsField-group idsSelect-searchControl${triggerClass}`}
            ref={control}
          >
            {prefix}
            <input
              id={`${id}-trigger`}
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
              aria-invalid={invalid || aria["aria-invalid"]}
              disabled={disabled}
              readOnly={readOnly}
              placeholder={placeholder}
              value={open ? query : selectedLabels[0] ?? ""}
              onFocus={() => {
                if (quietFocus.current) return;
                setQuery("");
                openMenu();
              }}
              onClick={() => {
                if (!open) openMenu();
              }}
              onChange={(event) => {
                const next = event.target.value;
                setQuery(next);
                setOpen(true);
                setActive(
                  options.find(
                    (option) =>
                      !option.disabled &&
                      option.label
                        .toLocaleLowerCase()
                        .includes(next.toLocaleLowerCase())
                  )?.value ?? null
                );
              }}
              onKeyDown={onKeyDown}
            />
            {valueClear}
          </div>
        ) : multiple && presentation === "inline" ? (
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
                className="idsField-action idsSelect-inlineClear"
                aria-label={text.clearAllLabel(label)}
                disabled={!canClear}
                onClick={clearSelection}
              >
                <XIcon className="idsSelect-clearIcon" />
              </button>
            )}
            <button
              id={`${id}-trigger`}
              ref={trigger}
              type="button"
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
              aria-invalid={invalid || aria["aria-invalid"]}
              disabled={disabled}
              onClick={() => (open ? closeMenu() : openMenu())}
              onKeyDown={onKeyDown}
            >
              <KeyboardArrowDownIcon className="idsSelect-chevron" />
            </button>
          </div>
        ) : (
          <button
            id={`${id}-trigger`}
            ref={trigger}
            type="button"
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
            aria-invalid={invalid || aria["aria-invalid"]}
            disabled={disabled}
            onClick={() => (open ? closeMenu() : openMenu())}
            onKeyDown={onKeyDown}
          >
            <span data-select-label className="idsSelect-valueContent">
              {prefix}
              {!multiple && selectedOptions[0]?.icon && (
                <span className="idsSelect-optionIcon" aria-hidden="true">
                  {selectedOptions[0].icon}
                </span>
              )}
              <span className="idsSelect-valueText">
                {displayValue || placeholder}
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
              {selectedOptions.map((option) => (
                <li key={option.value} className="idsSelect-value">
                  {option.icon && (
                    <span className="idsSelect-optionIcon" aria-hidden="true">
                      {option.icon}
                    </span>
                  )}
                  <span className="idsSelect-valueLabel">{option.label}</span>
                </li>
              ))}
            </ul>
          </PopupLayer>
        )}
        {multiple && presentation !== "inline" && clearable && (
          <Button
            variant="ghost"
            color="secondary"
            size={size}
            className="idsSelect-clear"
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
);

export const SearchSelect = React.forwardRef<HTMLInputElement, SelectProps>(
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
);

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
});
