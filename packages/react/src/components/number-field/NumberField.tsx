import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { RequiredMark } from "../../shared/RequiredMark";
import { type BaseField } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { halfWidth } from "../../shared/input-text";
import { dataAttributes, focusWithin } from "../../shared/forwarded-props";
import { type Alignment } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useControlFormReset } from "../../shared/use-control-form-reset";
import { useFieldError } from "../../shared/use-field-error";
import { useFieldValidity } from "../../shared/use-field-validity";
import { KeyboardArrowDownIcon, KeyboardArrowUpIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";
import { koreanMessages, type NumberFieldMessages } from "../locale/messages";
import { groupedAmount, useGroupedEdit } from "./use-grouped-edit";
import { usePressRepeat } from "./use-press-repeat";

type Parsed = {
  value?: bigint;
  error?: string;
  empty?: boolean;
  digits?: number;
};

function parseNumber(
  text: string,
  decimals: number,
  grouping: boolean,
  messages: NumberFieldMessages = koreanMessages.numberField
): Parsed {
  let raw = text.trim();
  if (!raw) return { empty: true };
  if (raw.includes(",")) {
    // An edited digit leaves the commas of a grouped integer in the wrong places.
    // Without grouping, only an exactly separated number is known to be one amount.
    const separated = grouping
      ? groupedAmount
      : /^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?$/;
    if (separated.test(raw)) raw = raw.replace(/,/g, "");
    // Letters are the problem to report first, wherever the commas are.
    else if (grouping && /^[+-]?[\d,.]+$/.test(raw))
      return { error: messages.thousandsSeparator };
  }
  const match = raw.match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/);
  if (!match) return { error: messages.notNumber };
  const fraction = match[3] ?? match[4] ?? "";
  if (fraction.length > decimals)
    return {
      error: decimals ? messages.maxDecimals(decimals) : messages.integer,
    };
  const magnitude =
    BigInt(match[2] || "0") * 10n ** BigInt(decimals) +
    BigInt(fraction.padEnd(decimals, "0") || "0");
  return {
    value: match[1] === "-" ? -magnitude : magnitude,
    digits: fraction.length,
  };
}

const isWon = (mark: string) => /^(원|₩|krw)$/i.test(mark);

/**
 * Marks that may be typed around the digits because the field already shows them. A field
 * in won takes both of its marks; without one, 원 could mean another amount than the label.
 */
function numberMarks(...shown: React.ReactNode[]) {
  const marks = shown
    .filter((mark): mark is string => typeof mark === "string")
    .map((mark) => halfWidth(mark).trim())
    .filter(Boolean);
  return marks.some(isWon) ? [...marks.filter((mark) => !isWon(mark)), "원", "₩", "KRW"] : marks;
}

/**
 * Reads typed or pasted text. ２５，０００원, ₩25,000 and 25 000 are the same number as
 * 25,000 in a field that shows won. Props and stored values stay with parseNumber.
 */
function readNumber(
  text: string,
  decimals: number,
  grouping: boolean,
  marks: readonly string[],
  messages?: NumberFieldMessages
): Parsed {
  let raw = halfWidth(text).trim();
  let sign = "";
  const takeSign = () => {
    if (sign || !/^[+-]/.test(raw)) return;
    sign = raw[0];
    raw = raw.slice(1).trimStart();
  };
  takeSign();
  for (const mark of marks) {
    const lower = raw.toLowerCase(),
      typed = mark.toLowerCase();
    // A mark that touches the number with a digit or sign, such as "2x", cannot be told apart.
    if (lower.endsWith(typed) && !/^[\d+\-.,]/.test(typed))
      raw = raw.slice(0, -mark.length).trimEnd();
    else if (lower.startsWith(typed) && !/[\d+\-.,]$/.test(typed))
      raw = raw.slice(mark.length).trimStart();
  }
  takeSign();
  // A mark without a number is a mistake, not an empty field.
  if (!raw) return parseNumber(text, decimals, grouping, messages);
  if (/^\d{1,3}(?:\s\d{3})+(?:\.\d*)?$/.test(raw)) raw = raw.replace(/\s/g, "");
  return parseNumber(sign + raw, decimals, grouping, messages);
}

function formatNumber(
  value: bigint,
  decimals: number,
  grouping = false,
  digits = 0
) {
  const absolute = value < 0n ? -value : value;
  const scale = 10n ** BigInt(decimals);
  let integer = String(absolute / scale);
  if (grouping) integer = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  let fraction = decimals
    ? String(absolute % scale)
        .padStart(decimals, "0")
        .replace(/0+$/, "")
    : "";
  fraction = fraction.padEnd(Math.min(digits, decimals), "0");
  return `${value < 0n ? "-" : ""}${integer}${fraction ? `.${fraction}` : ""}`;
}

/** The string onValueChange passes for a value, so "1000.10" and "1000.1" compare equal. */
function publishedNumber(text: string | null) {
  if (!text?.trim()) return null;
  const places = text.split(".")[1]?.trim().length ?? 0;
  const { value } = parseNumber(text, places, true);
  return value == null ? text : formatNumber(value, places);
}

function formatNumberDraft(text: string, decimals: number, grouping: boolean) {
  if (!grouping) return text;
  const parsed = parseNumber(text, decimals, true);
  return parsed.value == null || parsed.error
    ? text
    : formatNumber(parsed.value, decimals, true, parsed.digits);
}

// ARIA attributes accept decimal text in the DOM; React's TypeScript types only allow number.
// The type assertion does not convert the string or lose precision at runtime.
function ariaNumber(value: bigint, decimals: number): number {
  return formatNumber(value, decimals) as unknown as number;
}

export interface NumberFieldProps extends BaseField {
  /** 값이 비어 있을 때의 입력 안내입니다. */
  placeholder?: string;
  /** 증감 버튼과 그 자리를 숨깁니다. 방향키 증감은 유지합니다.
   * @defaultValue false
   */
  hideStepper?: boolean;
  /** 입력하는 동안에도 유효한 값과 빈 값을 전달합니다. 조합 중인 글자는 조합이 끝난 뒤 검사합니다.
   * @defaultValue false
   */
  changeOnInput?: boolean;
  /**
   * 부모가 관리하는 값입니다. 정밀도를 잃지 않도록 쉼표와 단위가 없는 10진 문자열을
   * 사용하며 빈 값은 null입니다. onValueChange에서 부모 상태를 갱신하세요.
   * @defaultValue undefined
   */
  value?: string | null;
  /**
   * 값을 필드가 관리할 때의 초깃값입니다. value가 undefined일 때만 사용하며 폼을
   * 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue null
   */
  defaultValue?: string | null;
  /**
   * Enter, 포커스 이탈, 증감으로 확정한 10진 문자열이나 null을 받습니다.
   * changeOnInput을 켜면 입력 중에도 유효한 변경값을 받습니다. 천 단위
   * 쉼표는 포함하지 않습니다. 형식이나 범위가 잘못되었거나 확정된 값과 숫자가 같으면
   * 호출하지 않습니다. 증감 버튼이나 방향키를 누르고 있으면 단계마다 호출합니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string | null) => void;
  /**
   * 허용하는 최솟값입니다. 쉼표 없는 10진 문자열로 decimals 안에서 지정합니다.
   * 잘못된 값이거나 max보다 크면 RangeError가 발생합니다.
   * @defaultValue undefined
   */
  min?: string;
  /**
   * 허용하는 최댓값입니다. 쉼표 없는 10진 문자열로 decimals 안에서 지정합니다.
   * 직접 입력한 초과값은 고치지 않고 오류로 표시합니다.
   * @defaultValue undefined
   */
  max?: string;
  /**
   * 증감 버튼과 방향키로 바꾸는 단위입니다. 누르고 있으면 이 단위만큼 계속 바뀌며
   * 버튼은 오래 누를수록 빨라집니다. PageUp과 PageDown은 10배씩 바꿉니다.
   * decimals 안에서 표현할 수 있는 양수가 아니면 RangeError가 발생합니다. 직접 입력한
   * 값이 이 단위에 맞는지는 검사하지 않습니다.
   * @defaultValue '1'
   */
  step?: string;
  /**
   * 허용하는 소수 자릿수입니다. 0~6 또는 자릿수를 제한하지 않는 "any"를 사용합니다. 자릿수를 넘긴 값은 반올림하지
   * 않고 오류로 표시합니다.
   * @defaultValue 0
   */
  decimals?: number | "any";
  /**
   * 입력창의 값을 천 단위 쉼표로 표시하고, 입력하는 동안에도 쉼표 자리를 맞춥니다.
   * FormData에는 쉼표가 있는 문자열이 들어가므로 계산과 요청에는 onValueChange의
   * 값을 사용하세요.
   * @defaultValue false
   */
  grouping?: boolean;
  /**
   * 증감 버튼 앞에 표시하는 단위입니다. 입력의 설명으로 연결하며 폼 제출값에는
   * 포함하지 않습니다. 사용자가 25,000원처럼 단위까지 입력하거나 붙여 넣어도 숫자로
   * 읽습니다. 문자열로 지정한 prefix와 suffix도 같습니다.
   * @defaultValue undefined
   */
  unit?: string;
  /**
   * 입력값의 정렬입니다. end는 자릿수를 비교하기 쉽게 끝에 맞춥니다.
   * @defaultValue 'end'
   */
  alignment?: Alignment;
  /**
   * 입력값 앞에 표시하는 장식입니다. 보조 기술은 읽지 않으므로 필요한 정보는
   * label이나 helperText에도 적으세요.
   * @defaultValue undefined
   */
  prefix?: React.ReactNode;
  /**
   * 입력값 뒤, unit 앞에 표시하는 내용입니다. 입력의 설명으로 연결하며 폼 제출값에는
   * 포함하지 않습니다.
   * @defaultValue undefined
   */
  suffix?: React.ReactNode;
  /**
   * 포커스를 처음 받을 때 전체 값을 선택합니다.
   * @defaultValue false
   */
  selectOnFocus?: boolean;
  /**
   * 입력 영역의 스타일입니다. fill은 숫자, 단위, 증감 버튼을 채운 배경과 얇은
   * 하단선 하나로 묶습니다. 마우스를 올리면 전체 테두리를, 포커스하면 포커스 링을 표시합니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
}

const rootClasses = cva("idsField-root", {
  variants: {
    labelPosition: {
      top: null,
      left: "idsField-horizontal idsControl",
    },
    hideLabel: { true: "idsField-labelHidden", false: null },
    alignment: {
      start: "idsField-alignStart",
      center: "idsField-alignCenter",
      end: "idsField-alignEnd",
    },
    variant: { default: null, fill: "idsField-fill" },
  },
});

/** The number settings a grid column shares between its cells, editor and filter. */
export type CellNumberProps = Pick<
  NumberFieldProps,
  "grouping" | "decimals" | "min" | "max" | "step"
> & { prefix?: string; suffix?: string };

const fractionLength = (text: string) => text.split(".")[1]?.length ?? 0;
const allowedDecimals = (decimals: number) =>
  Number.isInteger(decimals) ? Math.max(0, Math.min(6, decimals)) : 0;

/** A cell owns its commit timing and errors, including partially typed values. */
export function cellDecimal(
  raw: string,
  { grouping = false, prefix, suffix }: CellNumberProps = {}
): string | undefined {
  const places = fractionLength(halfWidth(raw));
  const number = readNumber(raw, places, grouping, numberMarks(suffix, prefix));
  if (number.error) return undefined;
  if (number.value == null) return "";
  const value = formatNumber(number.value, places, false, number.digits);
  return Number.isFinite(Number(value)) ? value : undefined;
}

/** Why a decimal from cellDecimal cannot be saved with these settings. */
export function cellDecimalIssue(
  value: string,
  { grouping = false, decimals = "any", min, max }: CellNumberProps,
  messages: NumberFieldMessages
): string | undefined {
  if (!value) return undefined;
  const allowed = decimals === "any" ? Infinity : allowedDecimals(decimals);
  if (fractionLength(value) > allowed)
    return allowed ? messages.maxDecimals(allowed) : messages.integer;
  const scale = Math.max(...[value, min ?? "", max ?? ""].map(fractionLength));
  const amount = (text = "") => parseNumber(text, scale, false).value;
  const number = amount(value)!, low = amount(min), high = amount(max);
  if (low != null && number < low) return messages.min(formatNumber(low, scale, grouping));
  if (high != null && number > high) return messages.max(formatNumber(high, scale, grouping));
  return undefined;
}

/** A value as text for reading, rounded to the decimals. Undefined when it is not a number. */
export function formatCellDecimal(
  text: string,
  { grouping, decimals = "any", prefix = "", suffix = "" }: CellNumberProps
): string | undefined {
  const places = fractionLength(text);
  const { value, digits } = parseNumber(text, places, false);
  if (value == null) return undefined;
  const shown = decimals === "any" ? places : Math.min(places, allowedDecimals(decimals));
  const scale = 10n ** BigInt(places - shown);
  const rounded = ((value < 0n ? -value : value) + scale / 2n) / scale;
  const sign = value < 0n && rounded ? "-" : "";
  // Zeros written in the value stay, but rounding does not add any.
  const amount = formatNumber(rounded, shown, grouping, places > shown ? 0 : digits);
  return `${sign}${prefix}${amount}${suffix}`;
}

export const NumberFieldControl = React.forwardRef<HTMLInputElement, NumberFieldProps & {cellEditor?: boolean}>(
  function NumberField(
    {
      label,
      hideLabel = false,
      hideStepper = false,
      changeOnInput = false,
      cellEditor = false,
      placeholder,
      id,
      name,
      disabled,
      readOnly,
      required,
      requiredMark,
      size: sizeProp,
      helperText,
      error: externalError,
      onValidityChange,
      className,
      classNames,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      value,
      defaultValue = null,
      onValueChange,
      min,
      max,
      step = "1",
      decimals = 0,
      grouping = false,
      unit,
      labelPosition = "top",
      alignment = "end",
      prefix,
      suffix,
      selectOnFocus = false,
      variant = "default",
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) {
    const size = useControlSize(sizeProp);
    const text = useLocale().messages.numberField;
    const effectiveLabelPosition = hideLabel ? "top" : labelPosition;
    const uid = React.useId();
    const inputId = id || `number-${uid}`;
    // For unrestricted decimals all operands still need a common integer scale.
    const initial = (value === undefined ? defaultValue : value) ?? "";
    const precision = (input: string) => decimals === "any"
      ? Math.max(...[input, initial, min, max, step].map(raw => halfWidth(raw ?? "").split(".")[1]?.length ?? 0))
      : allowedDecimals(decimals);
    const [draft, setDraft] = React.useState(() =>
      formatNumberDraft(initial, precision(initial), grouping)
    );
    const places = precision(draft);
    const minParsed = parseNumber(min ?? "", places, false);
    const maxParsed = parseNumber(max ?? "", places, false);
    const stepParsed = parseNumber(step, places, false);
    if (
      [min, max, step].some((limit) => limit?.includes(",")) ||
      minParsed.error ||
      maxParsed.error ||
      stepParsed.error ||
      !stepParsed.value ||
      stepParsed.value <= 0n ||
      (minParsed.value != null &&
        maxParsed.value != null &&
        minParsed.value > maxParsed.value)
    )
      throw new RangeError("유효한 숫자 범위와 step을 지정해주세요.");
    const marks = numberMarks(unit, suffix, prefix);
    const inputRef = React.useRef<HTMLInputElement>(null);
    const [internalError, setError, setErrorAfterPress] =
      useFieldError(inputRef);
    const error = hasFieldError(externalError) ? externalError : internalError;
    const showError = hasFieldError(error);
    const invalid = showError || ariaInvalid === true || ariaInvalid === "true";
    // The value last received or published. The draft may differ until it is confirmed.
    const committed = React.useRef(value === undefined ? defaultValue : value);
    const composing = React.useRef(false);
    const { readEdit, readKey } = useGroupedEdit(draft, edit);
    // An echoed value must not eat a decimal point, trailing zero or the caret.
    const pendingInput = React.useRef<string | null | undefined>(undefined);
    React.useImperativeHandle(ref, () => inputRef.current!);
    const focusPointer = React.useRef<{
      x: number;
      y: number;
      dragged: boolean;
    } | null>(null);
    const previousFormat = React.useRef({ value, places, decimals, grouping });
    // Syncing before paint keeps the previous value from showing after an edit is confirmed.
    useClientLayoutEffect(() => {
      const previous = previousFormat.current;
      const pending = pendingInput.current;
      pendingInput.current = undefined;
      const expected = pending === undefined ? previous.value : pending;
      if (value !== undefined && value !== expected) {
        setDraft(formatNumberDraft(value ?? "", places, grouping));
        setError("");
      } else if (decimals !== previous.decimals || grouping !== previous.grouping) {
        // Preserve the current edit, including exact trailing decimals. A lower precision
        // validates the existing value instead of silently rounding or discarding it.
        setDraft((current) => {
          const precision = Math.max(previous.places, places);
          const parsed = readNumber(current, precision, previous.grouping, marks);
          if (parsed.error || parsed.value == null) return current;
          const formatted = formatNumberDraft(
            formatNumber(parsed.value, precision, false, parsed.digits),
            places,
            grouping
          );
          return current.trim().endsWith(".") && !formatted.endsWith(".")
            ? `${formatted}.`
            : formatted;
        });
        setError("");
      }
      previousFormat.current = { value, places, decimals, grouping };
      if (value !== undefined) committed.current = value;
    }, [value, places, decimals, grouping, draft]);
    useControlFormReset(inputRef, () => {
      if (value === undefined) {
        setDraft(formatNumberDraft(defaultValue ?? "", precision(defaultValue ?? ""), grouping));
        committed.current = defaultValue;
      }
      setError("");
    });
    const parsed = readNumber(draft, places, grouping, marks, text);
    const boundsError = (number: Parsed, scale = places) =>
      number.value != null &&
      minParsed.value != null &&
      number.value < minParsed.value * 10n ** BigInt(scale - places)
        ? text.min(formatNumber(minParsed.value, places, grouping))
        : number.value != null &&
          maxParsed.value != null &&
          number.value > maxParsed.value * 10n ** BigInt(scale - places)
        ? text.max(formatNumber(maxParsed.value, places, grouping))
        : "";
    const validate = (number: Parsed, scale = places) =>
      required && number.empty
        ? text.required
        : number.error || boundsError(number, scale);
    useFieldValidity(
      [inputRef],
      validate(parsed) || "",
      !!(disabled || readOnly),
      onValidityChange
    );
    // A controlled value that rejects an edit stays different, so the edit is published again.
    const publish = (next: string | null) => {
      const current = value === undefined ? committed.current : value;
      if (next === publishedNumber(current)) return;
      committed.current = next;
      onValueChange?.(next);
    };
    function edit(raw: string) {
      setDraft(raw);
      setError("");
      if (!changeOnInput || composing.current || disabled || readOnly) return;
      const scale = Math.max(places, precision(raw));
      const number = readNumber(raw, scale, grouping, marks, text);
      if (validate(number, scale)) return;
      const next = number.value == null ? null : formatNumber(number.value, scale);
      if (value !== undefined && next !== publishedNumber(value)) pendingInput.current = next;
      publish(next);
    }
    const commit = (showError = setError) => {
      if (composing.current || disabled || readOnly) return;
      const result = readNumber(draft, places, grouping, marks, text);
      const message = validate(result) || "";
      showError(message);
      if (message) return;
      const next =
        result.value == null ? null : formatNumber(result.value, places);
      setDraft(
        value !== undefined
          ? formatNumberDraft(value ?? "", places, grouping)
          : result.value == null
          ? ""
          : formatNumber(result.value, places, grouping, result.digits)
      );
      publish(next);
    };
    // False when the value cannot be stepped, which ends a held step button.
    const adjust = (direction: number, multiplier = 1) => {
      if (disabled || readOnly || composing.current) return false;
      const result = readNumber(draft, places, grouping, marks, text);
      if (result.error) {
        setError(result.error);
        return false;
      }
      let next =
        (result.value ?? 0n) +
        BigInt(direction * multiplier) * stepParsed.value!;
      if (minParsed.value != null && next < minParsed.value)
        next = minParsed.value;
      if (maxParsed.value != null && next > maxParsed.value)
        next = maxParsed.value;
      setDraft(
        value !== undefined
          ? formatNumberDraft(value ?? "", places, grouping)
          : formatNumber(next, places, grouping, result.digits)
      );
      setError("");
      publish(formatNumber(next, places));
      return true;
    };
    // A focused step button that reaches a bound disables itself, which would drop
    // keyboard focus to the body. The input takes focus back so arrow keys keep
    // adjusting the value. Focus already moved elsewhere stays where it is, and a
    // controlled value may disable the button on a later render.
    const stepFocus = React.useRef<HTMLButtonElement | null>(null);
    useClientLayoutEffect(() => {
      const button = stepFocus.current;
      if (!button?.disabled) return;
      stepFocus.current = null;
      const owner = button.ownerDocument;
      const active = owner.activeElement;
      if (active === button || active === null || active === owner.body)
        inputRef.current?.focus();
    });
    // Pointer presses keep focus where it was, so only a focused button is tracked.
    const stepFrom = (button: HTMLButtonElement, direction: number) => {
      if (button.ownerDocument.activeElement === button)
        stepFocus.current = button;
      return adjust(direction);
    };
    const press = usePressRepeat(stepFrom);
    const stepProps = (direction: number) => ({
      onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
      onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) =>
        press.start(event, direction),
      onPointerLeave: press.leave,
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        if (!press.isRepeatRelease(event))
          stepFrom(event.currentTarget, direction);
      },
      onBlur: (event: React.FocusEvent<HTMLButtonElement>) => {
        if (!event.currentTarget.disabled && stepFocus.current === event.currentTarget)
          stepFocus.current = null;
      },
    });
    const suffixId = suffix != null ? `${inputId}-suffix` : undefined;
    const helperId = `${inputId}-help`;
    const errorId = `${inputId}-error`;
    const described =
      [
        describedBy,
        helperText && helperId,
        suffixId,
        unit && `${inputId}-unit`,
        showError && errorId,
      ]
        .filter(Boolean)
        .join(" ") || undefined;
    return (
      <div
        {...focusWithin({ onFocus, onBlur })}
        className={rootClasses({
          labelPosition: effectiveLabelPosition,
          hideLabel,
          alignment,
          variant,
          className,
        })}
        data-size={effectiveLabelPosition === "left" ? size : undefined}
      >
        <label
          htmlFor={inputId}
          className={`idsField-label${
            classNames?.label ? ` ${classNames.label}` : ""
          }`}
        >
          {label}
          {required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </label>
        <div className="idsField-body">
          <div className="idsControl idsField-group" data-size={size}>
            {prefix != null && (
              <span
                className="idsField-prefix"
                aria-hidden="true"
                onClick={() => {
                  if (!disabled) inputRef.current?.focus();
                }}
              >
                {prefix}
              </span>
            )}
            <input
              {...dataAttributes(props)}
              ref={inputRef}
              id={inputId}
              name={name}
              type="text"
              role="spinbutton"
              inputMode={places || decimals === "any" ? "decimal" : "numeric"}
              placeholder={placeholder}
              aria-label={hideLabel && typeof label === "string" ? label : undefined}
              className={`idsField-input${
                classNames?.input ? ` ${classNames.input}` : ""
              }`}
              value={draft}
              disabled={disabled}
              readOnly={readOnly}
              required={required}
              aria-invalid={invalid || ariaInvalid}
              aria-describedby={described}
              aria-valuemin={
                minParsed.value == null
                  ? undefined
                  : ariaNumber(minParsed.value, places)
              }
              aria-valuemax={
                maxParsed.value == null
                  ? undefined
                  : ariaNumber(maxParsed.value, places)
              }
              aria-valuenow={
                parsed.value == null || parsed.error || boundsError(parsed)
                  ? undefined
                  : ariaNumber(parsed.value, places)
              }
              aria-valuetext={
                parsed.value == null || parsed.error || boundsError(parsed)
                  ? undefined
                  : `${formatNumber(
                      parsed.value,
                      places,
                      grouping,
                      parsed.digits
                    )}${unit ? ` ${unit}` : ""}`
              }
              onChange={(event) => {
                const { inputType } = event.nativeEvent as InputEvent;
                edit(
                  grouping && !composing.current
                    ? readEdit(event.currentTarget, inputType)
                    : event.currentTarget.value
                );
              }}
              onBlur={() => {
                focusPointer.current = null;
                if (!cellEditor) commit(setErrorAfterPress);
              }}
              onFocus={(event) => {
                if (selectOnFocus && !disabled) event.currentTarget.select();
              }}
              onMouseDown={(event) => {
                focusPointer.current =
                  event.button === 0 &&
                  document.activeElement !== event.currentTarget &&
                  selectOnFocus &&
                  !disabled
                    ? { x: event.clientX, y: event.clientY, dragged: false }
                    : null;
              }}
              onMouseMove={(event) => {
                const pointer = focusPointer.current;
                if (
                  pointer &&
                  Math.hypot(
                    event.clientX - pointer.x,
                    event.clientY - pointer.y
                  ) > 3
                )
                  pointer.dragged = true;
              }}
              onMouseUp={(event) => {
                const pointer = focusPointer.current;
                focusPointer.current = null;
                if (
                  pointer &&
                  !pointer.dragged &&
                  document.activeElement === event.currentTarget &&
                  selectOnFocus &&
                  !disabled
                ) {
                  event.preventDefault();
                  event.currentTarget.select();
                }
              }}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={(event) => {
                composing.current = false;
                if (grouping || changeOnInput) edit(grouping ? readEdit(event.currentTarget) : event.currentTarget.value);
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (grouping) readKey(event);
                const keys: Record<string, [number, number]> = {
                  ArrowUp: [1, 1],
                  ArrowDown: [-1, 1],
                  PageUp: [1, 10],
                  PageDown: [-1, 10],
                };
                if (keys[event.key]) {
                  event.preventDefault();
                  adjust(...keys[event.key]);
                } else if (event.key === "Enter" && !cellEditor) {
                  event.preventDefault();
                  commit();
                }
              }}
            />
            {suffixId && (
              <span id={suffixId} className="idsField-suffix">
                {suffix}
              </span>
            )}
            {unit && (
              <span
                id={`${inputId}-unit`}
                className="idsField-suffix idsNumberField-unit"
              >
                {unit}
              </span>
            )}
            {!hideStepper && (
              <div
                className="idsNumberField-stepper"
                data-cell-editor={cellEditor || undefined}
                onContextMenu={press.preventTouchMenu}
              >
                <button
                  type="button"
                  className="idsNumberField-step"
                  aria-label={text.increase(typeof label === "string" ? label : text.value)}
                  tabIndex={cellEditor ? -1 : undefined}
                  aria-controls={inputId}
                  disabled={
                    disabled ||
                    readOnly ||
                    (parsed.value != null &&
                      maxParsed.value != null &&
                      parsed.value >= maxParsed.value)
                  }
                  {...stepProps(1)}
                >
                  <KeyboardArrowUpIcon />
                </button>
                <button
                  type="button"
                  className="idsNumberField-step"
                  aria-label={text.decrease(typeof label === "string" ? label : text.value)}
                  tabIndex={cellEditor ? -1 : undefined}
                  aria-controls={inputId}
                  disabled={
                    disabled ||
                    readOnly ||
                    (parsed.value != null &&
                      minParsed.value != null &&
                      parsed.value <= minParsed.value)
                  }
                  {...stepProps(-1)}
                >
                  <KeyboardArrowDownIcon />
                </button>
              </div>
            )}
          </div>
          {helperText && (
            <p
              id={helperId}
              className={`idsField-helper${
                classNames?.helperText ? ` ${classNames.helperText}` : ""
              }`}
            >
              {helperText}
            </p>
          )}
          {showError && (
            <p
              id={errorId}
              className={`idsField-helper idsField-error${
                classNames?.error ? ` ${classNames.error}` : ""
              }`}
            >
              {error}
            </p>
          )}
        </div>
      </div>
    );
  }
);

export const NumberField: React.ForwardRefExoticComponent<
  NumberFieldProps & React.RefAttributes<HTMLInputElement>
> = NumberFieldControl;
