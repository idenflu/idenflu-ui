import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { type Size } from "../../shared/types";
import { useValue } from "../../shared/use-value";
import { useFormReset } from "../../shared/use-form-reset";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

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
  /**
   * 선택 표시를 옆으로 이동합니다. 동작 줄이기 설정에서는 즉시 전환합니다.
   * @defaultValue true
   */
  motion?: boolean;
  /**
   * 선택 전환 시간(ms). 0이면 즉시 전환합니다.
   * @defaultValue --motion-fast (120ms)
   */
  motionDuration?: number;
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

function placeIndicator(indicator: HTMLSpanElement, item: HTMLButtonElement) {
  const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = item;
  indicator.style.transform = `translateX(${offsetLeft}px)`;
  indicator.style.top = `${offsetTop}px`;
  indicator.style.width = `${offsetWidth}px`;
  indicator.style.height = `${offsetHeight}px`;
}

function useSelectionMotion(current: string, enabled: boolean) {
  const selected = React.useRef<HTMLButtonElement>(null);
  const previous = React.useRef<HTMLButtonElement | null>(null);
  const indicator = React.useRef<HTMLSpanElement>(null);

  useClientLayoutEffect(() => {
    const from = previous.current;
    const to = selected.current;
    previous.current = to;
    const bar = indicator.current;
    if (!bar) return;

    // Only slide between existing options on the same line.
    if (
      !enabled || !from || !to || from === to || to.disabled ||
      !bar.getAnimations || from.parentElement !== bar.parentElement ||
      from.offsetTop !== to.offsetTop
    ) {
      bar.hidden = true;
      return;
    }

    // On rapid changes, let the running transition retarget from its current position.
    if (bar.hidden) {
      placeIndicator(bar, from);
      bar.hidden = false;
      void bar.offsetWidth; // Establish the starting position before setting the target.
    }
    placeIndicator(bar, to);
    const transitions = bar.getAnimations();
    if (!transitions.length) {
      bar.hidden = true;
      return;
    }
    let active = true;
    Promise.allSettled(transitions.map((animation) => animation.finished)).then(() => {
      if (active) bar.hidden = true;
    });
    return () => {
      active = false;
    };
  }, [current, enabled]);
  return { selected, indicator };
}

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
  motion = true,
  motionDuration,
  className,
}, ref) {
  const size = useControlSize(sizeProp);
  const initial =
    defaultValue ?? options.find((option) => !option.disabled)?.value ?? "";
  const [current, setCurrent, reset] = useValue(value, initial, onValueChange);
  const root = React.useRef<HTMLDivElement>(null);
  const duration = !motion ? 0 : motionDuration;
  const { selected, indicator } = useSelectionMotion(current, !disabled && duration !== 0);
  const style =
    duration !== undefined && Number.isFinite(duration) && duration >= 0
      ? ({ "--_segmented-duration": `${duration}ms` } as React.CSSProperties)
      : undefined;
  useFormReset(root, reset);
  React.useImperativeHandle(ref, () => root.current!, []);

  return (
    <div
      ref={root}
      className={segmentedClasses({ size, className })}
      style={style}
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-size={size}
    >
      {name && (
        <input type="hidden" name={name} value={current} disabled={disabled} />
      )}
      <span ref={indicator} className="idsSegmented-indicator" aria-hidden="true" hidden />
      {options.map((option) => (
        <button
          key={option.value}
          ref={current === option.value ? selected : undefined}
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
