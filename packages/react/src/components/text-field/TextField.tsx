import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { RequiredMark } from "../../shared/RequiredMark";
import { type Size, type Alignment } from "../../shared/types";
import { type FieldClassNames } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { Icon } from "../icon/Icon";
import { useInputClear } from "./useInputClear";
import { useLocale } from "../locale/LocaleProvider";

/** TextField classNames keys. Same set as every field: label, input, helperText, error. */
export type TextFieldClassNames = FieldClassNames;

// Prop comments are the IDE help and the docs site API table (npm run docs:api).
// Props shared with TextArea in one table keep the same comment in both files.
// See docs/development/component-documentation.md before editing them.
export interface TextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
  /** 입력의 레이블입니다. 문자열이나 React 노드를 전달합니다. */
  label: React.ReactNode;
  /**
   * 화면에서 라벨을 숨기고 접근 가능한 이름은 유지합니다. 숨긴 라벨에는 필수
   * 표시를 그리지 않습니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 필수 입력의 라벨 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다
   * 우선하며, false나 null은 표시와 여백을 없앱니다. 화면 표시만 바꾸고 필수
   * 여부는 required로 정합니다.
   * @defaultValue LocaleProvider의 requiredMark, 없으면 field.required 문구
   */
  requiredMark?: React.ReactNode;
  /**
   * 입력 아래에 도움말을 표시하고 입력의 설명으로 연결합니다.
   * @defaultValue undefined
   */
  helperText?: React.ReactNode;
  /**
   * 입력 아래에 오류 문구를 표시합니다. 값이 있으면 입력에 aria-invalid를
   * 적용하고 오류 문구를 설명으로 연결합니다. undefined, null, 불리언 값과 빈
   * 문자열은 오류가 없는 것으로 봅니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
  /**
   * 입력값 앞에 단위나 아이콘 같은 보조 내용을 표시합니다. prefixDecorative를
   * 지정하지 않으면 입력의 설명으로 연결합니다.
   * @defaultValue undefined
   */
  prefix?: React.ReactNode;
  /**
   * 입력값 뒤에 단위 같은 보조 내용을 표시합니다. suffixDecorative를 지정하지
   * 않으면 입력의 설명으로 연결합니다.
   * @defaultValue undefined
   */
  suffix?: React.ReactNode;
  /**
   * 값이 있을 때 입력 뒤에 지우기 버튼을 표시합니다. type이 text나 search일
   * 때만 적용하며, action을 지정하면 지우기 버튼 대신 action을 표시합니다.
   * 지우기 버튼은 공통 idsField-action 스타일을 사용합니다.
   * @defaultValue type이 'search'이면 true, 그 밖에는 false
   */
  clearable?: boolean;
  /**
   * 입력 뒤에 사용자 지정 동작을 배치하며 지우기 버튼을 대신합니다. password의
   * 값 표시 버튼과는 함께 표시합니다.
   * @defaultValue undefined
   */
  action?: React.ReactNode;
  /**
   * prefix가 아이콘처럼 장식일 때 보조 기술에서 숨기고 입력의 설명에서
   * 제외합니다.
   * @defaultValue false
   * @example
   * ```tsx
   * <TextField label="검색" type="search" prefix={<Icon name="search" />}
   *   prefixDecorative />
   * ```
   */
  prefixDecorative?: boolean;
  /**
   * suffix가 장식일 때 보조 기술에서 숨기고 입력의 설명에서 제외합니다.
   * @defaultValue false
   */
  suffixDecorative?: boolean;
  /**
   * 라벨을 입력 위(top) 또는 왼쪽(left)에 둡니다. hideLabel을 지정하면 위쪽
   * 배치를 사용해 라벨 열을 없앱니다.
   * @defaultValue 'top'
   */
  labelPosition?: "top" | "left";
  /**
   * 입력값의 가로 정렬입니다. start, center, end 중에서 지정합니다.
   * @defaultValue 'start'
   */
  alignment?: Alignment;
  /**
   * 입력 높이를 sm, md, lg 중에서 정합니다. 값을 생략하면 DataGrid 상단 도구처럼
   * 크기를 정하는 상위 컨트롤의 크기를 따르고, 상위 크기가 없으면 md를
   * 사용합니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * default는 테두리로, fill은 채운 배경으로 입력 영역을 구분합니다. fill에
   * 마우스를 올리면 테두리만 강조하고 포커스하면 포커스 링을 표시합니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
  /**
   * 라벨, 입력, 문구를 감싼 바깥 요소(.idsField-root)에 클래스를 추가합니다.
   * 너비나 필드 토큰(--field-*)은 이 클래스에 지정하고, 입력 요소에는
   * classNames.input을 사용합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 기본 클래스 뒤로 클래스를 추가합니다. label은 라벨, input은
   * 실제 입력, helperText와 error는 아래 문구입니다.
   * @defaultValue undefined
   */
  classNames?: TextFieldClassNames;
  /**
   * 네이티브 입력 타입입니다. search는 기본으로 지우기 버튼을 표시하고,
   * password는 값 표시 전환 버튼을 추가합니다.
   * @defaultValue 'text'
   */
  type?: React.HTMLInputTypeAttribute;
}

const groupClasses = cva("idsControl", {
  variants: { grouped: { true: "idsField-group", false: null } },
});

const rootClasses = cva("idsField-root", {
  variants: {
    labelPosition: {
      top: null,
      left: "idsField-horizontal idsControl",
    },
    hideLabel: { true: "idsField-labelHidden", false: null },
    variant: { default: null, fill: "idsField-fill" },
    alignment: {
      start: "idsField-alignStart",
      center: "idsField-alignCenter",
      end: "idsField-alignEnd",
    },
  },
});

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    {
      id,
      label,
      hideLabel = false,
      requiredMark,
      helperText,
      error,
      prefix,
      suffix,
      clearable,
      action,
      prefixDecorative = false,
      suffixDecorative = false,
      labelPosition = "top",
      alignment,
      size: sizeProp,
      variant = "default",
      className,
      classNames,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) {
    const size = useControlSize(sizeProp);
    const generated = React.useId();
    const inputId = id || `field-${generated}`;
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current!);

    const text = useLocale().messages.field;
    const { type, required, disabled } = props;
    const inputType = type?.toLowerCase() || "text";
    const effectiveLabelPosition = hideLabel ? "top" : labelPosition;
    const isSearch = inputType === "search";
    const isPassword = inputType === "password";
    const automaticClear =
      (inputType === "text" || isSearch) &&
      (clearable ?? isSearch) &&
      action == null;
    const fallbackClearLabel = isSearch ? text.clearSearch : text.clearInput;
    const inputClear = useInputClear(inputRef, automaticClear, props);
    const [passwordVisible, setPasswordVisible] = React.useState(false);
    if (passwordVisible && (!isPassword || disabled)) setPasswordVisible(false);

    const grouped =
      prefix != null ||
      suffix != null ||
      action != null ||
      automaticClear ||
      isPassword;
    const helperId = `${inputId}-help`;
    const errorId = `${inputId}-error`;
    const showError = hasFieldError(error);
    const prefixId =
      prefix != null && !prefixDecorative ? `${inputId}-prefix` : undefined;
    const suffixId =
      suffix != null && !suffixDecorative ? `${inputId}-suffix` : undefined;
    const described =
      [
        describedBy,
        prefixId,
        suffixId,
        helperText && helperId,
        showError && errorId,
      ]
        .filter(Boolean)
        .join(" ") || undefined;
    return (
      <div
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
          className={`idsField-label${
            classNames?.label ? ` ${classNames.label}` : ""
          }`}
          htmlFor={inputId}
        >
          {label}
          {required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </label>
        <div className="idsField-body">
          <div
            className={groupClasses({ grouped })}
            data-size={size}
          >
            {prefix && (
              <span
                id={prefixId}
                aria-hidden={prefixDecorative || undefined}
                className="idsField-prefix"
              >
                {prefix}
              </span>
            )}
            <input
              {...props}
              type={passwordVisible ? "text" : type}
              ref={inputRef}
              onChange={inputClear.onChange}
              id={inputId}
              aria-invalid={showError ? true : ariaInvalid}
              aria-describedby={described}
              className={`idsField-input${
                classNames?.input ? ` ${classNames.input}` : ""
              }`}
            />
            {suffix && (
              <span
                id={suffixId}
                aria-hidden={suffixDecorative || undefined}
                className="idsField-suffix"
              >
                {suffix}
              </span>
            )}
            {automaticClear ? (
              <button
                type="button"
                className="idsField-action"
                aria-label={
                  typeof label === "string"
                    ? text.clearLabel(label)
                    : fallbackClearLabel
                }
                hidden={!inputClear.canClear}
                onMouseDown={(event) => event.preventDefault()}
                onClick={inputClear.clear}
              >
                <Icon name="x" />
              </button>
            ) : (
              action
            )}
            {isPassword && (
              <button
                type="button"
                className="idsField-action"
                disabled={disabled}
                aria-controls={inputId}
                aria-label={(passwordVisible
                  ? text.hidePassword
                  : text.showPassword)(
                  typeof label === "string" ? label : text.password
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                <Icon
                  name={passwordVisible ? "visibility-off" : "visibility"}
                />
              </button>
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
