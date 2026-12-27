import * as React from "react";
import { cva } from "class-variance-authority";
import { Size } from "../../shared/types";
import type { FieldClassNames } from "../../shared/field-types";
import { useControlFormReset } from "../../shared/use-control-form-reset";
import { useValue } from "../../shared/use-value";

export interface SliderProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "defaultValue" | "onChange" | "size"
  > {
  /**
   * 입력과 연결할 라벨입니다. 생략하면 aria-label이나 aria-labelledby로 이름을 지정합니다.
   * @defaultValue undefined
   */
  label?: React.ReactNode;
  /**
   * 화면에서 라벨을 숨기고 접근 가능한 이름은 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 가장 바깥 요소에 클래스를 추가합니다. label이 있으면 필드를 감싼 요소, 없으면 입력입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. label, input 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: SliderClassNames;
  /**
   * 트랙과 손잡이의 크기입니다.
   * @defaultValue 'md'
   */
  size?: Size;
  /**
   * 외부 상태로 관리하는 값입니다. onValueChange로 받은 값을 반영합니다.
   * @defaultValue undefined
   */
  value?: number;
  /**
   * value를 지정하지 않을 때의 초기값입니다. 폼을 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue 0
   */
  defaultValue?: number;
  /**
   * 사용자가 값을 바꾸면 숫자로 전달합니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: number) => void;
}

export type SliderClassNames = Pick<FieldClassNames, "label" | "input">;

const sliderClasses = cva("idsSlider-root idsControl");
const valueKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"];
const fieldClasses = cva("idsField-root", {
  variants: { hideLabel: { true: "idsField-labelHidden", false: null } },
});

/** Range input. With label it renders the shared field label. ref is always the input. */
export const Slider = React.forwardRef<
  HTMLInputElement,
  SliderProps
>(function Slider({
  label,
  hideLabel = false,
  size = "md",
  value,
  defaultValue = 0,
  onValueChange,
  min = 0,
  max = 100,
  className,
  classNames,
  style,
  ...props
}, ref) {
  const [current, setValue, reset] = useValue(
    value,
    defaultValue,
    onValueChange
  );
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current!, []);
  useControlFormReset(input, reset);
  const generatedId = React.useId();
  const labelled = label != null;
  const inputId = labelled ? props.id || `slider-${generatedId}` : props.id;
  const low = Number(min),
    high = Number(max);
  const percent =
    high > low
      ? Math.max(0, Math.min(100, ((current - low) / (high - low)) * 100))
      : 0;
  const sliderStyle: React.CSSProperties & {
    "--_ids-slider-fill": string;
    "--_ids-slider-fill-position": string;
  } = {
    ...style,
    "--_ids-slider-fill": `${percent}%`,
    "--_ids-slider-fill-position": `calc(${percent}% + ${12 * (0.5 - percent / 100)}px)`,
  };

  const control = (
    <input
      {...props}
      id={inputId}
      ref={input}
      type="range"
      className={sliderClasses({
        className: [labelled ? undefined : className, classNames?.input]
          .filter(Boolean)
          .join(" "),
      })}
      min={min}
      max={max}
      value={current}
      style={sliderStyle}
      data-size={size}
      aria-readonly={props.readOnly || props["aria-readonly"]}
      // A range input ignores readonly, so the keys and the pointer that move it stop here.
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (props.readOnly && valueKeys.includes(event.key)) event.preventDefault();
      }}
      onPointerDown={(event) => {
        props.onPointerDown?.(event);
        if (!props.readOnly || props.disabled) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
      }}
      // React puts the value back when a touch or assistive technology still moves it.
      onChange={(event) => {
        if (!props.readOnly) setValue(event.currentTarget.valueAsNumber);
      }}
    />
  );
  if (!labelled) return control;
  return (
    <div className={fieldClasses({ hideLabel, className })}>
      <label
        className={`idsField-label${
          classNames?.label ? ` ${classNames.label}` : ""
        }`}
        htmlFor={inputId}
      >
        {label}
      </label>
      {control}
    </div>
  );
});
