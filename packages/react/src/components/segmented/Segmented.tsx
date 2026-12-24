import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { type Size } from "../../shared/types";
import { useValue } from "../../shared/use-value";
import { useFormReset } from "../../shared/use-form-reset";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

export interface SegmentedOption {
  /** 선택과 폼 제출에 사용할 고유한 값입니다. */
  value: string;
  /** 버튼에 표시할 내용입니다. */
  label: React.ReactNode;
  /**
   * 이 항목만 선택할 수 없게 합니다.
   * @defaultValue false
   */
  disabled?: boolean;
}

export interface SegmentedProps extends FocusWithinProps {
  /** 선택할 항목입니다. 같은 너비로 한 줄에 놓을 수 없으면 줄을 바꿉니다. */
  options: readonly SegmentedOption[];
  /** 묶음의 접근 가능한 이름입니다. 화면에는 표시하지 않습니다. */
  label: string;
  /**
   * 외부 상태로 관리하는 선택값입니다. onValueChange로 받은 값을 반영합니다.
   * @defaultValue undefined
   */
  value?: string;
  /**
   * value를 지정하지 않을 때의 초기 선택값입니다. 폼을 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue 첫 번째 활성 항목의 값, 없으면 빈 문자열
   */
  defaultValue?: string;
  /**
   * 다른 항목을 선택하면 그 항목의 value를 전달합니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string) => void;
  /**
   * 항목을 감싼 묶음 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * FormData에 넣을 이름입니다. 생략하면 폼에 제출하지 않습니다.
   * @defaultValue undefined
   */
  name?: string;
  /**
   * 모든 항목을 선택할 수 없게 하고 FormData에서 제외합니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 높이와 글자 크기입니다. 생략하면 상위 컨트롤의 크기를 따릅니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * 선택 표시를 새 항목으로 이동합니다. 동작 줄이기 설정에서는 즉시 전환합니다.
   * @defaultValue true
   */
  motion?: boolean;
  /**
   * 선택 전환 시간(ms). 0이면 즉시 전환합니다.
   * @defaultValue --motion-fast (120ms)
   */
  motionDuration?: number;
  /**
   * 묶음 요소에 클래스를 추가합니다.
   * @defaultValue undefined
   */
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

/**
 * Position of an option from the padding edge of its group. Rounded offsets would leave
 * the indicator up to a pixel beside the shared lines, so they only serve a scaled group.
 */
function itemBox(item: HTMLElement) {
  const group = item.parentElement!;
  const outer = group.getBoundingClientRect();
  if (Math.abs(outer.width - group.offsetWidth) >= 1)
    return {
      left: item.offsetLeft,
      top: item.offsetTop,
      width: item.offsetWidth,
      height: item.offsetHeight,
    };
  const { left, top, width, height } = item.getBoundingClientRect();
  return {
    left: left - outer.left - group.clientLeft,
    top: top - outer.top - group.clientTop,
    width,
    height,
  };
}

function placeIndicator(indicator: HTMLSpanElement, item: HTMLButtonElement) {
  const { left, top, width, height } = itemBox(item);
  indicator.style.transform = `translate(${left}px, ${top}px)`;
  indicator.style.width = `${width}px`;
  indicator.style.height = `${height}px`;
  // Only the options at the group corners are rounded.
  const style = item.ownerDocument.defaultView?.getComputedStyle(item);
  if (style) indicator.style.borderRadius = style.borderRadius;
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

    // Only slide between existing options.
    if (
      !enabled || !from || !to || from === to || to.disabled ||
      !bar.getAnimations || from.parentElement !== bar.parentElement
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

/** Widest option in each column when the options fill rows of `count` columns. */
const columnWidths = (widths: readonly number[], count: number) =>
  Array.from({ length: count }, (_, column) =>
    Math.max(...widths.filter((_, index) => index % count === column))
  );
const total = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0);

/** Names the group corners each option fills when the options continue on new rows. */
function markCorners(items: readonly HTMLElement[], count: number) {
  const lastRow = Math.floor((items.length - 1) / count) * count;
  for (const [index, item] of items.entries()) {
    const corners = [
      index === 0 && "start-start",
      index === count - 1 && "start-end",
      index === lastRow && "end-start",
      index === items.length - 1 && items.length % count === 0 && "end-end",
    ].filter(Boolean);
    if (corners.length) item.dataset.corners = corners.join(" ");
    else delete item.dataset.corners;
  }
}

/**
 * Equal columns need the widest option times the number of options. With less room
 * the options keep their own widths and continue on new rows instead of overlapping.
 */
function arrangeOptions(root: HTMLElement) {
  const view = root.ownerDocument.defaultView;
  const items = [...root.querySelectorAll<HTMLElement>(".idsSegmented-item")];
  if (!view || !items.length) return;
  // The space an option takes in its column. It reaches past the column onto the shared lines.
  const widthOf = (element: Element) => {
    const { width, marginLeft, marginRight } = view.getComputedStyle(element);
    return total([width, marginLeft, marginRight].map((value) => parseFloat(value) || 0));
  };
  const style = view.getComputedStyle(root);
  // Leave a layout the app has replaced alone.
  if (!style.display.endsWith("grid")) return;
  const gap = parseFloat(style.columnGap) || 0;
  const available =
    parseFloat(style.width) -
    total(
      [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth]
        .map((value) => parseFloat(value) || 0)
    );
  // Nothing to measure while the group is not rendered.
  if (!(available > 0)) return;
  const equal = (available - gap * (items.length - 1)) / items.length;
  const wrapped = root.hasAttribute("data-wrap");
  if (!wrapped && items.every((item) => widthOf(item) <= equal + 0.5)) return;

  root.setAttribute("data-measure", "");
  const widths = items.map(widthOf);
  root.removeAttribute("data-measure");
  const full = Math.max(...widths) * items.length + gap * (items.length - 1);
  if (full <= available + 0.5) {
    root.removeAttribute("data-wrap");
    for (const item of items) delete item.dataset.corners;
    root.style.removeProperty("grid-template-columns");
    root.style.removeProperty("--_segmented-full");
    return;
  }
  // The spare half pixel keeps a rounded column from breaking its label.
  const spare = (count: number) =>
    available - 0.5 - gap * (count - 1) - total(columnWidths(widths, count));
  let count = items.length;
  while (count > 1 && spare(count) < 0) count--;
  const extra = Math.max(0, spare(count)) / count;
  root.style.gridTemplateColumns = columnWidths(widths, count)
    .map((width) => `minmax(0, ${width + extra}fr)`)
    .join(" ");
  root.style.setProperty("--_segmented-full", `${full}px`);
  root.setAttribute("data-wrap", "");
  markCorners(items, count);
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
  id,
  name,
  disabled,
  size: sizeProp,
  motion = true,
  motionDuration,
  className,
  onFocus,
  onBlur,
  ...rest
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
  useClientLayoutEffect(() => {
    const group = root.current;
    const view = group?.ownerDocument.defaultView;
    if (!group || !view) return;
    arrangeOptions(group);
    const Observer = (view as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    if (!Observer) return;
    let frame = 0;
    const update = () => {
      // Resizing inside the observer callback would report an undelivered notification.
      view.cancelAnimationFrame(frame);
      frame = view.requestAnimationFrame(() => {
        arrangeOptions(group);
        const bar = indicator.current;
        if (bar && !bar.hidden && selected.current) placeIndicator(bar, selected.current);
      });
    };
    const observer = new Observer(update);
    // An option grows with its label even when the group's own width is fixed.
    for (const element of [group, ...group.querySelectorAll(".idsSegmented-item")])
      observer.observe(element);
    const fonts = group.ownerDocument.fonts;
    fonts?.addEventListener("loadingdone", update);
    return () => {
      view.cancelAnimationFrame(frame);
      observer.disconnect();
      fonts?.removeEventListener("loadingdone", update);
    };
  }, [options, size]);

  return (
    <div
      {...dataAttributes(rest)}
      ref={root}
      id={id}
      className={segmentedClasses({ size, className })}
      style={style}
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-size={size}
      {...focusWithin({ onFocus, onBlur })}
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
