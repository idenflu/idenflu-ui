import * as React from "react";
import { cva } from "class-variance-authority";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useValue } from "../../shared/use-value";

export interface SplitterProps extends FocusWithinProps {
  /** 크기 조절 손잡이의 접근 가능한 이름입니다. 조절할 영역을 알 수 있게 적습니다. */
  label: string;
  /** 비율의 기준이 되는 첫 패널입니다. 오른쪽에서 왼쪽으로 읽는 화면에서는 오른쪽에 놓입니다. */
  start: React.ReactNode;
  /** 남은 너비를 차지하는 두 번째 패널입니다. */
  end: React.ReactNode;
  /**
   * 앱이 관리하는 첫 패널의 너비 비율(%)입니다. 손잡이를 뺀 두 패널의 너비가 기준입니다.
   * @defaultValue undefined
   */
  value?: number;
  /**
   * 처음 비율이며 손잡이에서 Enter를 누르거나 더블클릭하면 돌아갈 값입니다. value를 지정해도
   * 복귀 값으로 사용합니다.
   * @defaultValue 50
   */
  defaultValue?: number;
  /**
   * 첫 패널의 최소 비율(%)입니다.
   * @defaultValue 10
   */
  min?: number;
  /**
   * 첫 패널의 최대 비율(%)입니다. min보다 작으면 min을 사용합니다.
   * @defaultValue 90
   */
  max?: number;
  /**
   * 방향키를 한 번 누를 때 바뀌는 비율(%p)입니다. 드래그는 1%p 단위로 조절합니다.
   * @defaultValue 1
   */
  step?: number;
  /**
   * 비율이 바뀌면 첫 패널의 새 비율을 전달합니다. 드래그하는 동안에도 호출합니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: number) => void;
  /**
   * 크기 조절 손잡이의 id입니다. data-* 속성도 손잡이에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 두 패널과 손잡이를 감싼 바깥 요소에 추가할 클래스입니다.
   * @defaultValue undefined
   */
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

/** 너비를 조절할 수 있는 두 패널입니다. ref는 키보드로 조절하는 손잡이를 가리킵니다. */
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
