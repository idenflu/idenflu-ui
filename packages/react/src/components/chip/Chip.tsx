import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";
import { XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";

/**
 * 진행 중, 검토 중과 안내에는 브랜드를 바꿔도 파란 상태색을 유지하는 info를, 브랜드
 * 강조에는 브랜드 색을 따르는 primary를 사용합니다.
 */
export type ChipColor =
  | "neutral"
  | "info"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger";

/** soft는 연한 배경, outline은 테두리, tintedOutline은 연한 배경과 테두리, fill은 진한 배경입니다. */
export type ChipVariant = "soft" | "outline" | "tintedOutline" | "fill";

/**
 * 버튼으로 표시하는 Chip의 속성입니다. 선택(onClick, onClickCapture, aria-pressed), 삭제
 * (closable, onClose)나 type, form, name, value 같은 버튼 속성을 하나라도 지정하면
 * 버튼이 되고, 모두 생략하면 ChipDisplayProps를 받는 읽기 전용 span이 됩니다. 처리 함수
 * 없이 버튼으로 유지하려면 type="button"을 지정합니다.
 */
export interface ChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * 칩의 크기입니다. 기본 높이는 sm 20px, md 24px, lg 28px입니다.
   * 읽기 전용 칩은 크기를 생략하면 Button 같은 컨트롤 안에서 그 크기를 따릅니다.
   * @defaultValue 읽기 전용은 상위 컨트롤 크기, 그 밖에는 'md'
   */
  size?: Size;
  /**
   * 상태나 분류를 나타내는 색입니다. info는 브랜드를 바꿔도 파란 상태색을 유지하고, primary는
   * 브랜드 색을 따릅니다.
   * @defaultValue 'neutral'
   */
  color?: ChipColor;
  /**
   * outline은 배경이 투명합니다. tintedOutline은 선택·삭제형의 기본 외형과 같은 배경·테두리·글자색을
   * 쓰며, neutral은 배경이 투명합니다.
   * soft는 테두리 없이 연한 배경을, fill은 진한 배경을 씁니다.
   * 모양만 바꾸며 동작은 바꾸지 않습니다.
   * @defaultValue 읽기 전용은 'soft', 선택·삭제형은 기본 테두리
   */
  variant?: ChipVariant;
  /**
   * rounded는 --ids-control-radius를 따르고, pill은 양끝을 둥글게 합니다.
   * @defaultValue 'rounded'
   */
  shape?: "rounded" | "pill";
  /**
   * 라벨 뒤에 삭제 버튼을 표시합니다. 이때 칩 본문은 버튼이 아니며 삭제 버튼만 포커스를
   * 받습니다.
   * @defaultValue onClose를 지정하면 true, 그 밖에는 false
   */
  closable?: boolean;
  /**
   * 삭제 버튼의 접근 가능한 이름입니다. '홍길동 제거'처럼 항목과 동작을 함께 적습니다.
   * @defaultValue aria-label, 없으면 라벨 문자열과 제거 문구
   */
  closeLabel?: string;
  /**
   * 삭제 버튼을 누르면 호출합니다. 칩은 앱이 목록에서 제거합니다.
   * @defaultValue undefined
   */
  onClose?: React.MouseEventHandler<HTMLButtonElement>;
}

/** 읽기 전용 Chip의 속성입니다. 포커스를 받지 않는 span으로 표시합니다. */
export interface ChipDisplayProps
  extends Omit<
      React.HTMLAttributes<HTMLSpanElement>,
      | "color"
      | "onClick"
      | "onClickCapture"
      | "aria-pressed"
      | "tabIndex"
      | "contentEditable"
    >,
    Pick<ChipProps, "size" | "color" | "variant" | "shape"> {
  /**
   * 칩을 흐리게 표시하고 aria-disabled를 설정합니다.
   * @defaultValue false
   */
  disabled?: boolean;
  onClick?: never;
  onClickCapture?: never;
  "aria-pressed"?: never;
  closable?: false;
  onClose?: never;
}

/*
 * The read-only signature comes first so its ref resolves to the span. The
 * button signature stays last: React.ComponentProps<typeof Chip> reads it.
 */
type ChipComponent = {
  (
    props: ChipDisplayProps & React.RefAttributes<HTMLSpanElement>
  ): React.ReactElement | null;
  (
    props: ChipProps & React.RefAttributes<HTMLButtonElement>
  ): React.ReactElement | null;
  displayName?: string;
};

const chipClasses = cva("idsChip-root", {
  variants: {
    color: {
      neutral: "idsChip-neutral",
      info: "idsChip-info",
      primary: "idsChip-primary",
      secondary: "idsChip-secondary",
      success: "idsChip-success",
      warning: "idsChip-warning",
      danger: "idsChip-danger",
    },
    variant: {
      soft: "idsChip-soft",
      outline: "idsChip-outline",
      tintedOutline: "idsChip-tintedOutline",
      fill: "idsChip-fill",
    },
    shape: { rounded: null, pill: "idsChip-pill" },
  },
});

/* Native attributes that only a button takes. Setting one keeps the Chip a button. */
const buttonOnly = [
  "type",
  "form",
  "formAction",
  "formEncType",
  "formMethod",
  "formNoValidate",
  "formTarget",
  "name",
  "value",
] as const;

export const Chip = React.forwardRef<
  HTMLButtonElement | HTMLSpanElement,
  ChipProps
>(function Chip(
  {
    size,
    color = "neutral",
    variant,
    shape = "rounded",
    closable,
    closeLabel,
    onClose,
    className,
    children,
    dangerouslySetInnerHTML,
    disabled,
    onClick,
    onClickCapture,
    style,
    "aria-pressed": pressed,
    ...props
  },
  ref
) {
  const text = useLocale().messages.chip;

  if (closable ?? onClose !== undefined) {
    const label = typeof children === "string" ? children.trim() : "";
    const closeName =
      closeLabel ??
      props["aria-label"] ??
      (label ? text.removeLabel(label) : text.remove);

    return (
      <span
        className={`${chipClasses({ color, variant, shape, className })} idsChip-closable`}
        data-size={size ?? "md"}
        style={style}
        aria-disabled={disabled}
      >
        <span
          className="idsChip-label"
          dangerouslySetInnerHTML={dangerouslySetInnerHTML}
        >
          {children}
        </span>
        <button
          // Safari focuses a clicked button only when it has a tabindex.
          tabIndex={0}
          {...props}
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          disabled={disabled}
          className="idsChip-remove"
          aria-label={closeName}
          onClick={onClose}
        >
          <XIcon />
        </button>
      </span>
    );
  }

  if (
    onClick ||
    onClickCapture ||
    pressed !== undefined ||
    buttonOnly.some((name) => props[name] !== undefined)
  ) {
    return (
      <button
        {...props}
        ref={ref as React.Ref<HTMLButtonElement>}
        type={props.type ?? "button"}
        disabled={disabled}
        aria-pressed={pressed}
        onClick={onClick}
        onClickCapture={onClickCapture}
        dangerouslySetInnerHTML={dangerouslySetInnerHTML}
        data-size={size ?? "md"}
        className={chipClasses({ color, variant, shape, className })}
        style={style}
      >
        {children}
      </button>
    );
  }

  // Read-only: a span that stays outside the tab order and inherits the surrounding size.
  return (
    <span
      {...(props as React.HTMLAttributes<HTMLSpanElement>)}
      ref={ref as React.Ref<HTMLSpanElement>}
      tabIndex={undefined}
      contentEditable={undefined}
      aria-disabled={disabled || undefined}
      dangerouslySetInnerHTML={dangerouslySetInnerHTML}
      {...(size === undefined ? {} : { "data-size": size })}
      className={chipClasses({
        color,
        variant: variant ?? "soft",
        shape,
        className,
      })}
      style={style}
    >
      {children}
    </span>
  );
}) as ChipComponent;
