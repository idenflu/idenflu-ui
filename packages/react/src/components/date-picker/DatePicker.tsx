import * as React from "react";
import { cva } from "class-variance-authority";
import { Icon } from "../icon/Icon";
import { Button } from "../button/Button";
import { RequiredMark } from "../../shared/RequiredMark";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useFieldError } from "../../shared/use-field-error";
import { useFormReset } from "../../shared/use-form-reset";
import { useOutsidePress } from "../../shared/use-outside-press";
import {
  pickerPopupStyle,
  usePickerPopup,
} from "../../shared/use-picker-popup";
import { type BaseField } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin } from "../../shared/forwarded-props";
import { useEscapeLayer } from "../../shared/escape-layer";
import { useLocale, type DatePickerMessages } from "../locale/LocaleProvider";
import { Calendar } from "./Calendar";
import { dateKey, parseDate } from "./date-utils";

export type DateValue = string | null;

export type DateRangeValue = readonly [DateValue, DateValue];

export interface DatePickerProps extends BaseField {
  value?: DateValue;
  defaultValue?: DateValue;
  onValueChange?: (value: DateValue) => void;
  min?: string;
  max?: string;
  /**
   * Returns true for a local YYYY-MM-DD date that cannot be chosen, such as a
   * holiday or a fully booked day. The calendar marks it aria-disabled but keeps
   * it focusable, so the keyboard can leave a month without an available day;
   * clicks, Enter and Today do not choose it. A typed date shows the
   * unavailableDate error, is not passed to onValueChange and fails form
   * validation. Only dates within min and max are checked. Called while
   * rendering, so keep it fast. Defaults to undefined.
   */
  isDateDisabled?: (date: string) => boolean;
  /** Field style. fill gives the input and calendar button a filled background with a transparent border until hover or focus. The calendar keeps its style. Defaults to "default". */
  variant?: "default" | "fill";
  /** Labels and date formats for this field. Missing entries come from LocaleProvider, then Korean. */
  messages?: Partial<DatePickerMessages>;
}

export interface DateRangePickerProps extends BaseField {
  value?: DateRangeValue;
  defaultValue?: DateRangeValue;
  onValueChange?: (value: DateRangeValue) => void;
  min?: string;
  max?: string;
  startLabel?: string;
  endLabel?: string;
  /** Ref to the end input; the standard ref points to the start input. */ endInputRef?: React.Ref<HTMLInputElement>;
  /**
   * Field style. fill gives the start and end inputs, separator and calendar
   * button one filled background with a transparent border until hover or
   * focus. The calendar keeps its style. Defaults to "default".
   */
  variant?: "default" | "fill";
  /**
   * Arrangement of the start and end inputs. auto keeps them on one row and
   * stacks them in two rows when the field is narrower than 18em. inline always
   * keeps one row; below that width each input clips its value and scrolls
   * inside the input. stacked always uses the two rows. Defaults to "auto".
   */
  rangeLayout?: "auto" | "inline" | "stacked";
  /** Labels and date formats for this field. startLabel and endLabel win over messages. Missing entries come from LocaleProvider, then Korean. */
  messages?: Partial<DatePickerMessages>;
}

/** The date onValueChange passes for a value. An unreadable value stays as it is. */
const publishedDate = (value: DateValue) => {
  if (!value?.trim()) return null;
  const date = parseDate(value);
  return date ? dateKey(date) : value;
};

const rootClasses = cva("idsField-root idsDatePicker-root", {
  variants: {
    labelPosition: { top: null, left: "idsField-horizontal idsControl" },
    hideLabel: { true: "idsField-labelHidden", false: null },
    variant: { default: null, fill: "idsField-fill" },
  },
});

const rangeGroupClasses = cva(
  "idsField-group idsDatePicker-group idsDatePicker-rangeGroup",
  {
    variants: {
      rangeLayout: {
        auto: null,
        inline: "idsDatePicker-rangeInline",
        stacked: "idsDatePicker-rangeStacked",
      },
    },
  }
);

type DateWidgetProps = BaseField & {
  range: boolean;
  values?: DateRangeValue;
  initial: DateRangeValue;
  onValuesChange?: (value: DateRangeValue) => void;
  min?: string;
  max?: string;
  /** DatePicker isDateDisabled. DateRangePicker does not pass it. */
  unavailable?: (key: string) => boolean;
  startLabel?: string;
  endLabel?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  endInputRef?: React.Ref<HTMLInputElement>;
  variant?: "default" | "fill";
  rangeLayout?: "auto" | "inline" | "stacked";
  messages?: Partial<DatePickerMessages>;
};

type DateProblem =
  | ""
  | "invalidDate"
  | "required"
  | "rangeOrder"
  | "outOfRange"
  | "unavailableDate";

function DateWidget({
  label,
  hideLabel = false,
  labelPosition = "top",
  id,
  name,
  disabled,
  readOnly,
  required,
  requiredMark,
  size,
  helperText,
  error: externalError,
  className,
  classNames,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  range,
  values,
  initial,
  onValuesChange,
  min,
  max,
  unavailable,
  startLabel,
  endLabel,
  inputRef,
  endInputRef,
  variant = "default",
  rangeLayout = "auto",
  messages,
  onFocus,
  onBlur,
  ...props
}: DateWidgetProps) {
  const locale = useLocale().messages.datePicker;
  // An explicit undefined keeps the provider entry, as LocaleProvider does.
  const text = messages
    ? {
        ...locale,
        ...(Object.fromEntries(
          Object.entries(messages).filter(([, entry]) => entry !== undefined)
        ) as Partial<DatePickerMessages>),
      }
    : locale;
  const uid = React.useId(),
    base = id || `date-${uid}`;
  if (
    (min && (!parseDate(min) || dateKey(parseDate(min)!) !== min)) ||
    (max && (!parseDate(max) || dateKey(parseDate(max)!) !== max)) ||
    (min && max && min > max)
  )
    throw new RangeError(
      "유효한 날짜 범위를 YYYY-MM-DD 형식으로 지정해주세요."
    );
  const outside = (key: string) =>
    !!((min && key < min) || (max && key > max));
  // A day must satisfy min, max and the app's rule. The rule never sees days outside the limits.
  const blocked = (key: string) => outside(key) || !!unavailable?.(key);
  const clampCursor = (date: Date) => {
    const key = dateKey(date);
    if (min && key < min) return parseDate(min) || date;
    if (max && key > max) return parseDate(max) || date;
    return date;
  };
  const startingValues = values === undefined ? initial : values;
  const [draft, setDraft] = React.useState<[string, string]>([
    startingValues[0] ?? "",
    startingValues[1] ?? "",
  ]);
  const startRef = React.useRef<HTMLInputElement>(null),
    endRef = React.useRef<HTMLInputElement>(null);
  const [internalError, setError, setErrorAfterPress] =
    useFieldError<DateProblem>(startRef);
  const error = hasFieldError(externalError)
    ? externalError
    : internalError && text[internalError];
  const showError = hasFieldError(error);
  const invalid = showError || ariaInvalid === true || ariaInvalid === "true";
  const [open, setOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [cursor, setCursor] = React.useState(() =>
    clampCursor(parseDate(startingValues[0] ?? "") || new Date())
  );
  const pickerRef = React.useRef<HTMLDivElement>(null),
    popupRef = React.useRef<HTMLDivElement>(null),
    triggerRef = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(inputRef, () => startRef.current!);
  React.useImperativeHandle(endInputRef, () => endRef.current!);
  const previous = React.useRef<DateRangeValue | undefined>(values);
  // The value last received or published. The draft may differ until it is confirmed.
  const committed = React.useRef(startingValues);
  React.useEffect(() => {
    setCursor((previousCursor) => clampCursor(previousCursor));
  }, [min, max]);
  // publish shows the previous parent value until the new one arrives. Syncing before paint
  // keeps an edit that follows at once (Tab to the end date) from starting with that value.
  useClientLayoutEffect(() => {
    if (
      values &&
      (values[0] !== previous.current?.[0] ||
        values[1] !== previous.current?.[1])
    ) {
      setDraft([values[0] ?? "", values[1] ?? ""]);
      setError("");
    }
    previous.current = values;
    if (values) committed.current = values;
  }, [values?.[0], values?.[1]]);
  React.useEffect(() => {
    if (disabled || readOnly) setOpen(false);
  }, [disabled, readOnly]);
  // A parent value stays in place; otherwise reset restores the latest default.
  useFormReset(startRef, () => {
    if (!values) {
      setDraft([initial[0] ?? "", initial[1] ?? ""]);
      committed.current = initial;
    }
    setError("");
    setOpen(false);
  });
  const parsed = draft.map(parseDate);
  const validPair = (pair: [string, string]): DateProblem => {
    const a = parseDate(pair[0]),
      b = parseDate(pair[1]);
    if ((pair[0].trim() && !a) || (range && pair[1].trim() && !b))
      return "invalidDate";
    if (required && (!a || (range && !b))) return "required";
    if (a && b && a > b) return "rangeOrder";
    if (
      [a, b].some(
        (d) => d && ((min && dateKey(d) < min) || (max && dateKey(d) > max))
      )
    )
      return "outOfRange";
    if ([a, b].some((d) => d && unavailable?.(dateKey(d))))
      return "unavailableDate";
    return "";
  };
  const draftProblem = validPair(draft);
  const validity = draftProblem && text[draftProblem];
  React.useEffect(() => {
    startRef.current?.setCustomValidity(validity);
    if (range) endRef.current?.setCustomValidity(validity);
  }, [validity, range]);
  const normalized = (pair: [string, string]): DateRangeValue => [
    parseDate(pair[0]) ? dateKey(parseDate(pair[0])!) : null,
    range && parseDate(pair[1]) ? dateKey(parseDate(pair[1])!) : null,
  ];
  const publish = (
    pair: [string, string],
    allowIncomplete = false,
    showProblem = setError
  ) => {
    const problem = validPair(pair);
    if (problem && !(allowIncomplete && problem === "required")) {
      showProblem(problem);
      return false;
    }
    const next = normalized(pair);
    showProblem("");
    setDraft(
      values
        ? [values[0] ?? "", values[1] ?? ""]
        : [next[0] ?? "", next[1] ?? ""]
    );
    // A controlled value that rejects an edit stays different, so the edit is published again.
    const current = values ?? committed.current;
    if (next.some((date, index) => date !== publishedDate(current[index]))) {
      committed.current = next;
      onValuesChange?.(next);
    }
    return true;
  };
  const close = (restore = false) => {
    setOpen(false);
    setPreview(null);
    if (restore) triggerRef.current?.focus();
  };
  useEscapeLayer(open, pickerRef, () => close(true));
  const position = usePickerPopup(open, pickerRef, popupRef, () =>
    setOpen(false)
  );
  useOutsidePress(open, pickerRef, "mousedown", () => setOpen(false));
  const positioned = position !== null;
  useClientLayoutEffect(() => {
    if (open && positioned)
      popupRef.current
        ?.querySelector<HTMLButtonElement>('.idsDatePicker-day[tabindex="0"]')
        ?.focus();
  }, [open, cursor, positioned]);
  const choose = (date: Date) => {
    const key = dateKey(date);
    if (blocked(key)) return;
    if (!range) {
      publish([key, ""]);
      close(true);
      return;
    }
    const start = parseDate(draft[0]);
    if (!start || parsed[1]) {
      publish([key, ""], true);
      setCursor(date);
    } else {
      const old = dateKey(start);
      publish(key < old ? [key, old] : [old, key]);
      close(true);
    }
  };
  const previewStart =
    range &&
    parsed[0] &&
    !parsed[1] &&
    preview &&
    preview !== dateKey(parsed[0])
      ? dateKey(parsed[0])
      : null;
  const previewRange =
    previewStart && preview
      ? ([previewStart, preview].sort() as [string, string])
      : null;
  const described =
    [
      describedBy,
      helperText != null && `${base}-help`,
      showError && `${base}-error`,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const horizontal = labelPosition === "left" && !hideLabel;
  const labelClass = `idsField-label${
    classNames?.label ? ` ${classNames.label}` : ""
  }`;
  const input = (index: 0 | 1) => (
    <input
      {...(index ? undefined : dataAttributes(props))}
      ref={index ? endRef : startRef}
      id={range ? `${base}-${index ? "end" : "start"}` : base}
      className={`idsField-input${
        classNames?.input ? ` ${classNames.input}` : ""
      }`}
      type="text"
      inputMode="numeric"
      placeholder="YYYY-MM-DD"
      name={
        name ? (range ? `${name}-${index ? "end" : "start"}` : name) : undefined
      }
      value={draft[index]}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      aria-invalid={invalid || ariaInvalid}
      aria-describedby={described}
      onChange={(event) => {
        const next: [string, string] = [...draft];
        next[index] = event.target.value;
        setDraft(next);
        setError("");
      }}
      onBlur={(event) => {
        // The other end of the range is still being edited, so only a valid pair counts.
        const editing =
          range && event.relatedTarget === (index ? startRef : endRef).current;
        publish(draft, false, (problem) => {
          if (!problem || !editing) setErrorAfterPress(problem);
        });
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          publish(draft);
        }
      }}
    />
  );
  const trigger = (
    <button
      ref={triggerRef}
      className="idsField-action"
      type="button"
      // Safari focuses a clicked button only when it has a tabindex.
      tabIndex={0}
      disabled={disabled || readOnly}
      aria-label={text.openCalendar}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? `${base}-calendar` : undefined}
      onClick={() => {
        if (open) close(true);
        else {
          setCursor(clampCursor(parsed[0] || parsed[1] || new Date()));
          setOpen(true);
        }
      }}
    >
      <Icon name="calendar" />
    </button>
  );
  return (
    <div
      {...focusWithin({ onFocus, onBlur })}
      className={rootClasses({
        labelPosition: horizontal ? "left" : "top",
        hideLabel,
        variant,
        className,
      })}
      data-size={size ?? (horizontal ? "md" : undefined)}
    >
      {range ? (
        <span className={labelClass} id={`${base}-label`}>
          {label}
          {required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </span>
      ) : (
        <label className={labelClass} htmlFor={base}>
          {label}
          {required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </label>
      )}
      <div
        className="idsControl idsField-body idsDatePicker-body"
        data-size={size ?? "md"}
        ref={pickerRef}
        onBlur={(event) => {
          // Without a next element the window lost focus or the press hit the panel itself.
          if (
            open &&
            event.relatedTarget &&
            !event.currentTarget.contains(event.relatedTarget as Node)
          )
            close();
        }}
      >
        {range ? (
          <div
            className={rangeGroupClasses({ rangeLayout })}
            role="group"
            aria-labelledby={`${base}-label`}
          >
            <label
              className="idsDatePicker-rangeLabel"
              htmlFor={`${base}-start`}
            >
              {startLabel ?? text.startLabel}
            </label>
            {input(0)}
            <span className="idsDatePicker-rangeSeparator" aria-hidden="true">
              –
            </span>
            <label className="idsDatePicker-rangeLabel" htmlFor={`${base}-end`}>
              {endLabel ?? text.endLabel}
            </label>
            {input(1)}
            {trigger}
          </div>
        ) : (
          <div className="idsField-group idsDatePicker-group">
            {input(0)}
            {trigger}
          </div>
        )}
        {open && (
          <div
            className="idsDatePicker-popup"
            ref={popupRef}
            id={`${base}-calendar`}
            role="dialog"
            tabIndex={-1}
            popover="manual"
            aria-label={range ? text.rangeCalendar : text.calendar}
            style={pickerPopupStyle(position)}
          >
            {range && (
              <p className="idsDatePicker-instruction">
                {parsed[0] && !parsed[1] ? text.selectEnd : text.selectStart}
              </p>
            )}
            <Calendar
              id={base}
              text={text}
              cursor={cursor}
              onCursorChange={(date) => setCursor(clampCursor(date))}
              min={min}
              max={max}
              selected={[
                parsed[0] && dateKey(parsed[0]),
                parsed[1] && dateKey(parsed[1]),
              ]}
              previewRange={previewRange}
              previewEnd={previewStart && preview}
              multiselectable={range}
              isDisabled={outside}
              isUnavailable={unavailable}
              onPreview={setPreview}
              previewOnFocus
              onSelect={choose}
            />
            <div className="idsDatePicker-footer">
              {range && (
                <span className="idsDatePicker-rangeSummary">
                  {previewRange
                    ? `${previewRange[0]} ~ ${previewRange[1]}`
                    : draft[0] && draft[1]
                    ? `${draft[0]} ~ ${draft[1]}`
                    : draft[0]
                    ? `${draft[0]} ~`
                    : text.emptyRange}
                </span>
              )}
              <Button
                variant="ghost"
                color="secondary"
                size="sm"
                onClick={() => {
                  publish(["", ""], true);
                  close(true);
                }}
              >
                {text.clear}
              </Button>
              {!range && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={blocked(dateKey(new Date()))}
                  onClick={() => choose(new Date())}
                >
                  {text.today}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
      {helperText != null && (
        <p
          className={`idsField-helper${
            classNames?.helperText ? ` ${classNames.helperText}` : ""
          }`}
          id={`${base}-help`}
        >
          {helperText}
        </p>
      )}
      <p
        className={`idsField-helper idsField-error idsDatePicker-error${
          classNames?.error ? ` ${classNames.error}` : ""
        }`}
        id={`${base}-error`}
        role="status"
        hidden={!showError}
      >
        {error}
      </p>
    </div>
  );
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  function DatePicker(
    { value, defaultValue = null, onValueChange, isDateDisabled, ...props },
    ref
  ) {
    return (
      <DateWidget
        {...props}
        unavailable={isDateDisabled}
        inputRef={ref}
        range={false}
        values={value === undefined ? undefined : [value, null]}
        initial={[defaultValue, null]}
        onValuesChange={(pair) => onValueChange?.(pair[0])}
      />
    );
  }
);

export const DateRangePicker = React.forwardRef<
  HTMLInputElement,
  DateRangePickerProps
>(function DateRangePicker(
  { value, defaultValue = [null, null], onValueChange, ...props },
  ref
) {
  return (
    <DateWidget
      {...props}
      inputRef={ref}
      range
      values={value}
      initial={defaultValue}
      onValuesChange={onValueChange}
    />
  );
});
