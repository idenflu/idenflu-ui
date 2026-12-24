import * as React from "react";
import {
  clampPopupPosition,
  popupViewport,
  useAnchoredPopup,
} from "./popup-position";
import { useClientLayoutEffect } from "./use-client-layout-effect";

type PopupLayerProps = Omit<
  React.ComponentPropsWithoutRef<"div">,
  "hidden" | "style"
> & {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  popupRef: React.RefObject<HTMLDivElement | null>;
  strategy?: "absolute" | "fixed";
  matchAnchorWidth?: boolean;
  scrollAreaRef?: React.RefObject<HTMLElement | null>;
  onAnchorHidden: () => void;
};

/** Positions a panel in the viewport while keeping it in its owner's DOM tree. */
export const PopupLayer = ({
  open,
  anchorRef,
  popupRef,
  strategy = "fixed",
  matchAnchorWidth,
  scrollAreaRef,
  onAnchorHidden,
  ...props
}: PopupLayerProps) => {
  const latestOnAnchorHidden = React.useRef(onAnchorHidden);
  latestOnAnchorHidden.current = onAnchorHidden;
  const position = React.useCallback(
    (anchor: HTMLElement, panel: HTMLElement, view: Window) => {
      const bounds = anchor.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const viewport = popupViewport(panel, view);
      if (
        bounds.bottom <= viewport.top ||
        bounds.top >= viewport.bottom ||
        bounds.right <= viewport.left ||
        bounds.left >= viewport.right
      ) {
        latestOnAnchorHidden.current();
        return;
      }

      const viewportWidth = Math.max(0, viewport.right - viewport.left);
      panel.style.setProperty("--_ids-popup-available-width", `${viewportWidth}px`);
      if (matchAnchorWidth)
        panel.style.minWidth = `${Math.min(bounds.width, viewportWidth)}px`;

      let desiredHeight =
        panel.scrollHeight + panel.offsetHeight - panel.clientHeight;
      const scrollArea = scrollAreaRef?.current;
      if (scrollArea) {
        // The outer panel's scrollHeight excludes overflow in a constrained list.
        const maxHeight = parseFloat(
          view.getComputedStyle(scrollArea).maxHeight
        );
        const listHeight = Math.min(
          scrollArea.scrollHeight,
          Number.isNaN(maxHeight) ? Infinity : maxHeight
        );
        desiredHeight += Math.max(0, listHeight - scrollArea.clientHeight);
      }
      const gap = 6;
      const below = Math.max(0, viewport.bottom - bounds.bottom - gap);
      const above = Math.max(0, bounds.top - viewport.top - gap);
      const opensAbove = desiredHeight > below && above > below;
      panel.style.maxHeight = `${opensAbove ? above : below}px`;

      const rtl = view.getComputedStyle(anchor).direction === "rtl";
      const width = panel.offsetWidth;
      const left = clampPopupPosition(
        rtl ? bounds.right - width : bounds.left,
        viewport.left,
        viewport.right,
        width
      );
      const top = opensAbove
        ? bounds.top - gap - panel.offsetHeight
        : bounds.bottom + gap;
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
    },
    [matchAnchorWidth, scrollAreaRef]
  );
  useClientLayoutEffect(() => {
    if (strategy !== "fixed") return;
    const panel = popupRef.current;
    return () => {
      if (!panel) return;
      for (const property of [
        "--_ids-popup-available-width",
        "min-width",
        "max-height",
        "left",
        "top",
      ])
        panel.style.removeProperty(property);
    };
  }, [popupRef, strategy]);
  useAnchoredPopup(open && strategy === "fixed", anchorRef, popupRef, position);

  return (
    <div
      {...props}
      ref={popupRef}
      hidden={!open}
      data-popup-layer={strategy === "fixed" ? true : undefined}
      style={
        strategy === "fixed"
          ? { position: "fixed", inset: "auto", margin: 0 }
          : undefined
      }
    />
  );
};
