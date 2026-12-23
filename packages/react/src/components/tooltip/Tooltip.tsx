import * as React from "react";
import { cva } from "class-variance-authority";
import {
  clampPopupPosition,
  popupViewport,
  useAnchoredPopup,
} from "../../shared/popup-position";
import { useEscapeLayer } from "../../shared/escape-layer";
import { dataAttributes } from "../../shared/forwarded-props";
import { useValue } from "../../shared/use-value";
import type { Placement } from "../../shared/types";

type TooltipSide = Extract<Placement, "top" | "bottom" | "left" | "right">;
const oppositeSide: Record<TooltipSide, TooltipSide> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

const tooltipClasses = cva("idsTooltip-root", {
  variants: {
    open: { true: "idsTooltip-open" },
  },
});

export interface TooltipProps {
  /**
   * 트리거를 설명하는 내용입니다. 트리거의 접근 가능한 설명으로 연결합니다.
   * 트리거의 aria-label과 같은 문자열이면 이름과 중복되므로 연결하지 않습니다.
   */
  content: React.ReactNode;
  /**
   * 툴팁을 표시할 트리거의 방향입니다. 그쪽 공간이 부족하고 반대쪽이 더 넓으면
   * 반대쪽에 표시합니다.
   * @defaultValue 'top'
   */
  placement?: TooltipSide;
  /**
   * 포인터를 올린 뒤 표시하기까지의 밀리초입니다. 키보드로 포커스하면 바로
   * 표시합니다.
   * @defaultValue 0
   */
  enterDelay?: number;
  /**
   * 포인터나 포커스가 떠난 뒤 숨기기까지의 밀리초입니다. Escape나 클릭으로 닫을
   * 때는 바로 숨깁니다.
   * @defaultValue 0
   */
  leaveDelay?: number;
  /**
   * 표시 여부를 앱에서 제어합니다. 생략하면 호버와 포커스에 따라 표시합니다.
   * @defaultValue undefined
   */
  open?: boolean;
  /**
   * open을 생략했을 때의 처음 표시 상태입니다.
   * @defaultValue false
   */
  defaultOpen?: boolean;
  /**
   * 호버, 포커스, 클릭, Escape로 표시·숨김을 요청하면 다음 상태를 전달합니다.
   * @defaultValue undefined
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * 툴팁을 표시할 요소 하나입니다. 키보드로 접근할 수 있고 aria-describedby를
   * 받을 수 있어야 합니다.
   */
  children: React.ReactElement<{
    "aria-describedby"?: string;
    "aria-label"?: string;
  }>;
  /**
   * 트리거를 감싼 바깥 요소의 id입니다. data-* 속성도 같은 요소에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
}

/**
 * Tooltip content is exposed as the trigger's accessible description, unless it
 * only repeats the trigger's aria-label. ref is the wrapper span.
 */
export const Tooltip = React.forwardRef<
  HTMLSpanElement,
  TooltipProps
>(function Tooltip({
  content,
  children,
  placement = "top",
  enterDelay = 0,
  leaveDelay = 0,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  id,
  ...props
}, ref) {
  const contentId = React.useId();
  const [open, updateOpen] = useValue(controlledOpen, defaultOpen, onOpenChange);
  // Delayed changes read the latest state and handler, and only real changes are reported.
  const latest = React.useRef({ open, updateOpen });
  latest.current = { open, updateOpen };
  const setOpen = React.useCallback((next: boolean) => {
    if (latest.current.open === next) return;
    latest.current.open = next;
    latest.current.updateOpen(next);
  }, []);
  const hovered = React.useRef(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const wrap = React.useRef<HTMLSpanElement>(null);
  React.useImperativeHandle(ref, () => wrap.current!, []);
  const bubble = React.useRef<HTMLSpanElement>(null);
  const cancelTimer = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
  };
  const schedule = (visible: boolean, delay: number) => {
    cancelTimer();
    if (delay > 0) timer.current = setTimeout(() => setOpen(visible), delay);
    else setOpen(visible);
  };
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const position = React.useCallback(
    (
      anchor: HTMLElement,
      element: HTMLElement,
      view: Window,
      topLayer: boolean
    ) => {
      if (!topLayer) {
        // Measure the absolute positioning origin in viewport coordinates.
        element.style.left = "0px";
        element.style.top = "0px";
      }

      const viewport = popupViewport(element, view);
      const bounds = element.getBoundingClientRect();
      const trigger = anchor.getBoundingClientRect();
      const gap = Number.parseFloat(view.getComputedStyle(element).paddingTop);
      const scaleX = topLayer
        ? 1
        : bounds.width / element.offsetWidth || 1;
      const scaleY = topLayer
        ? 1
        : bounds.height / element.offsetHeight || 1;
      const gapX = gap * scaleX;
      const gapY = gap * scaleY;
      const available = {
        top: trigger.top - viewport.top,
        bottom: viewport.bottom - trigger.bottom,
        left: trigger.left - viewport.left,
        right: viewport.right - trigger.right,
      };
      const size =
        placement === "top" || placement === "bottom"
          ? bounds.height + gapY
          : bounds.width + gapX;
      const opposite = oppositeSide[placement];
      const side =
        available[placement] < size &&
        available[opposite] > available[placement]
          ? opposite
          : placement;
      const left =
        side === "left"
          ? trigger.left - gapX - bounds.width
          : side === "right"
          ? trigger.right + gapX
          : trigger.left + (trigger.width - bounds.width) / 2;
      const top =
        side === "top"
          ? trigger.top - gapY - bounds.height
          : side === "bottom"
          ? trigger.bottom + gapY
          : trigger.top + (trigger.height - bounds.height) / 2;
      const viewportLeft = clampPopupPosition(
        left,
        viewport.left,
        viewport.right,
        bounds.width
      );
      const viewportTop = clampPopupPosition(
        top,
        viewport.top,
        viewport.bottom,
        bounds.height
      );
      element.dataset.side = side;
      element.style.left = `${
        topLayer ? viewportLeft : (viewportLeft - bounds.left) / scaleX
      }px`;
      element.style.top = `${
        topLayer ? viewportTop : (viewportTop - bounds.top) / scaleY
      }px`;
    },
    [placement]
  );
  useAnchoredPopup(open, wrap, bubble, position);
  // A visible tooltip is the newest Escape layer, so it closes before a Dialog
  // or popup that contains its trigger. Hovering or focusing again shows it.
  useEscapeLayer(open, wrap, () => {
    cancelTimer();
    setOpen(false);
  });
  // Focus from a mouse press, or returned by a dialog or menu closed with the
  // mouse, is not visible and must not show the tooltip or keep it open.
  const hasVisibleFocus = () =>
    Boolean(wrap.current?.querySelector(":focus-visible"));
  const existing = children.props["aria-describedby"];
  const repeatsName =
    typeof content === "string" && content === children.props["aria-label"];
  return (
    <span
      {...dataAttributes(props)}
      id={id}
      ref={wrap}
      data-placement={placement}
      className={tooltipClasses({ open })}
      onMouseEnter={() => {
        hovered.current = true;
        schedule(true, enterDelay);
      }}
      onMouseLeave={() => {
        hovered.current = false;
        if (!hasVisibleFocus()) schedule(false, leaveDelay);
      }}
      onFocus={(event) => {
        if (
          !event.currentTarget.contains(event.relatedTarget) &&
          hasVisibleFocus()
        )
          schedule(true, 0);
      }}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(event.relatedTarget) &&
          !hovered.current
        )
          schedule(false, leaveDelay);
      }}
      onClickCapture={() => {
        cancelTimer();
        setOpen(false);
      }}
    >
      {React.cloneElement(children, {
        "aria-describedby": repeatsName
          ? existing
          : [existing, contentId].filter(Boolean).join(" "),
      })}
      <span ref={bubble} id={contentId} role="tooltip" className="idsTooltip-content">
        {content}
      </span>
    </span>
  );
});
