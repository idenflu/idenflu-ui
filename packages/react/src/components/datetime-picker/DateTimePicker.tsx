import * as React from "react";
import { cva } from "class-variance-authority";
import { Icon } from "../icon/Icon";
import { Button } from "../button/Button";
import { RequiredMark } from "../../shared/RequiredMark";
import { type BaseField } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin } from "../../shared/forwarded-props";
import { useEscapeLayer } from "../../shared/escape-layer";
import { PopupLayer } from "../../shared/PopupLayer";
import { useFieldError } from "../../shared/use-field-error";
import { useFormReset } from "../../shared/use-form-reset";
import { useOutsidePress } from "../../shared/use-outside-press";
import { useValue } from "../../shared/use-value";
import { Calendar } from "../date-picker/Calendar";
import { dateKey, makeDate } from "../date-picker/date-utils";
import { TimeColumns } from "../time-picker/TimeColumns";
import {
  assertTimeSteps,
  formatTime,
  stepValues,
  type TimeUnit,
} from "../time-picker/time-utils";
import { useLocale } from "../locale/LocaleProvider";
import {
  comparable,
  dayCandidates,
  endpointIssue,
  makeTimeKey,
  minuteCandidate,
  parseDateTime,
  valueIssue,
  invalidLimitsError,
  withinLimits,
} from "./datetime-utils";

export type DateTimeValue = string | null;
export type DateTimeRangeValue = readonly [DateTimeValue, DateTimeValue];
type Pair = [string, string];
type Endpoint = 0 | 1;
type BaseProps = BaseField & {
  min?: string;
  max?: string;
  minuteStep?: number;
  showSeconds?: boolean;
  secondStep?: number;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  /**
   * Field style. fill gives the inputs and popup button one filled background
   * with a transparent border until hover or focus. A range includes its
   * separator. The calendar and time panel keep their style. Defaults to
   * "default".
   */
  variant?: "default" | "fill";
};
export interface DateTimePickerProps extends BaseProps {
  value?: DateTimeValue;
  defaultValue?: DateTimeValue;
  onValueChange?: (value: DateTimeValue) => void;
}
export interface DateTimeRangePickerProps extends BaseProps {
  value?: DateTimeRangeValue;
  defaultValue?: DateTimeRangeValue;
  onValueChange?: (value: DateTimeRangeValue) => void;
  startLabel?: string;
  endLabel?: string;
  /** Ref to the end input; the standard ref points to the start input. */
  endInputRef?: React.Ref<HTMLInputElement>;
  /**
   * Arrangement of the start and end inputs. auto keeps them on one row and
   * stacks them in two rows when the field is narrower than 27em. inline always
   * keeps one row; below that width each input clips its value and scrolls
   * inside the input. stacked always uses the two rows. Defaults to "auto".
   */
  rangeLayout?: "auto" | "inline" | "stacked";
}

type WidgetProps = BaseProps & {
  range: boolean;
  values?: DateTimeRangeValue;
  initial: DateTimeRangeValue;
  onValuesChange?: (values: DateTimeRangeValue) => void;
  startLabel?: string;
  endLabel?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  endInputRef?: React.Ref<HTMLInputElement>;
  rangeLayout?: "auto" | "inline" | "stacked";
};

const rangeGroupClasses = cva(
  "idsField-group idsDatePicker-group idsDatePicker-rangeGroup idsDateTimePicker-rangeGroup",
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

const rootClasses = cva("idsField-root idsDateTimePicker-root", {
  variants: {
    labelPosition: { top: null, left: "idsField-horizontal idsControl" },
    hideLabel: { true: "idsField-labelHidden", false: null },
    variant: { default: null, fill: "idsField-fill" },
  },
});

function DateTimeWidget({
  label,
  hideLabel = false,
  labelPosition = "top",
  id,
  name,
  size,
  disabled,
  readOnly,
  required,
  requiredMark,
  helperText,
  error: externalError,
  className,
  classNames,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  min,
  max,
  minuteStep = 1,
  showSeconds = false,
  secondStep = 1,
  range,
  values,
  initial,
  onValuesChange,
  startLabel: startLabelProp,
  endLabel: endLabelProp,
  inputRef,
  endInputRef,
  variant = "default",
  rangeLayout = "auto",
  onFocus,
  onBlur,
  ...props
}: WidgetProps) {
  const locale = useLocale().messages;
  const timeText = locale.timePicker;
  const text = { ...locale.dateTimePicker, calendar: locale.datePicker };
  const issueText = {
    ...locale.dateTimePicker,
    minuteUnit: timeText.minuteUnit,
    secondUnit: timeText.secondUnit,
  };
  const startLabel = startLabelProp ?? text.startLabel;
  const endLabel = endLabelProp ?? text.endLabel;
  assertTimeSteps(minuteStep, secondStep);
  const timeKey = (date: Date, hour: number, minute: number, second = 0) =>
    makeTimeKey(date, hour, minute, second, showSeconds);
  const parse = (value: string) => parseDateTime(value, showSeconds);
  const display = (value: DateTimeValue) =>
    value ? parse(value)?.key.replace("T", " ") ?? value : "";
  const toDraft = (values: DateTimeRangeValue): Pair => [
    display(values[0]),
    display(values[1]),
  ];
  const toSelection = (values: Pair): Pair => [
    parse(values[0])?.key ?? "",
    parse(values[1])?.key ?? "",
  ];
  const summary = (value: string, empty: string) => {
    const parsed = parse(value);
    return parsed
      ? `${parsed.day.replace(/-/g, ".")} (${
          text.calendar.weekdays[parsed.date.getDay()]
        }) ${formatTime(parsed.hour, parsed.minute, parsed.second, showSeconds)}`
      : empty;
  };
  const minimum = min ? parse(min) : null,
    maximum = max ? parse(max) : null;
  if (
    (min && (!minimum || comparable(minimum.key) !== comparable(min))) ||
    (max && (!maximum || comparable(maximum.key) !== comparable(max))) ||
    (min && max && comparable(min) > comparable(max))
  )
    throw new RangeError(invalidLimitsError);

  const uid = React.useId(),
    base = id || `datetime-${uid}`;
  const controlled = values !== undefined;
  const [draft, setDraft] = React.useState<Pair>(() =>
    toDraft(values ?? initial)
  );
  const canonical = (pair: DateTimeRangeValue | Pair): DateTimeRangeValue => [
    parse(pair[0] ?? "")?.key ?? null,
    range ? parse(pair[1] ?? "")?.key ?? null : null,
  ];
  const [committed, commit, resetCommitted] = useValue(
    values,
    initial,
    onValuesChange
  );
  const submitted = canonical(committed);
  const [panel, setPanel] = React.useState<Pair>(() =>
    toSelection(toDraft(values ?? initial))
  );
  const startRef = React.useRef<HTMLInputElement>(null),
    endRef = React.useRef<HTMLInputElement>(null);
  const [internalError, setError, setErrorAfterPress] = useFieldError(startRef);
  const [selectionError, setSelectionError] = React.useState("");
  const error = hasFieldError(externalError) ? externalError : internalError;
  const showError = hasFieldError(error);
  const invalid = showError || ariaInvalid === true || ariaInvalid === "true";
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState<Endpoint>(0);
  const [preview, setPreview] = React.useState<string | null>(null);
  const rules = { showSeconds, minuteStep, secondStep, min, max };
  // A boundary day may contain no step-aligned time. Use the same effective
  // bounds for the keyboard cursor, the month list and the navigation arrows.
  const [firstDay, lastDay] = React.useMemo(() => {
    const limitDay = (limit: typeof minimum, direction: number) => {
      if (!limit || dayCandidates(limit.date, 0, rules).length) return limit?.date;
      const date = limit.date;
      return makeDate(date.getFullYear(), date.getMonth(), date.getDate() + direction);
    };
    return [limitDay(minimum, 1), limitDay(maximum, -1)];
  }, [min, max, minuteStep, secondStep, showSeconds]);
  const clampDay = (date: Date) => {
    if (firstDay && lastDay && firstDay > lastDay) return minimum!.date;
    if (firstDay && date < firstDay) return firstDay;
    if (lastDay && date > lastDay) return lastDay;
    return date;
  };
  const [cursor, setCursor] = React.useState(() =>
    clampDay(parse((values ?? initial)[0] ?? "")?.date ?? new Date())
  );
  const pickerRef = React.useRef<HTMLDivElement>(null),
    popupRef = React.useRef<HTMLDivElement>(null),
    triggerRef = React.useRef<HTMLButtonElement>(null);
  React.useImperativeHandle(inputRef, () => startRef.current!);
  React.useImperativeHandle(endInputRef, () => endRef.current!);
  const composing = React.useRef(false);
  const previous = React.useRef(values);
  const previousControlled = React.useRef(controlled);

  const validateEndpoint = (value: string, mustSelect = false) =>
    endpointIssue(value, rules, issueText, mustSelect);
  const validate = (pair: Pair, mustSelect = false) =>
    valueIssue(pair, { ...rules, range, required }, issueText, mustSelect);
  const close = (restore = false) => {
    setOpen(false);
    setSelectionError("");
    setPreview(null);
    if (restore) triggerRef.current?.focus();
  };
  useEscapeLayer(open, pickerRef, () => close(true));

  React.useEffect(() => {
    if (
      controlled &&
      (!previousControlled.current ||
        values?.[0] !== previous.current?.[0] ||
        values?.[1] !== previous.current?.[1])
    ) {
      setDraft(toDraft(values!));
      setError("");
      setSelectionError("");
      setOpen(false);
    }
    previous.current = values;
    previousControlled.current = controlled;
  }, [controlled, values?.[0], values?.[1]]);
  React.useEffect(() => {
    setCursor((date) => clampDay(date));
  }, [firstDay, lastDay]);
  React.useEffect(() => {
    if (disabled || readOnly) close();
  }, [disabled, readOnly]);
  React.useEffect(() => {
    const message = validate(draft);
    startRef.current?.setCustomValidity(message);
    endRef.current?.setCustomValidity(message);
  }, [
    draft[0],
    draft[1],
    required,
    range,
    minuteStep,
    showSeconds,
    secondStep,
    locale,
    min,
    max,
  ]);
  // Reset restores the latest default unless the parent controls the value.
  useFormReset(startRef, () => {
    setDraft(toDraft(resetCommitted(initial)));
    setError("");
    setSelectionError("");
    setOpen(false);
    setPreview(null);
  });

  const publish = (pair: Pair, showIssue = setError) => {
    if (disabled || readOnly || composing.current) return false;
    const message = validate(pair);
    if (message) {
      showIssue(message);
      return false;
    }
    const next: DateTimeRangeValue = [
      parse(pair[0])?.key ?? null,
      range ? parse(pair[1])?.key ?? null : null,
    ];
    setDraft(toDraft(values ?? next));
    showIssue("");
    if (next[0] !== submitted[0] || next[1] !== submitted[1]) commit(next);
    return true;
  };
  const openPanel = (endpoint: Endpoint = 0) => {
    if (disabled || readOnly || composing.current) return;
    const next = toSelection(draft);
    const startIssue =
      range && endpoint === 1 ? validateEndpoint(draft[0], true) : "";
    const step: Endpoint = range && endpoint === 1 && !startIssue ? 1 : 0;
    setPanel(next);
    setActive(step);
    setSelectionError(startIssue);
    setPreview(null);
    const issue = validate(draft);
    if (issue && draft.some((value) => value.trim())) setError(issue);
    setCursor(
      clampDay(
        parse(next[step])?.date ?? parse(next[step ? 0 : 1])?.date ?? new Date()
      )
    );
    setOpen(true);
  };
  useOutsidePress(open, pickerRef, "mousedown", () => close());
  const cursorKey = dateKey(cursor);
  React.useEffect(() => {
    if (open)
      popupRef.current
        ?.querySelector<HTMLButtonElement>(
          '.idsDatePicker-day[tabindex="0"]:not(:disabled)'
        )
        ?.focus();
  }, [open, cursorKey, active]);

  const minutes = stepValues(minuteStep),
    seconds = stepValues(secondStep);
  const allowed = (key: string) => withinLimits(key, rules);
  const selected = parse(panel[active]);
  const startSelection = range && active === 1 ? parse(panel[0]) : null;
  const selectionDay = selected?.date ?? cursor;
  const preferredHour = selected?.hour ?? startSelection?.hour ?? 0,
    preferredMinute = selected?.minute ?? startSelection?.minute ?? 0,
    preferredSecond = selected?.second ?? startSelection?.second ?? 0;
  const minuteKey = (day: Date, hour: number, minute: number) =>
    minuteCandidate(day, hour, minute, preferredSecond, rules);
  const dayTimes = (day: Date) => dayCandidates(day, preferredSecond, rules);
  const available = dayTimes(selectionDay);
  const availableHours = Array.from({ length: 24 }, (_, index) => index).filter(
    (hour) => available.some((value) => Number(value.slice(11, 13)) === hour)
  );
  const availableMinutes = minutes.filter(
    (minute) => minuteKey(selectionDay, preferredHour, minute) !== null
  );
  const availableSeconds = seconds.filter((second) =>
    allowed(timeKey(selectionDay, preferredHour, preferredMinute, second))
  );
  const updatePanel = (key: string) => {
    const next: Pair = [...panel];
    next[active] = key;
    setPanel(next);
    setPreview(null);
    if (selectionError)
      setSelectionError(
        range && active === 0
          ? validateEndpoint(next[0], true)
          : validate(next, true)
      );
  };
  const chooseDay = (day: Date) => {
    const candidates = dayTimes(day);
    if (!candidates.length) return;
    const preferred = comparable(
      timeKey(day, preferredHour, preferredMinute, preferredSecond)
    );
    updatePanel(
      candidates.find((key) => comparable(key) >= preferred) ??
        candidates[candidates.length - 1]
    );
    setCursor(day);
  };
  const chooseTime = (kind: TimeUnit, number: number) => {
    if (kind === "second") {
      const key = timeKey(selectionDay, preferredHour, preferredMinute, number);
      if (allowed(key)) updatePanel(key);
    } else if (kind === "minute") {
      const key = minuteKey(selectionDay, preferredHour, number);
      if (key) updatePanel(key);
    } else {
      const candidates = available.filter(
        (key) => Number(key.slice(11, 13)) === number
      );
      if (candidates.length) {
        const preferred = comparable(
          timeKey(selectionDay, number, preferredMinute, preferredSecond)
        );
        updatePanel(
          candidates.find((key) => comparable(key) >= preferred) ??
            candidates[candidates.length - 1]
        );
      }
    }
  };
  React.useEffect(() => {
    if (!open) return;
    popupRef.current
      ?.querySelectorAll<HTMLButtonElement>(
        '.idsTimePicker-option[aria-selected="true"]'
      )
      .forEach((option) => {
        const list = option.parentElement;
        if (!list) return;
        const rowHeight = option.offsetHeight;
        const rowsBefore = rowHeight
          ? Math.max(0, Math.floor((list.clientHeight / rowHeight - 1) / 2))
          : 0;
        list.scrollTop +=
          option.getBoundingClientRect().top -
          list.getBoundingClientRect().top -
          rowHeight * rowsBefore;
      });
  }, [open, active, panel[active], minuteStep, showSeconds, secondStep]);

  const switchEndpoint = (endpoint: Endpoint) => {
    if (range && endpoint === 1) {
      const issue = validateEndpoint(panel[0], true);
      if (issue) {
        setSelectionError(issue);
        return;
      }
    }
    setActive(endpoint);
    setPreview(null);
    setSelectionError("");
    setCursor(clampDay(parse(panel[endpoint])?.date ?? cursor));
  };
  const confirm = () => {
    const message = validate(panel, true);
    if (message) {
      setSelectionError(message);
      return;
    }
    if (publish(panel)) close(true);
  };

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
  const input = (endpoint: Endpoint) => (
    <input
      {...(endpoint ? undefined : dataAttributes(props))}
      ref={endpoint ? endRef : startRef}
      id={range ? `${base}-${endpoint ? "end" : "start"}` : base}
      className={`idsField-input${
        classNames?.input ? ` ${classNames.input}` : ""
      }`}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder={showSeconds ? "YYYY-MM-DD HH:mm:ss" : "YYYY-MM-DD HH:mm"}
      value={draft[endpoint]}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      aria-invalid={invalid || ariaInvalid}
      aria-describedby={described}
      onChange={(event) => {
        const next: Pair = [...draft];
        next[endpoint] = event.target.value;
        setDraft(next);
        setError("");
      }}
      onFocus={() => {
        if (open) close();
        setActive(endpoint);
      }}
      onBlur={(event) => {
        const target = event.relatedTarget;
        if (
          !open &&
          !(
            target &&
            (target === startRef.current || target === endRef.current)
          )
        )
          publish(draft, setErrorAfterPress);
      }}
      onCompositionStart={() => {
        composing.current = true;
      }}
      onCompositionEnd={() => {
        composing.current = false;
      }}
      onInvalid={() => setError(validate(draft))}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.altKey && event.key === "ArrowDown") {
          event.preventDefault();
          openPanel(endpoint);
        } else if (event.key === "Enter") {
          event.preventDefault();
          if (!open) publish(draft);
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
      aria-label={range ? text.openRange : text.open}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? `${base}-popup` : undefined}
      onClick={() => (open ? close(true) : openPanel())}
    >
      <Icon name="calendar" />
    </button>
  );
  const first = parse(panel[0])?.day,
    last = range ? parse(panel[1])?.day : undefined;
  const previewAnchor = range && active === 1 ? first : undefined;
  const previewBounds =
    preview && previewAnchor
      ? ([previewAnchor, preview].sort() as [string, string])
      : null;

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
          if (
            open &&
            !event.currentTarget.contains(event.relatedTarget as Node | null)
          )
            queueMicrotask(() => {
              const picker = pickerRef.current;
              if (
                picker &&
                !picker.contains(picker.ownerDocument.activeElement)
              )
                close();
            });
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
              {startLabel}
            </label>
            {input(0)}
            <span className="idsDatePicker-rangeSeparator" aria-hidden="true">
              –
            </span>
            <label className="idsDatePicker-rangeLabel" htmlFor={`${base}-end`}>
              {endLabel}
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
        {name && (
          <input
            type="hidden"
            name={range ? `${name}-start` : name}
            value={submitted[0] ?? ""}
            disabled={disabled}
          />
        )}
        {name && range && (
          <input
            type="hidden"
            name={`${name}-end`}
            value={submitted[1] ?? ""}
            disabled={disabled}
          />
        )}
        {/* Keep native scrollbar and panel-background clicks focused inside the popup. */}
        {open && (
          <PopupLayer
            className="idsDatePicker-popup idsDateTimePicker-popup"
            open={open}
            anchorRef={pickerRef}
            popupRef={popupRef}
            onAnchorHidden={close}
            id={`${base}-popup`}
            role="dialog"
            tabIndex={-1}
            aria-label={range ? text.rangePopup : text.popup}
          >
            {range && (
              <div
                className="idsDateTimePicker-rangeTabs"
                role="group"
                aria-label={text.endpoints}
              >
                {([0, 1] as const).map((endpoint) => (
                  <button
                    key={endpoint}
                    type="button"
                    className="idsDateTimePicker-rangeTab"
                    aria-label={endpoint ? endLabel : startLabel}
                    aria-current={active === endpoint ? "step" : undefined}
                    aria-pressed={active === endpoint}
                    onClick={() => switchEndpoint(endpoint)}
                  >
                    <span>
                      <span aria-hidden="true">{endpoint + 1}. </span>
                      {endpoint ? endLabel : startLabel}
                    </span>
                    <strong>
                      {panel[endpoint]
                        ? display(panel[endpoint])
                        : text.emptyEndpoint}
                    </strong>
                  </button>
                ))}
              </div>
            )}
            <div className="idsDateTimePicker-panel">
              <div className="idsDateTimePicker-calendar">
                <Calendar
                  id={base}
                  text={text.calendar}
                  cursor={cursor}
                  onCursorChange={(date) => setCursor(clampDay(date))}
                  min={firstDay && dateKey(firstDay)}
                  max={lastDay && dateKey(lastDay)}
                  selected={[first, last]}
                  previewRange={previewBounds}
                  previewEnd={previewAnchor ? preview : null}
                  multiselectable={range}
                  isDisabled={(_, date) => !dayTimes(date).length}
                  onPreview={(key) => {
                    // Only the end step previews a range from the chosen start.
                    if (key === null || (range && active === 1)) setPreview(key);
                  }}
                  onSelect={chooseDay}
                />
              </div>
              <TimeColumns
                showSeconds={showSeconds}
                minuteStep={minuteStep}
                secondStep={secondStep}
                enabled={{
                  hour: availableHours,
                  minute: availableMinutes,
                  second: availableSeconds,
                }}
                selected={{
                  hour: preferredHour,
                  minute: preferredMinute,
                  second: preferredSecond,
                }}
                onSelect={chooseTime}
                labelId={base}
              />
            </div>
            {selectionError && (
              <p className="idsDateTimePicker-selectionError" role="alert">
                {selectionError}
              </p>
            )}
            <div className="idsTimePicker-footer">
              <div className="idsDateTimePicker-summary" aria-live="polite">
                {range ? (
                  <>
                    <span>{summary(panel[0], text.emptyStart)}</span>
                    <span> ~ {summary(panel[1], text.emptyEnd)}</span>
                  </>
                ) : (
                  summary(panel[0], text.emptySummary)
                )}
              </div>
              <div className="idsDateTimePicker-actions">
                {range && active === 1 && (
                  <Button variant="ghost" onClick={() => switchEndpoint(0)}>
                    {text.previous}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  color="secondary"
                  size="sm"
                  onClick={() => close(true)}
                >
                  {timeText.cancel}
                </Button>
                <Button
                  size="sm"
                  onClick={() =>
                    range && active === 0 ? switchEndpoint(1) : confirm()
                  }
                >
                  {range && active === 0 ? text.next : timeText.confirm}
                </Button>
              </div>
            </div>
          </PopupLayer>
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
        role="status"
        id={`${base}-error`}
        hidden={!showError}
      >
        {error}
      </p>
    </div>
  );
}

export const DateTimePicker = React.forwardRef<
  HTMLInputElement,
  DateTimePickerProps
>(function DateTimePicker(
  { value, defaultValue = null, onValueChange, ...props },
  ref
) {
  return (
    <DateTimeWidget
      {...props}
      inputRef={ref}
      range={false}
      values={value === undefined ? undefined : [value, null]}
      initial={[defaultValue, null]}
      onValuesChange={(pair) => onValueChange?.(pair[0])}
    />
  );
});
export const DateTimeRangePicker = React.forwardRef<
  HTMLInputElement,
  DateTimeRangePickerProps
>(function DateTimeRangePicker(
  { value, defaultValue = [null, null], onValueChange, ...props },
  ref
) {
  return (
    <DateTimeWidget
      {...props}
      inputRef={ref}
      range
      values={value}
      initial={defaultValue}
      onValuesChange={onValueChange}
    />
  );
});
