import * as React from "react";
import {
  clampPopupPosition,
  popupViewport,
  useAnchoredPopup,
} from "../../shared/popup-position";
import type { Placement } from "../../shared/types";

export type TooltipSide = Extract<Placement, "top" | "bottom" | "left" | "right">;
const oppositeSide: Record<TooltipSide, TooltipSide> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

/**
 * Raises the bubble while open and keeps it beside its trigger, on the other side when that has more room.
 * Above or below it stands in the middle, or `inset` px inside the given edge.
 */
export function useTooltipPosition(
  open: boolean,
  placement: TooltipSide,
  trigger: React.RefObject<HTMLElement | null>,
  bubble: React.RefObject<HTMLElement | null>,
  edge?: "left" | "right",
  inset = 0
) {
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
          : edge === "left"
          ? trigger.left + inset
          : edge === "right"
          ? trigger.right - inset - bounds.width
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
    [placement, edge, inset]
  );
  useAnchoredPopup(open, trigger, bubble, position);
}
