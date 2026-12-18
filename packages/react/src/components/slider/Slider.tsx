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
  size?: Size;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
}

const sliderClasses = cva("idsSlider-root idsControl");

export const Slider = ({
  size = "md",
  value,
  defaultValue = 0,
  onValueChange,
  min = 0,
  max = 100,
  className,
  style,
  ...props
}: SliderProps) => {
  const [current, setValue, reset] = useValue(
    value,
    defaultValue,
    onValueChange
  );
  const input = React.useRef<HTMLInputElement>(null);
  useControlFormReset(input, reset);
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

  return (
    <input
      {...props}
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
};
