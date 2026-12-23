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
  content: React.ReactNode;
  /** Preferred side of the trigger. The tooltip flips to the opposite side when only that side has room. */
  placement?: TooltipSide;
  enterDelay?: number;
  leaveDelay?: number;
  /** Shows the tooltip while true. Leave it out to let hover and focus control it. */
  open?: boolean;
  /** Initial state when open is left out. Defaults to false. */
  defaultOpen?: boolean;
  /** Called when hover, focus, a click or Escape shows or hides the tooltip. */
  onOpenChange?: (open: boolean) => void;
  children: React.ReactElement<{ "aria-describedby"?: string }>;
  /**
   * 트리거를 감싼 바깥 요소의 id입니다. data-* 속성도 같은 요소에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
}

/** Tooltip content is exposed as the trigger's accessible description. ref is the wrapper span. */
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
        "aria-describedby": [existing, contentId].filter(Boolean).join(" "),
      })}
      <span ref={bubble} id={contentId} role="tooltip" className="idsTooltip-content">
        {content}
      </span>
    </span>
  );
});
