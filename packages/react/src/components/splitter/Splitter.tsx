import * as React from "react";
import { cva } from "class-variance-authority";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useValue } from "../../shared/use-value";

export interface SplitterProps extends FocusWithinProps {
  /** Accessible name for the movable separator. */
  label: string;
  start: React.ReactNode;
  end: React.ReactNode;
  /** Percentage of the available panel width assigned to the start panel. */
  value?: number;
  /** Initial percentage and reset target, including in controlled mode. */
  defaultValue?: number;
  min?: number;
  max?: number;
  /** Percentage points per arrow key press. */
  step?: number;
  onValueChange?: (value: number) => void;
  /**
   * 크기 조절 손잡이의 id입니다. data-* 속성도 손잡이에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
  className?: string;
}

const splitter = cva("idsSplitter-root");
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

interface Drag {
  id: number;
  x: number;
  value: number;
  scale: number;
}

/** Two resizable panels. The forwarded ref points to the keyboard handle. */
export const Splitter = React.forwardRef<HTMLDivElement, SplitterProps>(
  function Splitter({
    label, start, end, value, defaultValue = 50, min = 10, max = 90,
    step = 1, onValueChange, id, className, onFocus, onBlur, ...rest
  }, ref) {
    const startId = React.useId();
    const drag = React.useRef<Drag | null>(null);
    const [dragging, setDragging] = React.useState(false);
    const low = Number.isFinite(min) ? clamp(min, 0, 100) : 10;
    const high = clamp(Number.isFinite(max) ? max : 90, low, 100);
    const initial = clamp(Number.isFinite(defaultValue) ? defaultValue : 50, low, high);
    const [raw, update] = useValue(value, initial, onValueChange);
    const current = Number.isFinite(raw) ? clamp(raw, low, high) : initial;
    const increment = Number.isFinite(step) && step > 0 ? step : 1;

    function change(next: number) {
      const bounded = clamp(next, low, high);
      if (bounded !== current) update(bounded);
    }

    function direction(handle: HTMLElement) {
      return handle.ownerDocument.defaultView?.getComputedStyle(handle).direction === "rtl" ? -1 : 1;
    }

    function keyDown(event: React.KeyboardEvent<HTMLDivElement>) {
      let next: number;
      switch (event.key) {
        case "ArrowLeft":
        case "ArrowRight": {
          const delta = (event.key === "ArrowRight" ? 1 : -1) * direction(event.currentTarget);
          next = Number((current + delta * increment).toFixed(8));
          break;
        }
        case "Home": next = low; break;
        case "End": next = high; break;
        case "Enter": next = initial; break;
        default: return;
      }
      event.preventDefault();
      change(next);
    }

    function begin(event: React.PointerEvent<HTMLDivElement>) {
      if (event.button !== 0 || drag.current) return;
      const handle = event.currentTarget;
      const width = handle.previousElementSibling!.getBoundingClientRect().width +
        handle.nextElementSibling!.getBoundingClientRect().width;
      if (!width) return;
      handle.focus({ preventScroll: true });
      handle.setPointerCapture(event.pointerId);
      // Keep the grab point fixed. The handle itself takes no share of the ratio.
      drag.current = {
        id: event.pointerId, x: event.clientX, value: current,
        scale: direction(handle) * 100 / width,
      };
      setDragging(true);
    }

    function move(event: React.PointerEvent<HTMLDivElement>) {
      const active = drag.current;
      if (active?.id !== event.pointerId) return;
      change(Math.round(active.value + (event.clientX - active.x) * active.scale));
    }

    function finish(event: React.PointerEvent<HTMLDivElement>) {
      if (drag.current?.id !== event.pointerId) return;
      drag.current = null;
      setDragging(false);
    }

    return (
      <div
        className={splitter({ className })}
        style={{ gridTemplateColumns: `minmax(0, ${current}fr) auto minmax(0, ${100 - current}fr)` }}
        {...focusWithin({ onFocus, onBlur })}
      >
        <div className="idsSplitter-panel" id={startId}>{start}</div>
        <div
          {...dataAttributes(rest)}
          ref={ref}
          id={id}
          role="separator"
          tabIndex={0}
          className="idsSplitter-handle"
          data-dragging={dragging || undefined}
          aria-label={label}
          aria-orientation="vertical"
          aria-controls={startId}
          aria-valuemin={low}
          aria-valuemax={high}
          aria-valuenow={current}
          aria-valuetext={current + "%"}
          onKeyDown={keyDown}
          onDoubleClick={() => change(initial)}
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        >
          <span className="idsSplitter-grip" aria-hidden="true" />
        </div>
        <div className="idsSplitter-panel">{end}</div>
      </div>
    );
  }
);
