import * as React from "react";
import { cva } from "class-variance-authority";
import {
  clampPopupPosition,
  popupViewport,
  useAnchoredPopup,
} from "../../shared/popup-position";

type TooltipSide = "top" | "bottom" | "left" | "right";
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
  position?: TooltipSide;
  enterDelay?: number;
  leaveDelay?: number;
  children: React.ReactElement<{ "aria-describedby"?: string }>;
}

/** Tooltip content is exposed as the trigger's accessible description. ref is the wrapper span. */
export const Tooltip = React.forwardRef<
  HTMLSpanElement,
  TooltipProps
>(function Tooltip({
  content,
  children,
  position: placement = "top",
  enterDelay = 0,
  leaveDelay = 0,
}, ref) {
  const id = React.useId();
  const [dismissed, setDismissed] = React.useState(false);
  const [open, setOpen] = React.useState(false);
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
  const visible = open && !dismissed;
  useAnchoredPopup(visible, wrap, bubble, position);
  React.useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || dismissed || !wrap.current) return;
      if (
        !wrap.current.matches(":hover") &&
        !bubble.current?.matches(":hover") &&
        !wrap.current.contains(document.activeElement)
      )
        return;
      const dialog = wrap.current.ownerDocument.querySelector("dialog[open]");
      if (dialog && !dialog.contains(wrap.current)) return;
      cancelTimer();
      setOpen(false);
      setDismissed(true);
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener("keydown", escape, true);
    return () => document.removeEventListener("keydown", escape, true);
  }, [dismissed]);
  const existing = children.props["aria-describedby"];
  return (
    <span
      ref={wrap}
      data-position={placement}
      className={tooltipClasses({ open: visible })}
      onMouseEnter={() => {
        hovered.current = true;
        setDismissed(false);
        schedule(true, enterDelay);
      }}
      onMouseLeave={() => {
        hovered.current = false;
        if (!wrap.current?.contains(document.activeElement))
          schedule(false, leaveDelay);
      }}
      onFocus={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setDismissed(false);
          schedule(true, 0);
        }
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
        setDismissed(true);
      }}
    >
      {React.cloneElement(children, {
        "aria-describedby": [existing, id].filter(Boolean).join(" "),
      })}
      <span ref={bubble} id={id} role="tooltip" className="idsTooltip-content">
        {content}
      </span>
    </span>
  );
});
