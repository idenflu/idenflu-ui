import * as React from "react";
import { cva } from "class-variance-authority";
import { Size } from "../../shared/types";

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

export const Slider = React.forwardRef<
  HTMLInputElement,
  SliderProps
>(function Slider({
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
  const [internal, setInternal] = React.useState(defaultValue);
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current!, []);
  const initial = React.useRef(defaultValue);
  React.useEffect(() => {
    const form = input.current?.form;
    if (!form || value !== undefined) return;
    let active = true;
    const reset = (event: Event) => {
      queueMicrotask(() => {
        if (active && !event.defaultPrevented) setInternal(initial.current);
      });
    };
    form.addEventListener("reset", reset);
    return () => {
      active = false;
      form.removeEventListener("reset", reset);
    };
  }, [value]);
  const current = value ?? internal;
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
      onChange={(event) => {
        const next = event.currentTarget.valueAsNumber;
        if (value === undefined) setInternal(next);
        onValueChange?.(next);
      }}
    />
  );
});
