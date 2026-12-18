import * as React from "react";
import { cva } from "class-variance-authority";
import { Icon } from "../icon/Icon";
import { Button } from "../button/Button";
import { RequiredMark } from "../../shared/RequiredMark";
import { useEscapeLayer } from "../../shared/escape-layer";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useOutsidePress } from "../../shared/use-outside-press";
import {
  pickerPopupStyle,
  usePickerPopup,
} from "../../shared/use-picker-popup";
import { TimeColumns } from "./TimeColumns";
import {
  assertTimeSteps,
  pad,
  parseTime,
  secondBounds,
  snapSecond,
  stepValues,
  timeText,
  type TimeUnit,
} from "./time-utils";

type Candidate = { prefix: string; first: number; last: number };

export type TimeValue = string | null;
export interface TimePickerProps {
  label: React.ReactNode;
  id?: string;
  name?: string;
  value?: TimeValue;
  defaultValue?: TimeValue;
  onValueChange?: (value: TimeValue) => void;
  min?: string;
  max?: string;
  minuteStep?: number;
  showSeconds?: boolean;
  secondStep?: number;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  helperText?: React.ReactNode;
  error?: string;
  className?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  /** Field style. fill gives the input and clock button a filled background with a transparent border until hover or focus. The time panel keeps its style. Defaults to "default". */
  variant?: "default" | "fill";
}

const rootClasses = cva("idsField-root idsTimePicker-root", {
  variants: {
    variant: { default: null, fill: "idsField-fill" },
  },
});

/** Local 24-hour time. Popup choices are pending until explicit confirmation. */
export const TimePicker = React.forwardRef<HTMLInputElement, TimePickerProps>(
  function TimePicker(
    {
      label,
      id,
      name,
      value,
      defaultValue = null,
      onValueChange,
      min,
      max,
      minuteStep = 1,
      showSeconds = false,
      secondStep = 1,
      size,
      disabled,
      readOnly,
      required,
      helperText,
      error: externalError,
      className,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      variant = "default",
    },
    ref
  ) {
    assertTimeSteps(minuteStep, secondStep);
    const normalized = (value: TimeValue) =>
      parseTime(value ?? "", showSeconds)?.key ?? null;
    const display = (value: TimeValue) => normalized(value) ?? value ?? "";
    const lower = min === undefined ? null : normalized(min),
      upper = max === undefined ? null : normalized(max);
    if (
      (min !== undefined &&
        (!lower ||
          !/^(?:\d{2}:\d{2})(?::\d{2})?$/.test(min) ||
          (!showSeconds && lower !== min))) ||
      (max !== undefined &&
        (!upper ||
          !/^(?:\d{2}:\d{2})(?::\d{2})?$/.test(max) ||
          (!showSeconds && upper !== max))) ||
      (lower && upper && lower > upper)
    )
      throw new RangeError(
        `유효한 시간 범위를 ${
          showSeconds ? "HH:mm 또는 HH:mm:ss" : "HH:mm"
        } 형식으로 지정해주세요.`
      );
    const uid = React.useId(),
      base = id || `time-${uid}`;
    const initial = React.useRef(defaultValue);
    const controlled = value !== undefined;
    const [internalValue, setInternalValue] = React.useState(() =>
      normalized(defaultValue)
    );
    const current = controlled ? normalized(value) : normalized(internalValue);
    const [draft, setDraft] = React.useState(() =>
      display(controlled ? value : defaultValue)
    );
    const [internalError, setError] = React.useState("");
    const error = externalError || internalError;
    const invalid = !!error || ariaInvalid === true || ariaInvalid === "true";
    const [open, setOpen] = React.useState(false);
    const [panel, setPanel] = React.useState<TimeValue>(null);
    const root = React.useRef<HTMLDivElement>(null),
      popup = React.useRef<HTMLDivElement>(null);
    const input = React.useRef<HTMLInputElement>(null),
      trigger = React.useRef<HTMLButtonElement>(null);
    React.useImperativeHandle(ref, () => input.current!);
    const composing = React.useRef(false);
    const previous = React.useRef({ value, controlled });
    const title = typeof label === "string" ? `${label} 선택` : "시간 선택";
    const validate = (text: string) => {
      const parsed = parseTime(text, showSeconds);
      if (!text.trim()) return required ? "시간을 입력해주세요." : "";
      if (!parsed)
        return `올바른 시간을 ${
          showSeconds ? "HH:mm:ss" : "HH:mm"
        } 형식으로 입력해주세요.`;
      if (parsed.minute % minuteStep !== 0)
        return timeText.minuteUnit(minuteStep);
      if (showSeconds && parsed.second % secondStep !== 0)
        return timeText.secondUnit(secondStep);
      if ((lower && parsed.key < lower) || (upper && parsed.key > upper))
        return "허용된 시간 범위를 확인해주세요.";
      return "";
    };
    // Keep one interval per eligible minute instead of materializing up to 86,400 times.
    const candidates = React.useMemo(
      () =>
        Array.from({ length: 24 }, (_, hour) =>
          stepValues(minuteStep).map((minute): Candidate | null => {
            const prefix = `${pad(hour)}:${pad(minute)}`;
            const bounds = secondBounds(
              lower && lower.slice(0, 5) === prefix
                ? Number(lower.slice(6) || 0)
                : 0,
              upper && upper.slice(0, 5) === prefix
                ? Number(upper.slice(6) || 0)
                : 59,
              secondStep,
              showSeconds
            );
            if (
              (lower && prefix < lower.slice(0, 5)) ||
              (upper && prefix > upper.slice(0, 5)) ||
              bounds.first > bounds.last
            )
              return null;
            return { prefix, ...bounds };
          })
        )
          .flat()
          .filter((item): item is Candidate => item !== null),
      [lower, upper, minuteStep, showSeconds, secondStep]
    );
    const candidateValue = (candidate: Candidate, preferred = 0) =>
      candidate.prefix +
      (showSeconds ? `:${pad(snapSecond(preferred, candidate, secondStep))}` : "");
    const isCandidate = (value: TimeValue) => !!value && !validate(value);
    const close = (restore = false) => {
      setOpen(false);
      if (restore) trigger.current?.focus();
    };
    useEscapeLayer(open, root, () => close(true));

    React.useEffect(() => {
      if (open)
        setPanel((current) =>
          isCandidate(current)
            ? current
            : candidates[0]
            ? candidateValue(candidates[0])
            : null
        );
    }, [open, candidates]);
    React.useEffect(() => {
      if (
        controlled &&
        (!previous.current.controlled || value !== previous.current.value)
      ) {
        setDraft(display(value));
        setError("");
        setOpen(false);
      }
      previous.current = { value, controlled };
    }, [value, controlled]);
    React.useEffect(() => {
      if (disabled || readOnly) setOpen(false);
    }, [disabled, readOnly]);
    React.useEffect(() => {
      input.current?.setCustomValidity(externalError || validate(draft));
    }, [
      draft,
      externalError,
      required,
      min,
      max,
      minuteStep,
      showSeconds,
      secondStep,
    ]);
    React.useEffect(() => {
      const form = input.current?.form;
      if (!form) return;
      let mounted = true;
      const reset = (event: Event) =>
        queueMicrotask(() => {
          if (!mounted || event.defaultPrevented) return;
          if (!controlled) setInternalValue(normalized(initial.current));
          setDraft(display(controlled ? value : initial.current));
          setError("");
          setOpen(false);
        });
      form.addEventListener("reset", reset);
      return () => {
        mounted = false;
        form.removeEventListener("reset", reset);
      };
    }, [controlled, value]);

    const publish = (text: string) => {
      if (disabled || readOnly || composing.current) return false;
      const issue = validate(text);
      if (issue) {
        setError(issue);
        return false;
      }
      const next = normalized(text);
      if (!controlled) setInternalValue(next);
      setDraft(controlled ? display(value) : next ?? "");
      setError("");
      if (next !== current) onValueChange?.(next);
      return true;
    };
    const openPanel = () => {
      if (disabled || readOnly || composing.current) return;
      const preferred = normalized(draft) ?? current;
      setPanel(
        isCandidate(preferred)
          ? preferred
          : candidates[0]
          ? candidateValue(candidates[0])
          : null
      );
      setOpen(true);
    };
    const position = usePickerPopup(open, root, popup, () => setOpen(false));
    useOutsidePress(open, root, "pointerdown", () => close());
    const positioned = position !== null;
    useClientLayoutEffect(() => {
      if (open && positioned)
        (
          popup.current?.querySelector<HTMLButtonElement>(
            '[role="option"][tabindex="0"]'
          ) ?? popup.current
        )?.focus();
    }, [open, positioned]);
    React.useEffect(() => {
      if (!open) return;
      popup.current
        ?.querySelectorAll<HTMLElement>('[aria-selected="true"]')
        .forEach((option) => {
          const list = option.parentElement;
          if (list)
            list.scrollTop =
              option.offsetTop -
              list.offsetTop -
              Math.max(0, (list.clientHeight - option.offsetHeight) / 2);
        });
    }, [open, panel, minuteStep, secondStep, showSeconds]);

    const selected = parseTime(panel ?? "", showSeconds);
    const hours = [
      ...new Set(candidates.map((item) => Number(item.prefix.slice(0, 2)))),
    ];
    const availableMinutes = candidates
      .filter((item) => Number(item.prefix.slice(0, 2)) === selected?.hour)
      .map((item) => Number(item.prefix.slice(3, 5)));
    const selectedCandidate = candidates.find(
      (item) => item.prefix === panel?.slice(0, 5)
    );
    const availableSeconds = selectedCandidate
      ? stepValues(secondStep).filter(
          (second) =>
            second >= selectedCandidate.first &&
            second <= selectedCandidate.last
        )
      : [];
    const choose = (kind: TimeUnit, number: number) => {
      if (kind === "second" && selectedCandidate) {
        setPanel(candidateValue(selectedCandidate, number));
        return;
      }
      const choices = candidates.filter(
        (item) =>
          Number(item.prefix.slice(0, 2)) ===
          (kind === "hour" ? number : selected?.hour)
      );
      const preferredMinute =
        kind === "minute" ? number : selected?.minute ?? 0;
      const candidate =
        choices.find(
          (item) => Number(item.prefix.slice(3, 5)) >= preferredMinute
        ) ?? choices[choices.length - 1];
      setPanel(
        candidate ? candidateValue(candidate, selected?.second ?? 0) : null
      );
    };
    const described =
      [
        describedBy,
        helperText != null && `${base}-help`,
        error && `${base}-error`,
      ]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div className={rootClasses({ variant, className })} data-size={size}>
        <label className="idsField-label" htmlFor={base}>
          {label}
          {required && <RequiredMark />}
        </label>
        <div
          className="idsControl idsField-body idsDatePicker-body"
          data-size={size ?? "md"}
          ref={root}
          onBlur={(event) => {
            if (
              open &&
              event.relatedTarget &&
              !event.currentTarget.contains(event.relatedTarget as Node)
            )
              close();
          }}
        >
          <div className="idsField-group idsDatePicker-group">
            <input
              ref={input}
              id={base}
              className="idsField-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={showSeconds ? "HH:mm:ss" : "HH:mm"}
              value={draft}
              disabled={disabled}
              readOnly={readOnly}
              required={required}
              aria-invalid={invalid || ariaInvalid}
              aria-describedby={described}
              onChange={(event) => {
                setDraft(event.target.value);
                setError("");
              }}
              onBlur={(event) => {
                if (!open && event.relatedTarget !== trigger.current)
                  publish(draft);
              }}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={() => {
                composing.current = false;
              }}
              onInvalid={() => setError(externalError || validate(draft))}
              onKeyDown={(event) => {
                if (
                  event.nativeEvent.isComposing ||
                  event.nativeEvent.keyCode === 229
                )
                  return;
                if (event.altKey && event.key === "ArrowDown") {
                  event.preventDefault();
                  openPanel();
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  publish(draft);
                }
              }}
            />
            <button
              ref={trigger}
              className="idsField-action"
              type="button"
              disabled={disabled || readOnly}
              aria-label={`${title} 열기`}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={`${base}-popup`}
              onMouseDown={(event) => event.preventDefault()}
              onBlur={(event) => {
                if (
                  !open &&
                  !root.current?.contains(event.relatedTarget as Node | null)
                )
                  publish(draft);
              }}
              onClick={() => (open ? close(true) : openPanel())}
            >
              <Icon name="clock" />
            </button>
          </div>
          {name && (
            <input
              type="hidden"
              name={name}
              value={current ?? ""}
              disabled={disabled}
            />
          )}
          {open && (
            <div
              ref={popup}
              className="idsDatePicker-popup idsTimePicker-popup"
              id={`${base}-popup`}
              role="dialog"
              aria-label={title}
              tabIndex={-1}
              popover="manual"
              style={pickerPopupStyle(position)}
              onMouseDownCapture={(event) => {
                if (!(event.target as Element).closest("button"))
                  popup.current?.focus({ preventScroll: true });
              }}
            >
              <TimeColumns
                showSeconds={showSeconds}
                minuteStep={minuteStep}
                secondStep={secondStep}
                enabled={{
                  hour: hours,
                  minute: availableMinutes,
                  second: availableSeconds,
                }}
                selected={{
                  hour: selected?.hour,
                  minute: selected?.minute,
                  second: selected?.second,
                }}
                onSelect={choose}
              />
              {!candidates.length && (
                <p className="idsTimePicker-empty" role="status">
                  선택 가능한 시간이 없습니다.
                </p>
              )}
              <div className="idsTimePicker-footer">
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
                  disabled={!panel || !!validate(panel)}
                  onClick={() => {
                    if (panel && publish(panel)) close(true);
                  }}
                >
                  {timeText.confirm}
                </Button>
              </div>
            </div>
          )}
        </div>
        {helperText != null && (
          <p className="idsField-helper" id={`${base}-help`}>
            {helperText}
          </p>
        )}
        {error && (
          <p
            className="idsField-helper idsField-error"
            id={`${base}-error`}
            role="status"
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);
