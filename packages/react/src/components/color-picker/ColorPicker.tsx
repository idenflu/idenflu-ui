import * as React from "react";
import { cva } from "class-variance-authority";
import { CheckIcon, KeyboardArrowDownIcon } from "../../icons";
import { useControlSize } from "../../shared/control-size";
import { hasFieldError } from "../../shared/field-error";
import { type BaseField, type FieldClassNames } from "../../shared/field-types";
import { dataAttributes, focusWithin } from "../../shared/forwarded-props";
import { halfWidth } from "../../shared/input-text";
import { RequiredMark } from "../../shared/RequiredMark";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useControlFormReset } from "../../shared/use-control-form-reset";
import { useFieldError } from "../../shared/use-field-error";
import { useFieldValidity } from "../../shared/use-field-validity";
import { useValue } from "../../shared/use-value";
import { enMessages, koMessages } from "../locale/color-picker-messages";
import { useGroupMessages } from "../locale/locale-context";
import { Popover } from "../popover/Popover";
import { Slider } from "../slider/Slider";

/** 추천 색입니다. 문자열은 HEX 코드를 이름으로 쓰고, 객체는 label을 함께 표시합니다. */
export type ColorPickerOption = string | { value: string; label: string };

export interface ColorPickerClassNames extends FieldClassNames {
  /** 색상 목록을 표시하는 팝업입니다. */
  popup?: string;
}

export interface ColorPickerProps extends BaseField {
  /**
   * 부모가 관리하는 확정 색상입니다. #RRGGBB, alpha를 켜면 #RRGGBBAA를 사용하며 빈 값은
   * 빈 문자열입니다. onValueChange에서 부모 상태를 갱신하세요.
   * @defaultValue undefined
   */
  value?: string;
  /**
   * 값을 필드가 관리할 때의 초깃값입니다. 폼을 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue ''
   */
  defaultValue?: string;
  /**
   * 팔레트, 최근 색, 직접 입력, 불투명도 조절로 확정한 색을 소문자 #rrggbb로 전달합니다.
   * alpha를 켜면 항상 #rrggbbaa이며, 값을 비우면 빈 문자열입니다. 형식이 잘못된 입력은
   * 전달하지 않습니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string) => void;
  /**
   * 투명도 편집을 켭니다. #RGBA와 #RRGGBBAA 입력을 허용하고 불투명도 조절을 표시합니다.
   * @defaultValue false
   */
  alpha?: boolean;
  /**
   * 추천 색 목록입니다. 빈 배열이면 추천 색을 표시하지 않습니다. alpha를 켠 상태에서
   * 투명도가 없는 색을 고르면 현재 불투명도를 유지합니다.
   * @defaultValue 기본 8색
   */
  palette?: readonly ColorPickerOption[];
  /**
   * 부모가 보관하는 최근 사용 색입니다. 앞에 있는 색이 가장 최근입니다.
   * @defaultValue undefined
   */
  recentColors?: readonly string[];
  /**
   * 최근 색을 필드가 관리할 때의 초깃값입니다. 폼을 초기화해도 최근 색은 유지합니다.
   * @defaultValue []
   */
  defaultRecentColors?: readonly string[];
  /**
   * 색을 확정할 때 중복을 없앤 새 최근 색 목록을 전달합니다. 저장 위치와 보관 기간은
   * 앱에서 정합니다.
   * @defaultValue undefined
   */
  onRecentColorsChange?: (colors: string[]) => void;
  /**
   * 보관하고 표시할 최근 색의 최대 개수입니다. 0이면 최근 색을 표시하지 않습니다.
   * @defaultValue 8
   */
  maxRecentColors?: number;
  /**
   * 값이 비어 있을 때의 입력 안내입니다.
   * @defaultValue '#RRGGBB', alpha를 켜면 '#RRGGBBAA'
   */
  placeholder?: string;
  /**
   * default는 테두리로, fill은 채운 배경과 얇은 하단선으로 입력 영역을 구분합니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
  /**
   * 내부 요소에 클래스를 추가합니다. label, input, helperText, error, popup 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: ColorPickerClassNames;
}

const defaultPalette: readonly ColorPickerOption[] = [
  "#1f6feb", "#0f766e", "#15803d", "#b45309",
  "#c2410c", "#b91c1c", "#7c3aed", "#475569",
];

/**
 * Lowercase #rrggbb, or #rrggbbaa with alpha. The # is optional and short forms
 * expand. A code with transparency is not a color of an opaque field.
 */
function parseColor(text: string, alpha: boolean): string | null {
  let digits = /^#?([\da-f]{3,8})$/i.exec(halfWidth(text).trim())?.[1].toLowerCase();
  if (!digits) return null;
  if (digits.length === 3 || (alpha && digits.length === 4))
    digits = [...digits].map((digit) => digit + digit).join("");
  if (digits.length === 6) return `#${digits}${alpha ? "ff" : ""}`;
  return alpha && digits.length === 8 ? `#${digits}` : null;
}

/** Whether a code states its own transparency. */
const statesAlpha = (text: string) => [4, 8].includes(halfWidth(text).trim().replace(/^#/, "").length);

const opacityOf = (color: string) => Math.round((parseInt(color.slice(7) || "ff", 16) / 255) * 100);

const rootClasses = cva("idsField-root", {
  variants: {
    labelPosition: {
      top: null,
      left: "idsField-horizontal idsControl",
    },
    hideLabel: { true: "idsField-labelHidden", false: null },
    variant: { default: null, fill: "idsField-fill" },
  },
});

function Swatch({ color }: { color: string }) {
  return (
    <span className="idsColorPicker-swatch" data-empty={!color || undefined} aria-hidden="true">
      <span className="idsColorPicker-color" style={color ? { backgroundColor: color } : undefined} />
    </span>
  );
}

/** A HEX field with a popup of suggested and recent colors. ref is the input. */
export const ColorPicker = React.forwardRef<HTMLInputElement, ColorPickerProps>(
  function ColorPicker(
    {
      label,
      hideLabel = false,
      requiredMark,
      helperText,
      error: externalError,
      onValidityChange,
      size: sizeProp,
      variant = "default",
      labelPosition = "top",
      className,
      classNames,
      id,
      name,
      disabled = false,
      readOnly = false,
      required = false,
      value,
      defaultValue = "",
      onValueChange,
      alpha = false,
      palette = defaultPalette,
      recentColors,
      defaultRecentColors = [],
      onRecentColorsChange,
      maxRecentColors = 8,
      placeholder,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) {
    const size = useControlSize(sizeProp);
    const text = useGroupMessages("colorPicker", koMessages, enMessages);
    const uid = React.useId();
    const inputId = id || `color-${uid}`;
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current!);
    const effectiveLabelPosition = hideLabel ? "top" : labelPosition;

    const [current, setCurrent, resetValue] = useValue(value, defaultValue, onValueChange);
    const parsed = current ? parseColor(current, alpha) : "";
    // What the input shows and what the preview and the form use. They differ only for a value
    // that the app passed in a form this field cannot hold.
    const shown = parsed ?? current;
    const color = parsed ?? "";
    // The typed text until it is confirmed or cancelled.
    const [draft, setDraft] = React.useState<string | null>(null);
    const display = draft ?? shown;

    const [storedRecent, setStoredRecent] = useValue<readonly string[]>(
      recentColors,
      defaultRecentColors,
      (next) => onRecentColorsChange?.([...next])
    );
    const limit = Math.max(0, Math.floor(maxRecentColors) || 0);
    const recent = [...new Set(storedRecent.map((item) => parseColor(item, alpha)))]
      .filter((item): item is string => item !== null)
      .slice(0, limit);
    const record = (next: string) => {
      if (!next || !limit) return;
      setStoredRecent([next, ...recent.filter((item) => item !== next)].slice(0, limit));
    };

    const [internalError, setError, setErrorAfterPress] = useFieldError(inputRef);
    const validate = (input: string) => {
      if (!input.trim()) return required ? text.required : "";
      return parseColor(input, alpha) ? "" : text.invalid(alpha);
    };
    useFieldValidity([inputRef], validate(display), disabled || readOnly, onValidityChange);
    const error = hasFieldError(externalError) ? externalError : internalError;
    const showError = hasFieldError(error);

    // A color counts as recent once it is the value, so a controlled field that rejects it records nothing.
    const pending = React.useRef<string | null>(null);
    const previous = React.useRef(shown);
    useClientLayoutEffect(() => {
      if (previous.current === shown) return;
      previous.current = shown;
      setDraft(null);
      setError("");
      if (pending.current === shown) record(shown);
      pending.current = null;
    }, [shown]);
    const choose = (next: string) => {
      setDraft(null);
      setError("");
      if (next === shown) record(next);
      else {
        pending.current = next;
        setCurrent(next);
      }
    };

    const commit = (show = setError) => {
      if (disabled || readOnly) return;
      const message = validate(display);
      show(message);
      if (message || draft === null) return;
      choose(draft.trim() ? parseColor(draft, alpha)! : "");
    };

    const [open, setOpen] = React.useState(false);
    const locked = disabled || readOnly;
    if (open && locked) setOpen(false);
    // Opacity changes on every step of the slider, so only the value left on close is recent.
    const adjusted = React.useRef(false);
    const setPopup = (next: boolean) => {
      if (!next && adjusted.current) {
        adjusted.current = false;
        record(color);
      }
      setOpen(next);
    };
    const pick = (next: string) => {
      adjusted.current = false;
      choose(next);
      if (!alpha) setOpen(false);
    };
    const setOpacity = (percent: number) => {
      const next = `${color.slice(0, 7)}${Math.round((percent * 255) / 100).toString(16).padStart(2, "0")}`;
      if (next === color) return;
      adjusted.current = true;
      setDraft(null);
      setError("");
      setCurrent(next);
    };

    useControlFormReset(inputRef, () => {
      pending.current = null;
      adjusted.current = false;
      resetValue();
      setDraft(null);
      setError("");
    });

    const options = palette.flatMap((option) => {
      const { value: code, label: optionLabel } =
        typeof option === "string" ? { value: option, label: undefined } : option;
      const full = parseColor(code, alpha);
      if (!full) return [];
      // Without its own transparency an option keeps the one in use.
      const keeps = alpha && !statesAlpha(code);
      const next = keeps && color ? full.slice(0, 7) + color.slice(7) : full;
      return [{ next, code: keeps ? full.slice(0, 7) : full, label: optionLabel }];
    });
    const chosenName = options.find((option) => option.next === color)?.label;

    const swatchButton = (key: string, next: string, code: string, optionLabel?: string) => (
      <button
        key={key}
        type="button"
        className="idsColorPicker-option"
        aria-label={optionLabel ? `${optionLabel} ${code}` : code}
        aria-pressed={next === color}
        title={code}
        onClick={() => pick(next)}
      >
        <Swatch color={next} />
        <span className="idsColorPicker-name">{optionLabel ?? code}</span>
        {next === color && <CheckIcon className="idsColorPicker-check" />}
      </button>
    );

    const textLabel = typeof label === "string" ? label : undefined;
    const helperId = `${inputId}-help`;
    const errorId = `${inputId}-error`;
    const described =
      [describedBy, helperText && helperId, showError && errorId].filter(Boolean).join(" ") || undefined;
    return (
      <div
        {...focusWithin({ onFocus, onBlur })}
        className={rootClasses({ labelPosition: effectiveLabelPosition, hideLabel, variant, className })}
        data-size={effectiveLabelPosition === "left" ? size : undefined}
      >
        <label
          htmlFor={inputId}
          className={`idsField-label${classNames?.label ? ` ${classNames.label}` : ""}`}
        >
          {label}
          {required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </label>
        <div className="idsField-body">
          <div className="idsControl idsField-group" data-size={size}>
            <span className="idsField-prefix idsColorPicker-preview">
              <Swatch color={color} />
            </span>
            <input
              {...dataAttributes(props)}
              ref={inputRef}
              id={inputId}
              type="text"
              dir="ltr"
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              className={`idsField-input${classNames?.input ? ` ${classNames.input}` : ""}`}
              value={display}
              placeholder={placeholder ?? (alpha ? "#RRGGBBAA" : "#RRGGBB")}
              disabled={disabled}
              readOnly={readOnly}
              required={required}
              aria-invalid={showError ? true : ariaInvalid}
              aria-describedby={described}
              onChange={(event) => {
                setDraft(event.currentTarget.value);
                setError("");
              }}
              onBlur={() => commit(setErrorAfterPress)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Enter") {
                  event.preventDefault();
                  commit();
                } else if (event.key === "Escape" && (draft !== null || internalError)) {
                  // Cancels the typing only, so a surrounding dialog stays open.
                  event.preventDefault();
                  event.stopPropagation();
                  setDraft(null);
                  setError("");
                }
              }}
            />
            <Popover
              open={open && !locked}
              onOpenChange={setPopup}
              placement="bottom-end"
              label={textLabel ? text.popup(textLabel) : text.popupUnnamed}
              classNames={{ popup: classNames?.popup }}
              trigger={
                <button
                  type="button"
                  className="idsField-action idsColorPicker-trigger"
                  aria-label={textLabel ? text.open(textLabel) : text.openUnnamed}
                  disabled={locked}
                >
                  <KeyboardArrowDownIcon />
                </button>
              }
            >
              <div className="idsColorPicker-content">
                <div className="idsColorPicker-current">
                  <Swatch color={color} />
                  <span>{text.selected}</span>
                  <output>{color ? [chosenName, color].filter(Boolean).join(" ") : text.none}</output>
                </div>
                {options.length > 0 && (
                  <div className="idsColorPicker-section" role="group" aria-labelledby={`${inputId}-palette`}>
                    <span id={`${inputId}-palette`} className="idsColorPicker-sectionTitle">
                      {text.palette}
                    </span>
                    <div className="idsColorPicker-grid">
                      {options.map((option, index) =>
                        swatchButton(`${index}-${option.code}`, option.next, option.code, option.label)
                      )}
                    </div>
                  </div>
                )}
                {recent.length > 0 && (
                  <div className="idsColorPicker-section" role="group" aria-labelledby={`${inputId}-recent`}>
                    <span id={`${inputId}-recent`} className="idsColorPicker-sectionTitle">
                      {text.recent}
                    </span>
                    <div className="idsColorPicker-grid">
                      {recent.map((item) => swatchButton(item, item, item))}
                    </div>
                  </div>
                )}
                {alpha && (
                  <Slider
                    label={`${text.opacity} ${opacityOf(color)}%`}
                    aria-valuetext={`${opacityOf(color)}%`}
                    min={0}
                    max={100}
                    value={opacityOf(color)}
                    disabled={!color}
                    onValueChange={setOpacity}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.preventDefault();
                    }}
                  />
                )}
              </div>
            </Popover>
          </div>
          {helperText && (
            <p
              id={helperId}
              className={`idsField-helper${classNames?.helperText ? ` ${classNames.helperText}` : ""}`}
            >
              {helperText}
            </p>
          )}
          {showError && (
            <p
              id={errorId}
              className={`idsField-helper idsField-error${classNames?.error ? ` ${classNames.error}` : ""}`}
            >
              {error}
            </p>
          )}
        </div>
        {name !== undefined && <input type="hidden" name={name} value={color} disabled={disabled} />}
      </div>
    );
  }
);
