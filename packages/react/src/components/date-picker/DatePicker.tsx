import * as React from "react";
import { cva } from "class-variance-authority";
import { CalendarIcon } from "../../icons";
import { Button } from "../button/Button";
import { RequiredMark } from "../../shared/RequiredMark";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useFieldError } from "../../shared/use-field-error";
import { useFieldValidity } from "../../shared/use-field-validity";
import { useFormReset } from "../../shared/use-form-reset";
import { useOutsidePress } from "../../shared/use-outside-press";
import {
  pickerPopupStyle,
  usePickerPopup,
} from "../../shared/use-picker-popup";
import { type PickerField } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin } from "../../shared/forwarded-props";
import { useEscapeLayer } from "../../shared/escape-layer";
import { useLocale, type DatePickerMessages } from "../locale/LocaleProvider";
import { Calendar } from "./Calendar";
import { dateKey, makeDate, parseDate } from "./date-utils";

/** 시간대가 없는 YYYY-MM-DD 날짜입니다. 빈 값은 null입니다. */
export type DateValue = string | null;

/** 시작일과 종료일입니다. 종료일을 아직 고르지 않았으면 [시작일, null]입니다. */
export type DateRangeValue = readonly [DateValue, DateValue];

export interface DatePickerProps extends PickerField {
  /**
   * 부모가 관리하는 날짜이며 빈 값은 null입니다. onValueChange에서 부모 상태를
   * 갱신하세요.
   * @defaultValue undefined
   */
  value?: DateValue;
  /**
   * 값을 필드가 관리할 때의 초깃값입니다. value가 undefined일 때만 사용하며 폼을
   * 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue null
   */
  defaultValue?: DateValue;
  /**
   * 직접 입력하거나 달력에서 골라 확정한 날짜를 받습니다. 잘못된 날짜이거나 확정된
   * 값과 같으면 호출하지 않습니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: DateValue) => void;
  /**
   * 고를 수 있는 가장 이른 날짜이며 YYYY-MM-DD 형식입니다. 형식이 잘못되었거나
   * max보다 늦으면 RangeError가 발생합니다.
   * @defaultValue undefined
   */
  min?: string;
  /**
   * 고를 수 있는 가장 늦은 날짜이며 YYYY-MM-DD 형식입니다. 직접 입력한 범위 밖의
   * 날짜는 오류로 표시합니다.
   * @defaultValue undefined
   */
  max?: string;
  /**
   * 휴무일이나 마감된 날처럼 고를 수 없는 날짜에 true를 반환합니다. min과 max 안의
   * YYYY-MM-DD 날짜만 받습니다. 달력에서는 포커스할 수 있지만 선택할 수 없고, 직접
   * 입력하면 오류로 표시하며 폼 제출을 막습니다. 렌더링 중에 호출하므로 빠르게
   * 반환하세요.
   * @defaultValue undefined
   */
  isDateDisabled?: (date: string) => boolean;
  /**
   * 입력 영역의 스타일입니다. fill은 입력과 달력 버튼을 채운 배경과 얇은 하단선
   * 하나로 묶습니다. 마우스를 올리면 전체 테두리를, 입력에 포커스하면 포커스 링을 표시합니다. 달력의 스타일은 같습니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
  /**
   * 이 필드에만 적용할 문구와 날짜 표시 형식입니다. 전달하지 않은 항목은
   * LocaleProvider의 값을 사용합니다.
   * @defaultValue LocaleProvider의 datePicker 문구
   */
  messages?: Partial<DatePickerMessages>;
}

export interface DateRangePickerProps extends PickerField {
  /**
   * 부모가 관리하는 기간이며 빈 값은 [null, null]입니다. onValueChange에서 부모
   * 상태를 갱신하세요.
   * @defaultValue undefined
   */
  value?: DateRangeValue;
  /**
   * 값을 필드가 관리할 때의 초깃값입니다. value가 undefined일 때만 사용하며 폼을
   * 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue [null, null]
   */
  defaultValue?: DateRangeValue;
  /**
   * 직접 입력하거나 달력에서 골라 확정한 기간을 받습니다. 달력에서 첫 날짜를 고르면
   * [시작일, null]로 먼저 호출합니다. 잘못된 기간이거나 확정된 값과 같으면 호출하지
   * 않습니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: DateRangeValue) => void;
  /**
   * 고를 수 있는 가장 이른 날짜이며 YYYY-MM-DD 형식입니다. 형식이 잘못되었거나
   * max보다 늦으면 RangeError가 발생합니다.
   * @defaultValue undefined
   */
  min?: string;
  /**
   * 고를 수 있는 가장 늦은 날짜이며 YYYY-MM-DD 형식입니다. 직접 입력한 범위 밖의
   * 날짜는 오류로 표시합니다.
   * @defaultValue undefined
   */
  max?: string;
  /**
   * 휴무일이나 마감된 날처럼 고를 수 없는 날짜에 true를 반환합니다. min과 max 안의
   * YYYY-MM-DD 날짜만 받습니다. 시작일과 종료일로 확정할 수 없으며, 직접 입력하면
   * 오류로 표시하고 폼 제출을 막습니다. 렌더링 중에 호출하고 기간의 중간 날짜도 하루씩
   * 확인하므로 빠르게 반환하세요.
   * @defaultValue undefined
   */
  isDateDisabled?: (date: string) => boolean;
  /**
   * 시작일과 종료일 사이에 isDateDisabled인 날짜가 있어도 되는지 정합니다. false이면
   * 그런 기간을 확정할 수 없고, 달력에서 종료일을 고를 때 선택할 수 없는 날짜의
   * 건너편도 막습니다.
   * @defaultValue false
   */
  allowDisabledDatesInRange?: boolean;
  /**
   * 시작일 입력의 이름입니다. 한 화면에 기간 필드가 여러 개라면 용도가 드러나게
   * 지정하세요. messages보다 우선합니다.
   * @defaultValue LocaleProvider의 datePicker.startLabel ('시작일')
   */
  startLabel?: string;
  /**
   * 종료일 입력의 이름입니다. messages보다 우선합니다.
   * @defaultValue LocaleProvider의 datePicker.endLabel ('종료일')
   */
  endLabel?: string;
  /**
   * 종료일 입력을 가리키는 ref입니다. 시작일 입력에는 표준 ref를 사용합니다.
   * @defaultValue undefined
   */
  endInputRef?: React.Ref<HTMLInputElement>;
  /**
   * 입력 영역의 스타일입니다. fill은 두 입력, 구분자, 달력 버튼을 채운 배경과 얇은
   * 하단선 하나로 묶습니다. 마우스를 올리면 전체 테두리를, 입력에 포커스하면 포커스 링을 표시합니다. 달력의 스타일은
   * 같습니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
  /**
   * 두 입력의 배치입니다. auto는 한 줄로 두고 필드 폭이 18em보다 좁으면 두 줄로
   * 바꿉니다. inline은 항상 한 줄이라 좁은 폭에서 값이 잘릴 수 있고, stacked는 항상
   * 두 줄입니다.
   * @defaultValue 'auto'
   */
  rangeLayout?: "auto" | "inline" | "stacked";
  /**
   * 이 필드에만 적용할 문구와 날짜 표시 형식입니다. 전달하지 않은 항목은
   * LocaleProvider의 값을 사용하며, 입력 이름은 startLabel과 endLabel이 우선합니다.
   * @defaultValue LocaleProvider의 datePicker 문구
   */
  messages?: Partial<DatePickerMessages>;
}

/** The date onValueChange passes for a value. An unreadable value stays as it is. */
const publishedDate = (value: DateValue) => {
  if (!value?.trim()) return null;
  const date = parseDate(value);
  return date ? dateKey(date) : value;
};

const rootClasses = cva("idsField-root", {
  variants: {
    labelPosition: { top: null, left: "idsField-horizontal idsControl" },
    hideLabel: { true: "idsField-labelHidden", false: null },
    variant: { default: null, fill: "idsField-fill" },
  },
});

const rangeGroupClasses = cva(
  "idsField-group idsField-pickerGroup idsField-pickerRangeGroup",
  {
    variants: {
      rangeLayout: {
        auto: null,
        inline: "idsField-pickerRangeInline",
        stacked: "idsField-pickerRangeStacked",
      },
    },
  }
);

type DateWidgetProps = PickerField & {
  range: boolean;
  values?: DateRangeValue;
  initial: DateRangeValue;
  onValuesChange?: (value: DateRangeValue) => void;
  min?: string;
  max?: string;
  /** isDateDisabled of either picker. */
  unavailable?: (key: string) => boolean;
  /** Whether a range may pass over unavailable days. */
  passUnavailable?: boolean;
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
  | "unavailableDate"
  | "unavailableRange";

/** The first of the days from one key to another that a rule closes, in the direction of the second. */
function closedDay(from: string, to: string, closed: (key: string) => boolean) {
  const step = from < to ? 1 : -1,
    date = parseDate(from)!;
  for (let key = from; ; key = dateKey(date)) {
    if (closed(key)) return key;
    if (key === to) return null;
    date.setDate(date.getDate() + step);
  }
}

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
  onValidityChange,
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
  passUnavailable = false,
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
  // The last pair checked for closed days between its ends, as a long range is read day by day.
  const between = React.useRef<{ pair: string; rule: unknown; day: string | null }>(undefined);
  /** The closed day that keeps a pair from being a range: one of its ends, or the first one it passes over. */
  const closedIn = (a: Date | null, b: Date | null) => {
    if (!unavailable) return null;
    const end = [a, b].find((date) => date && unavailable(dateKey(date)));
    if (end) return dateKey(end);
    if (!a || !b || passUnavailable) return null;
    const from = dateKey(a),
      to = dateKey(b),
      pair = `${from} ${to}`;
    if (between.current?.pair !== pair || between.current.rule !== unavailable)
      between.current = { pair, rule: unavailable, day: closedDay(from, to, unavailable) };
    return between.current.day;
  };
  const problemText = (problem: DateProblem, pair: readonly string[]) => {
    if (problem !== "unavailableRange") return problem && text[problem];
    return text.unavailableRange(closedIn(parseDate(pair[0]), parseDate(pair[1])) ?? "");
  };
  const error = hasFieldError(externalError)
    ? externalError
    : problemText(internalError, draft);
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
    if (range) return closedIn(a, b) ? "unavailableRange" : "";
    return a && unavailable?.(dateKey(a)) ? "unavailableDate" : "";
  };
  const draftProblem = validPair(draft);
  useFieldValidity(
    [startRef, endRef],
    problemText(draftProblem, draft),
    !!(disabled || readOnly),
    onValidityChange
  );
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
  // The start that waits for its end. A closed day typed as the start is replaced instead.
  const pending =
    range && parsed[0] && !parsed[1] && !(unavailable && blocked(dateKey(parsed[0])))
      ? parsed[0]
      : null;
  // While the end is chosen, the days behind a closed one cannot complete the range.
  const reach = open && pending && unavailable && !passUnavailable ? dateKey(pending) : null;
  let first: string | null = null,
    last: string | null = null;
  if (reach) {
    const month = cursor.getFullYear() * 12 + cursor.getMonth();
    const from = dateKey(makeDate(Math.floor(month / 12), month % 12, 1)),
      to = dateKey(makeDate(Math.floor(month / 12), (month % 12) + 1, 0));
    if (from < reach) first = closedDay(reach, min && from < min ? min : from, unavailable!);
    if (to > reach) last = closedDay(reach, max && to > max ? max : to, unavailable!);
  }
  const beyond = (key: string) => (!!first && key < first) || (!!last && key > last);
  const choose = (date: Date) => {
    const key = dateKey(date);
    if (blocked(key)) return;
    if (!range) {
      publish([key, ""]);
      close(true);
      return;
    }
    if (beyond(key)) return;
    if (!pending) {
      publish([key, ""], true);
      setCursor(date);
    } else {
      const old = dateKey(pending);
      publish(key < old ? [key, old] : [old, key]);
      close(true);
    }
  };
  const previewStart =
    pending &&
    preview &&
    preview !== dateKey(pending) &&
    !unavailable?.(preview) &&
    !beyond(preview)
      ? dateKey(pending)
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
      <CalendarIcon />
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
        className="idsControl idsField-body idsField-pickerBody"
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
              className="idsField-pickerRangeLabel"
              htmlFor={`${base}-start`}
            >
              {startLabel ?? text.startLabel}
            </label>
            {input(0)}
            <span className="idsField-pickerRangeSeparator" aria-hidden="true">
              –
            </span>
            <label className="idsField-pickerRangeLabel" htmlFor={`${base}-end`}>
              {endLabel ?? text.endLabel}
            </label>
            {input(1)}
            {trigger}
          </div>
        ) : (
          <div className="idsField-group idsField-pickerGroup">
            {input(0)}
            {trigger}
          </div>
        )}
        {open && (
          <div
            data-size={size ?? "md"}
            className={`idsControl idsField-pickerPopup${classNames?.popup ? ` ${classNames.popup}` : ""}`}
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
                {pending ? text.selectEnd : text.selectStart}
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
              isBeyond={beyond}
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
        className={`idsField-helper idsField-error${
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
  {
    value,
    defaultValue = [null, null],
    onValueChange,
    isDateDisabled,
    allowDisabledDatesInRange,
    ...props
  },
  ref
) {
  return (
    <DateWidget
      {...props}
      unavailable={isDateDisabled}
      passUnavailable={allowDisabledDatesInRange}
      inputRef={ref}
      range
      values={value}
      initial={defaultValue}
      onValuesChange={onValueChange}
    />
  );
});
