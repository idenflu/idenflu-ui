import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { type Size } from "../../shared/types";
import { useValue } from "../../shared/use-value";
import { useFormReset } from "../../shared/use-form-reset";

export interface SegmentedOption {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedProps {
  options: readonly SegmentedOption[];
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
  size?: Size;
  className?: string;
}

const segmentedClasses = cva("idsControl idsSegmented-root", {
  variants: {
    size: {
      sm: "idsSegmented-sm",
      md: "idsSegmented-md",
      lg: "idsSegmented-lg",
    },
  },
});

export const Segmented = React.forwardRef<
  HTMLDivElement,
  SegmentedProps
>(function Segmented({
  options,
  label,
  value,
  defaultValue,
  onValueChange,
  name,
  disabled,
  size: sizeProp,
  className,
}, ref) {
  const size = useControlSize(sizeProp);
  const initial =
    defaultValue ?? options.find((option) => !option.disabled)?.value ?? "";
  const [current, setCurrent, reset] = useValue(value, initial, onValueChange);
  const root = React.useRef<HTMLDivElement>(null);
  useFormReset(root, reset);
  React.useImperativeHandle(ref, () => root.current!, []);

  return (
    <div
      ref={root}
      className={segmentedClasses({ size, className })}
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-size={size}
    >
      {name && (
        <input type="hidden" name={name} value={current} disabled={disabled} />
      )}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="idsSegmented-item"
          aria-pressed={current === option.value}
          disabled={disabled || option.disabled}
          onClick={() => setCurrent(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
});
