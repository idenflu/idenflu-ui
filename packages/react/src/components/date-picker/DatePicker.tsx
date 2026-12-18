import * as React from "react";
import { cva } from "class-variance-authority";
import { Icon } from "../icon/Icon";
import { Button } from "../button/Button";
import { RequiredMark } from "../../shared/RequiredMark";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { type BaseField } from "../../shared/field-types";
import { fieldValidityMessage, hasFieldError } from "../../shared/field-error";
import { useEscapeLayer } from "../../shared/escape-layer";
import { useLocale, type DatePickerMessages } from "../locale/LocaleProvider";

export type DateValue = string | null;

export type DateRangeValue = readonly [DateValue, DateValue];

export interface DatePickerProps extends BaseField {
  value?: DateValue;
  defaultValue?: DateValue;
  onValueChange?: (value: DateValue) => void;
  min?: string;
  max?: string;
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
  /** Field style. fill gives the start and end inputs, separator and calendar button one filled background with a transparent border until hover or focus. The calendar keeps its style. Defaults to "default". */
  variant?: "default" | "fill";
  /** Labels and date formats for this field. startLabel and endLabel win over messages. Missing entries come from LocaleProvider, then Korean. */
  messages?: Partial<DatePickerMessages>;
}

const rootClasses = cva("idsField-root idsDatePicker-root", {
  variants: {
    hideLabel: { true: "idsField-labelHidden", false: null },
    variant: { default: null, fill: "idsField-fill" },
  },
});

function makeDate(year: number, month: number, day: number) {
  const d = new Date(2000, 0, 1, 12);
  d.setFullYear(year, month, day);
  return d;
}

function dateKey(date: Date) {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseDate(text: string) {
  const match =
    text.trim().match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/) ||
    text.trim().match(/^(\d{4})(\d{2})(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]),
    month = Number(match[2]),
    day = Number(match[3]);
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31)
    return null;
  const date = makeDate(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

function moveMonth(date: Date, offset: number) {
  const first = makeDate(date.getFullYear(), date.getMonth() + offset, 1);
  if (first.getFullYear() < 1 || first.getFullYear() > 9999) return date;
  return makeDate(
    first.getFullYear(),
    first.getMonth(),
    Math.min(
      date.getDate(),
      makeDate(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    )
  );
}

type DateWidgetProps = BaseField & {
  range: boolean;
  values?: DateRangeValue;
  initial: DateRangeValue;
  onValuesChange?: (value: DateRangeValue) => void;
  min?: string;
  max?: string;
  startLabel?: string;
  endLabel?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  endInputRef?: React.Ref<HTMLInputElement>;
  variant?: "default" | "fill";
  messages?: Partial<DatePickerMessages>;
};

type DateProblem = "" | "invalidDate" | "required" | "rangeOrder" | "outOfRange";

function DateWidget({
  label,
  hideLabel = false,
  id,
  name,
  disabled,
  readOnly,
  required,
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
  startLabel,
  endLabel,
  inputRef,
  endInputRef,
  variant = "default",
  messages,
}: DateWidgetProps) {
  const locale = useLocale().messages.datePicker;
  const text = messages ? { ...locale, ...messages } : locale;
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
  const [internalError, setError] = React.useState<DateProblem>("");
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
  const [position, setPosition] = React.useState<{
    top: number;
    left: number;
    maxWidth: number;
    maxHeight: number;
  } | null>(null);
  const pickerRef = React.useRef<HTMLDivElement>(null),
    popupRef = React.useRef<HTMLDivElement>(null),
    triggerRef = React.useRef<HTMLButtonElement>(null);
  const startRef = React.useRef<HTMLInputElement>(null),
    endRef = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(inputRef, () => startRef.current!);
  React.useImperativeHandle(endInputRef, () => endRef.current!);
  const previous = React.useRef<DateRangeValue | undefined>(values);
  React.useEffect(() => {
    setCursor((previousCursor) => clampCursor(previousCursor));
  }, [min, max]);
  React.useEffect(() => {
    if (
      values &&
      (values[0] !== previous.current?.[0] ||
        values[1] !== previous.current?.[1])
    ) {
      setDraft([values[0] ?? "", values[1] ?? ""]);
      setError("");
    }
    previous.current = values;
  }, [values?.[0], values?.[1]]);
  React.useEffect(() => {
    if (disabled || readOnly) setOpen(false);
  }, [disabled, readOnly]);
  React.useEffect(() => {
    const form = startRef.current?.form;
    if (!form) return;
    let active = true;
    const reset = (event: Event) => {
      queueMicrotask(() => {
        if (!active || event.defaultPrevented) return;
        if (!values) setDraft([initial[0] ?? "", initial[1] ?? ""]);
        setError("");
        setOpen(false);
      });
    };
    form.addEventListener("reset", reset);
    return () => {
      active = false;
      form.removeEventListener("reset", reset);
    };
  }, [values?.[0], values?.[1], initial[0], initial[1]]);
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
    return "";
  };
  const draftProblem = validPair(draft);
  const validity =
    fieldValidityMessage(externalError) || (draftProblem && text[draftProblem]);
  React.useEffect(() => {
    startRef.current?.setCustomValidity(validity);
    if (range) endRef.current?.setCustomValidity(validity);
  }, [validity, range]);
  const normalized = (pair: [string, string]): DateRangeValue => [
    parseDate(pair[0]) ? dateKey(parseDate(pair[0])!) : null,
    range && parseDate(pair[1]) ? dateKey(parseDate(pair[1])!) : null,
  ];
  const publish = (pair: [string, string], allowIncomplete = false) => {
    const problem = validPair(pair);
    if (problem && !(allowIncomplete && problem === "required")) {
      setError(problem);
      return false;
    }
    const next = normalized(pair);
    setError("");
    setDraft(
      values
        ? [values[0] ?? "", values[1] ?? ""]
        : [next[0] ?? "", next[1] ?? ""]
    );
    onValuesChange?.(next);
    return true;
  };
  const close = (restore = false) => {
    setOpen(false);
    setPreview(null);
    if (restore) triggerRef.current?.focus();
  };
  useEscapeLayer(open, pickerRef, () => close(true));
  useClientLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    const layer = popupRef.current;
    let shownAsPopover = false;
    // A manual popover stays in the existing DOM tree (including inside a
    // native dialog) while escaping overflow and transformed ancestors.
    if (layer && typeof layer.showPopover === "function") {
      try {
        layer.showPopover();
        shownAsPopover = true;
      } catch {
        layer.removeAttribute("popover");
      }
    }
    const update = () => {
      const picker = pickerRef.current,
        anchor = picker?.getBoundingClientRect(),
        popup = popupRef.current;
      if (!picker || !anchor || !popup) return;
      const edge = 12,
        gap = 6,
        width = document.documentElement.clientWidth,
        height = window.innerHeight;
      let leftEdge = edge,
        rightEdge = width - edge;
      // Keep the popup within the available width of a scroll container, while
      // positioning it outside that container's vertical clipping area.
      for (
        let parent = picker.parentElement;
        parent;
        parent = parent.parentElement
      ) {
        const style = window.getComputedStyle(parent);
        if (
          /(auto|scroll|hidden|clip)/.test(
            `${style.overflowX} ${style.overflowY}`
          )
        ) {
          const rect = parent.getBoundingClientRect();
          if (
            anchor.bottom <= rect.top ||
            anchor.top >= rect.bottom ||
            anchor.right <= rect.left ||
            anchor.left >= rect.right
          ) {
            setOpen(false);
            return;
          }
          leftEdge = Math.max(leftEdge, rect.left + parent.clientLeft);
          rightEdge = Math.min(
            rightEdge,
            rect.left + parent.clientLeft + parent.clientWidth
          );
        }
        // A containing top layer escapes clipping from any ancestors above it.
        if (
          (shownAsPopover && parent.matches(":popover-open")) ||
          parent.matches("dialog[open]")
        )
          break;
      }
      if (
        anchor.bottom <= edge ||
        anchor.top >= height - edge ||
        anchor.right <= edge ||
        anchor.left >= width - edge
      ) {
        setOpen(false);
        return;
      }
      const below = Math.max(0, height - anchor.bottom - gap - edge),
        above = Math.max(0, anchor.top - gap - edge);
      const up = popup.scrollHeight > below && above > below;
      const maxHeight = up ? above : below,
        maxWidth = Math.max(0, rightEdge - leftEdge);
      const popupWidth = Math.min(popup.offsetWidth, maxWidth);
      const next = {
        top: up
          ? anchor.top - gap - Math.min(popup.scrollHeight, maxHeight)
          : anchor.bottom + gap,
        left: Math.max(leftEdge, Math.min(anchor.left, rightEdge - popupWidth)),
        maxHeight,
        maxWidth,
      };
      setPosition((previous) =>
        previous &&
        previous.top === next.top &&
        previous.left === next.left &&
        previous.maxHeight === next.maxHeight &&
        previous.maxWidth === next.maxWidth
          ? previous
          : next
      );
    };
    const outside = (event: MouseEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    document.addEventListener("mousedown", outside);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    if (popupRef.current) observer?.observe(popupRef.current);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      document.removeEventListener("mousedown", outside);
      observer?.disconnect();
      if (
        shownAsPopover &&
        layer?.isConnected &&
        layer.matches(":popover-open")
      )
        layer.hidePopover();
    };
  }, [open, cursor.getFullYear(), cursor.getMonth()]);
  const positioned = position !== null;
  useClientLayoutEffect(() => {
    if (open && positioned)
      popupRef.current
        ?.querySelector<HTMLButtonElement>('.idsDatePicker-day[tabindex="0"]')
        ?.focus();
  }, [open, cursor, positioned]);
  const choose = (date: Date) => {
    const key = dateKey(date);
    if ((min && key < min) || (max && key > max)) return;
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
  const dayKey = (event: React.KeyboardEvent, day: Date) => {
    let next: Date | null = null;
    if (event.key === "ArrowLeft")
      next = makeDate(day.getFullYear(), day.getMonth(), day.getDate() - 1);
    if (event.key === "ArrowRight")
      next = makeDate(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    if (event.key === "ArrowUp")
      next = makeDate(day.getFullYear(), day.getMonth(), day.getDate() - 7);
    if (event.key === "ArrowDown")
      next = makeDate(day.getFullYear(), day.getMonth(), day.getDate() + 7);
    if (event.key === "Home")
      next = makeDate(
        day.getFullYear(),
        day.getMonth(),
        day.getDate() - day.getDay()
      );
    if (event.key === "End")
      next = makeDate(
        day.getFullYear(),
        day.getMonth(),
        day.getDate() + 6 - day.getDay()
      );
    if (event.key === "PageUp")
      next = moveMonth(day, event.shiftKey ? -12 : -1);
    if (event.key === "PageDown")
      next = moveMonth(day, event.shiftKey ? 12 : 1);
    if (next && next.getFullYear() >= 1 && next.getFullYear() <= 9999) {
      event.preventDefault();
      setCursor(clampCursor(next));
    }
  };
  const year = cursor.getFullYear(),
    month = cursor.getMonth(),
    offset = makeDate(year, month, 1).getDay(),
    days = makeDate(year, month + 1, 0).getDate();
  const cells = Math.ceil((offset + days) / 7) * 7;
  const previewStart =
    range &&
    parsed[0] &&
    !parsed[1] &&
    preview &&
    preview !== dateKey(parsed[0])
      ? dateKey(parsed[0])
      : null;
  const previewFirst =
    previewStart && preview ? [previewStart, preview].sort()[0] : null;
  const previewLast =
    previewStart && preview ? [previewStart, preview].sort()[1] : null;
  const described =
    [
      describedBy,
      helperText != null && `${base}-help`,
      showError && `${base}-error`,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const labelClass = `idsField-label${
    classNames?.label ? ` ${classNames.label}` : ""
  }`;
  const input = (index: 0 | 1) => (
    <input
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
        if (internalError) setError("");
      }}
      onBlur={() => publish(draft)}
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
      disabled={disabled || readOnly}
      aria-label={text.openCalendar}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={`${base}-calendar`}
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
      className={rootClasses({ hideLabel, variant, className })}
      data-size={size}
    >
      {range ? (
        <span className={labelClass} id={`${base}-label`}>
          {label}
          {required && !hideLabel && <RequiredMark />}
        </span>
      ) : (
        <label className={labelClass} htmlFor={base}>
          {label}
          {required && !hideLabel && <RequiredMark />}
        </label>
      )}
      <div
        className="idsControl idsField-body idsDatePicker-body"
        data-size={size ?? "md"}
        ref={pickerRef}
      >
        {range ? (
          <div
            className="idsField-group idsDatePicker-group idsDatePicker-rangeGroup"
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
            popover="manual"
            aria-label={range ? text.rangeCalendar : text.calendar}
            style={{
              position: "fixed",
              margin: 0,
              top: position?.top ?? 0,
              bottom: "auto",
              left: position?.left ?? 0,
              right: "auto",
              maxWidth: position?.maxWidth,
              maxHeight: position?.maxHeight,
              visibility: position ? "visible" : "hidden",
            }}
          >
            {range && (
              <p className="idsDatePicker-instruction">
                {parsed[0] && !parsed[1] ? text.selectEnd : text.selectStart}
              </p>
            )}
            <div className="idsDatePicker-header">
              <button
                type="button"
                className="idsDatePicker-navigation"
                aria-label={text.previousMonth}
                onClick={() => setCursor(clampCursor(moveMonth(cursor, -1)))}
              >
                <Icon
                  name="keyboard-arrow-down"
                  style={{ transform: "rotate(90deg)" }}
                />
              </button>
              <strong id={`${base}-month`} aria-live="polite">
                {text.formatMonth(year, month + 1)}
              </strong>
              <button
                type="button"
                className="idsDatePicker-navigation"
                aria-label={text.nextMonth}
                onClick={() => setCursor(clampCursor(moveMonth(cursor, 1)))}
              >
                <Icon
                  name="keyboard-arrow-down"
                  style={{ transform: "rotate(-90deg)" }}
                />
              </button>
            </div>
            <div className="idsDatePicker-weekdays" aria-hidden="true">
              {text.weekdays.map((day, index) => (
                <span key={index}>{day}</span>
              ))}
            </div>
            <div
              className="idsDatePicker-grid"
              role="grid"
              aria-labelledby={`${base}-month`}
              aria-multiselectable={range || undefined}
              onPointerLeave={() => setPreview(null)}
            >
              {Array.from({ length: cells / 7 }, (_, row) => (
                <div className="idsDatePicker-row" role="row" key={row}>
                  {Array.from({ length: 7 }, (_, col) => {
                    const n = row * 7 + col - offset + 1;
                    if (n < 1 || n > days)
                      return (
                        <div role="gridcell" aria-hidden="true" key={col} />
                      );
                    const d = makeDate(year, month, n),
                      key = dateKey(d);
                    const selected =
                      (!!parsed[0] && dateKey(parsed[0]) === key) ||
                      (!!parsed[1] && dateKey(parsed[1]) === key);
                    const within =
                      !!parsed[0] &&
                      !!parsed[1] &&
                      dateKey(parsed[0]) < key &&
                      key < dateKey(parsed[1]);
                    const previewWithin =
                      !!previewFirst &&
                      !!previewLast &&
                      key > previewFirst &&
                      key < previewLast;
                    const previewEnd = !!previewStart && key === preview;
                    const today = key === dateKey(new Date());
                    return (
                      <div
                        role="gridcell"
                        aria-selected={selected || within}
                        key={col}
                      >
                        <button
                          type="button"
                          className="idsDatePicker-day"
                          data-in-range={within || undefined}
                          data-preview-range={previewWithin || undefined}
                          data-preview-end={previewEnd || undefined}
                          aria-label={text.formatDay(year, month + 1, n)}
                          aria-current={today ? "date" : undefined}
                          aria-pressed={selected}
                          tabIndex={key === dateKey(cursor) ? 0 : -1}
                          disabled={
                            !!((min && key < min) || (max && key > max))
                          }
                          onPointerEnter={() => setPreview(key)}
                          onFocus={(event) => {
                            if (event.currentTarget.matches(":focus-visible"))
                              setPreview(key);
                          }}
                          onClick={() => choose(d)}
                          onKeyDown={(event) => dayKey(event, d)}
                        >
                          {n}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="idsDatePicker-footer">
              {range && (
                <span className="idsDatePicker-rangeSummary">
                  {previewFirst && previewLast
                    ? `${previewFirst} ~ ${previewLast}`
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
    { value, defaultValue = null, onValueChange, ...props },
    ref
  ) {
    return (
      <DateWidget
        {...props}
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
