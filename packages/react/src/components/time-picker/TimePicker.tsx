import * as React from "react";
import { cva } from "class-variance-authority";
import { ClockIcon } from "../../icons";
import { Button } from "../button/Button";
import { RequiredMark } from "../../shared/RequiredMark";
import { type PickerField } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin } from "../../shared/forwarded-props";
import { useEscapeLayer } from "../../shared/escape-layer";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useFieldError } from "../../shared/use-field-error";
import { useFieldValidity } from "../../shared/use-field-validity";
import { useFormReset } from "../../shared/use-form-reset";
import { useValue } from "../../shared/use-value";
import { useOutsidePress } from "../../shared/use-outside-press";
import { useLocale } from "../locale/LocaleProvider";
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
  type TimeUnit,
} from "./time-utils";

type Candidate = { prefix: string; first: number; last: number };

/** 24시간 형식의 HH:mm 시각이며 showSeconds를 켜면 HH:mm:ss입니다. 빈 값은 null입니다. */
export type TimeValue = string | null;
export interface TimePickerProps extends PickerField {
  /**
   * 부모가 관리하는 시각이며 빈 값은 null입니다. onValueChange에서 부모 상태를
   * 갱신하세요.
   * @defaultValue undefined
   */
  value?: TimeValue;
  /**
   * 값을 필드가 관리할 때의 초깃값입니다. value가 undefined일 때만 사용하며 폼을
   * 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue null
   */
  defaultValue?: TimeValue;
  /**
   * 직접 입력하거나 패널에서 확인을 눌러 확정한 시각을 받습니다. 패널에서 고르는
   * 중이거나 잘못된 시각이거나 확정된 값과 같으면 호출하지 않습니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: TimeValue) => void;
  /**
   * 고를 수 있는 가장 이른 시각입니다. HH:mm 형식이며 showSeconds를 켜면
   * HH:mm:ss도 사용합니다. 형식이 잘못되었거나 max보다 늦으면 RangeError가
   * 발생하므로 자정을 넘는 범위는 지정할 수 없습니다.
   * @defaultValue undefined
   */
  min?: string;
  /**
   * 고를 수 있는 가장 늦은 시각입니다. 형식은 min과 같습니다.
   * @defaultValue undefined
   */
  max?: string;
  /**
   * 고르거나 입력할 수 있는 분의 단위입니다. 15나 30처럼 60을 나누어떨어지게 하는
   * 양의 정수를 지정합니다.
   * @defaultValue 1
   */
  minuteStep?: number;
  /**
   * 초까지 고르고 입력합니다. 값과 폼 제출값의 형식이 HH:mm:ss로 바뀝니다.
   * @defaultValue false
   */
  showSeconds?: boolean;
  /**
   * 고르거나 입력할 수 있는 초의 단위입니다. 60을 나누어떨어지게 하는 양의 정수를
   * 지정하며 showSeconds를 켰을 때 사용합니다.
   * @defaultValue 1
   */
  secondStep?: number;
  /**
   * 입력 영역의 스타일입니다. fill은 입력과 시간 버튼을 채운 배경과 얇은 하단선
   * 하나로 묶습니다. 마우스를 올리면 전체 테두리를, 입력에 포커스하면 포커스 링을 표시합니다. 선택 패널의 스타일은 같습니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
}

const rootClasses = cva("idsField-root", {
  variants: {
    labelPosition: { top: null, left: "idsField-horizontal idsControl" },
    hideLabel: { true: "idsField-labelHidden", false: null },
    variant: { default: null, fill: "idsField-fill" },
  },
});

/** Local 24-hour time. Popup choices are pending until explicit confirmation. */
export const TimePicker = React.forwardRef<HTMLInputElement, TimePickerProps>(
  function TimePicker(
    {
      label,
      hideLabel = false,
      labelPosition = "top",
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
      requiredMark,
      helperText,
      error: externalError,
      onValidityChange,
      className,
      classNames,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      variant = "default",
      onFocus,
      onBlur,
      ...props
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
    const messages = useLocale().messages.timePicker;
    const uid = React.useId(),
      base = id || `time-${uid}`;
    const controlled = value !== undefined;
    const [committed, commit, resetCommitted] = useValue(
      value,
      defaultValue,
      onValueChange
    );
    const current = normalized(committed);
    const [draft, setDraft] = React.useState(() =>
      display(controlled ? value : defaultValue)
    );
    const input = React.useRef<HTMLInputElement>(null),
      trigger = React.useRef<HTMLButtonElement>(null);
    const [internalError, setError, setErrorAfterPress] = useFieldError(input);
    const error = hasFieldError(externalError) ? externalError : internalError;
    const showError = hasFieldError(error);
    const invalid = showError || ariaInvalid === true || ariaInvalid === "true";
    const [open, setOpen] = React.useState(false);
    const [panel, setPanel] = React.useState<TimeValue>(null);
    const root = React.useRef<HTMLDivElement>(null),
      popup = React.useRef<HTMLDivElement>(null);
    React.useImperativeHandle(ref, () => input.current!);
    const composing = React.useRef(false);
    const previous = React.useRef({ value, controlled });
    const title =
      typeof label === "string" ? messages.select(label) : messages.selectUnnamed;
    const validate = (text: string) => {
      const parsed = parseTime(text, showSeconds);
      if (!text.trim()) return required ? messages.required : "";
      if (!parsed)
        return messages.invalid(showSeconds);
      if (parsed.minute % minuteStep !== 0)
        return messages.minuteUnit(minuteStep);
      if (showSeconds && parsed.second % secondStep !== 0)
        return messages.secondUnit(secondStep);
      if ((lower && parsed.key < lower) || (upper && parsed.key > upper))
        return messages.outOfRange;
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
    // Syncing before paint keeps the previous value from showing after an edit is confirmed.
    useClientLayoutEffect(() => {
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
    useFieldValidity(
      [input],
      validate(draft),
      !!(disabled || readOnly),
      onValidityChange
    );
    useFormReset(input, () => {
      setDraft(display(resetCommitted()));
      setError("");
      setOpen(false);
    });

    const publish = (text: string, showIssue = setError) => {
      if (disabled || readOnly || composing.current) return false;
      const issue = validate(text);
      if (issue) {
        showIssue(issue);
        return false;
      }
      const next = normalized(text);
      setDraft(controlled ? display(value) : next ?? "");
      showIssue("");
      if (next !== current) commit(next);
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
        showError && `${base}-error`,
      ]
        .filter(Boolean)
        .join(" ") || undefined;

    const horizontal = labelPosition === "left" && !hideLabel;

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
        <label
          className={`idsField-label${
            classNames?.label ? ` ${classNames.label}` : ""
          }`}
          htmlFor={base}
        >
          {label}
          {required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </label>
        <div
          className="idsControl idsField-body idsField-pickerBody"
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
          <div className="idsField-group idsField-pickerGroup">
            <input
              {...dataAttributes(props)}
              ref={input}
              id={base}
              className={`idsField-input${
                classNames?.input ? ` ${classNames.input}` : ""
              }`}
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
              aria-label={messages.open(title)}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={open ? `${base}-popup` : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onBlur={(event) => {
                if (
                  !open &&
                  !root.current?.contains(event.relatedTarget as Node | null)
                )
                  publish(draft, setErrorAfterPress);
              }}
              onClick={() => (open ? close(true) : openPanel())}
            >
              <ClockIcon />
            </button>
          </div>
          {/* Unreadable text is submitted as typed, like the other fields, not as the last confirmed time. */}
          {name && (
            <input
              type="hidden"
              name={name}
              value={display(draft.trim())}
              disabled={disabled}
            />
          )}
          {open && (
            <div
              ref={popup}
              data-size={size ?? "md"}
              className={`idsControl idsField-pickerPopup idsTimePicker-popup${classNames?.popup ? ` ${classNames.popup}` : ""}`}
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
                  {messages.noOptions}
                </p>
              )}
              <div className="idsField-timeFooter">
                <Button
                  variant="ghost"
                  color="secondary"
                  size="sm"
                  onClick={() => close(true)}
                >
                  {messages.cancel}
                </Button>
                <Button
                  size="sm"
                  disabled={!panel || !!validate(panel)}
                  onClick={() => {
                    if (panel && publish(panel)) close(true);
                  }}
                >
                  {messages.confirm}
                </Button>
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
        {showError && (
          <p
            className={`idsField-helper idsField-error${
              classNames?.error ? ` ${classNames.error}` : ""
            }`}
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
