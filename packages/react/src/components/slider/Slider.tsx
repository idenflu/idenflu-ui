import * as React from "react";
import { cva } from "class-variance-authority";
import { Size } from "../../shared/types";
import { useControlFormReset } from "../../shared/use-control-form-reset";
import { useValue } from "../../shared/use-value";

export interface SliderProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "defaultValue" | "onChange" | "size"
  > {
  /** Field label linked to the range input. Without it, name the input with aria-label or aria-labelledby. */
  label?: React.ReactNode;
  /** Keep the label accessible while hiding it visually. */
  hideLabel?: boolean;
  size?: Size;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
}

const sliderClasses = cva("idsSlider-root idsControl");
const fieldClasses = cva("idsField-root idsSlider-field", {
  variants: { hideLabel: { true: "idsField-labelHidden", false: null } },
});

/** Range input. With label it renders the shared field label; className stays on the input. ref is the input. */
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
    "--fill": string;
    "--fill-position": string;
  } = {
    ...style,
    "--fill": `${percent}%`,
    "--fill-position": `calc(${percent}% + ${12 * (0.5 - percent / 100)}px)`,
  };

  const control = (
    <input
      {...props}
      id={inputId}
      ref={input}
      type="range"
      className={sliderClasses({ className })}
      min={min}
      max={max}
      value={current}
      style={sliderStyle}
      data-size={size}
      onChange={(event) => setValue(event.currentTarget.valueAsNumber)}
    />
  );
  if (!labelled) return control;
  return (
    <div className={fieldClasses({ hideLabel })}>
      <label className="idsField-label" htmlFor={inputId}>
        {label}
      </label>
      {control}
    </div>
  );
});
