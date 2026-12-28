import * as React from "react";
import { cva } from "class-variance-authority";
import { RequiredMark } from "../../shared/RequiredMark";
import { type FieldClassNames, type LabelPositionProps } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { useControlSize } from "../../shared/control-size";
import { type Alignment, type Size } from "../../shared/types";

// These props share one docs table with TextField, so their comments match the
// TextField comments. npm run check:api reports a mismatch by prop name.
export interface TextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>, LabelPositionProps {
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
   * 입력값의 가로 정렬입니다. start, center, end 중에서 지정합니다.
   * @defaultValue 'start'
   */
  alignment?: Alignment;
  /**
   * 입력의 여백과 왼쪽 라벨의 높이를 sm, md, lg 중에서 정합니다. 같은 크기의
   * TextField와 글자 시작 위치가 맞으며, 높이는 rows로 정합니다. 값을 생략하면
   * 크기를 정하는 상위 컨트롤의 크기를 따르고, 상위 크기가 없으면 md를
   * 사용합니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * 입력한 내용에 맞춰 높이를 늘리고 줄입니다. rows를 지정하면 그 줄 수보다 낮아지지
   * 않고, 크기 조절 손잡이는 표시하지 않습니다. CSS field-sizing을 지원하지 않는
   * 브라우저에서는 rows 높이로 표시하고 손잡이로 조절합니다.
   * @defaultValue false
   */
  autoHeight?: boolean;
  /**
   * autoHeight로 늘어날 최대 줄 수입니다. 넘는 내용은 입력 안에서 스크롤합니다.
   * 생략하면 내용만큼 늘어납니다.
   * @defaultValue undefined
   */
  maxRows?: number;
  /**
   * default는 테두리로, fill은 채운 배경과 얇은 하단선으로 입력 영역을 구분합니다.
   * fill에 마우스를 올리면 전체 테두리를, 포커스하면 포커스 링을 표시합니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
  /**
   * 라벨, 입력, 문구를 감싼 바깥 요소(.idsField-root)에 클래스를 추가합니다.
   * 너비나 필드 토큰(--ids-field-*)은 이 클래스에 지정하고, 입력 요소에는
   * classNames.input을 사용합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 기본 클래스 뒤로 클래스를 추가합니다. label은 라벨, input은
   * 실제 입력, helperText와 error는 아래 문구입니다.
   * @defaultValue undefined
   */
  classNames?: FieldClassNames;
}

const rootClasses = cva("idsControl idsField-root idsTextArea-root", {
  variants: {
    alignment: {
      start: "idsField-alignStart",
      center: "idsField-alignCenter",
      end: "idsField-alignEnd",
    },
    autoHeight: { true: "idsTextArea-autoHeight", false: null },
    hideLabel: { true: "idsField-labelHidden", false: null },
    labelPosition: { top: null, left: "idsField-horizontal" },
    variant: { default: null, fill: "idsField-fill" },
  },
});

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(
    {
      id,
      label,
      hideLabel = false,
      labelPosition = "top",
      requiredMark,
      helperText,
      error,
      alignment,
      size: sizeProp,
      autoHeight = false,
      maxRows,
      variant = "default",
      className,
      classNames,
      style,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) {
    const size = useControlSize(sizeProp);
    const generated = React.useId();
    const inputId = id || `textarea-${generated}`;
    const helperId = `${inputId}-help`;
    const errorId = `${inputId}-error`;
    const showError = hasFieldError(error);
    const effectiveLabelPosition = hideLabel ? "top" : labelPosition;
    // field-sizing ignores rows, so the stylesheet counts the lines itself.
    const lines = autoHeight
      ? { "--_ids-textarea-rows": props.rows, "--_ids-textarea-max-rows": maxRows, ...style }
      : style;
    const described =
      [describedBy, helperText != null && helperId, showError && errorId]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div
        className={rootClasses({
          labelPosition: effectiveLabelPosition,
          alignment,
          autoHeight,
          hideLabel,
          variant,
          className,
        })}
        data-size={size}
      >
        <label
          className={`idsField-label${
            classNames?.label ? ` ${classNames.label}` : ""
          }`}
          htmlFor={inputId}
        >
          {label}
          {props.required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </label>
        <textarea
          {...props}
          ref={ref}
          id={inputId}
          style={lines as React.CSSProperties | undefined}
          aria-describedby={described}
          aria-invalid={showError ? true : ariaInvalid}
          className={`idsField-input idsTextArea-input${
            classNames?.input ? ` ${classNames.input}` : ""
          }`}
        />
        {helperText != null && (
          <p
            className={`idsField-helper${
              classNames?.helperText ? ` ${classNames.helperText}` : ""
            }`}
            id={helperId}
          >
            {helperText}
          </p>
        )}
        {showError && (
          <p
            className={`idsField-helper idsField-error${
              classNames?.error ? ` ${classNames.error}` : ""
            }`}
            id={errorId}
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);
