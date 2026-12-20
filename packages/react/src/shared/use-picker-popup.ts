import * as React from "react";
import { useAnchoredPopup } from "./popup-position";
import { useClientLayoutEffect } from "./use-client-layout-effect";

export type PickerPopupPosition = {
  top: number;
  left: number;
  maxWidth: number;
  maxHeight: number;
};

type Edges = { top: number; right: number; bottom: number; left: number };

const edge = 12,
  gap = 6;

const outside = (bounds: Edges, area: Edges) =>
  bounds.bottom <= area.top ||
  bounds.top >= area.bottom ||
  bounds.right <= area.left ||
  bounds.left >= area.right;

/**
 * Places a panel below its field, or above when more of it fits there.
 * Returns null when the viewport or a clipping ancestor hides the field.
 */
function measure(
  anchor: HTMLElement,
  popup: HTMLElement,
  view: Window,
  topLayer: boolean
): PickerPopupPosition | null {
  const bounds = anchor.getBoundingClientRect();
  const width = anchor.ownerDocument.documentElement.clientWidth,
    height = view.innerHeight;
  let leftEdge = edge,
    rightEdge = width - edge;
  // Keep the panel within the width of a scroll container, while letting it
  // extend past that container's vertical clipping.
  for (let parent = anchor.parentElement; parent; parent = parent.parentElement) {
    const style = view.getComputedStyle(parent);
    if (/(auto|scroll|hidden|clip)/.test(`${style.overflowX} ${style.overflowY}`)) {
      const rect = parent.getBoundingClientRect();
      if (outside(bounds, rect)) return null;
      leftEdge = Math.max(leftEdge, rect.left + parent.clientLeft);
      rightEdge = Math.min(
        rightEdge,
        rect.left + parent.clientLeft + parent.clientWidth
      );
    }
    // A containing top layer escapes clipping from any ancestors above it.
    if (
      (topLayer && parent.matches(":popover-open")) ||
      parent.matches("dialog[open]")
    )
      break;
  }
  const viewport = { top: edge, right: width - edge, bottom: height - edge, left: edge };
  if (outside(bounds, viewport)) return null;
  const below = Math.max(0, height - bounds.bottom - gap - edge),
    above = Math.max(0, bounds.top - gap - edge);
  // scrollHeight includes headings and footers, so an upward panel reserves
  // room for all of it rather than just its scrolling content.
  const up = popup.scrollHeight > below && above > below;
  const maxHeight = up ? above : below,
    maxWidth = Math.max(0, rightEdge - leftEdge);
  const popupWidth = Math.min(popup.offsetWidth, maxWidth);
  return {
    top: up
      ? bounds.top - gap - Math.min(popup.scrollHeight, maxHeight)
      : bounds.bottom + gap,
    left: Math.max(leftEdge, Math.min(bounds.left, rightEdge - popupWidth)),
    maxWidth,
    maxHeight,
  };
}

const samePosition = (a: PickerPopupPosition, b: PickerPopupPosition) =>
  a.top === b.top &&
  a.left === b.left &&
  a.maxWidth === b.maxWidth &&
  a.maxHeight === b.maxHeight;

/**
 * Raises an open picker panel to the top layer and keeps it at its field.
 * Calls `onAnchorHidden` when scrolling or resizing hides the field. The
 * position is null until the panel has been measured.
 */
export function usePickerPopup(
  open: boolean,
  anchorRef: React.RefObject<HTMLElement | null>,
  popupRef: React.RefObject<HTMLElement | null>,
  onAnchorHidden: () => void
) {
  const [position, setPosition] = React.useState<PickerPopupPosition | null>(
    null
  );
  const hidden = React.useRef(onAnchorHidden);
  hidden.current = onAnchorHidden;
  const place = React.useCallback(
    (anchor: HTMLElement, popup: HTMLElement, view: Window, topLayer: boolean) => {
      const next = measure(anchor, popup, view, topLayer);
      if (!next) hidden.current();
      else
        setPosition((previous) =>
          previous && samePosition(previous, next) ? previous : next
        );
    },
    []
  );
  useClientLayoutEffect(() => {
    if (!open) setPosition(null);
  }, [open]);
  useAnchoredPopup(open, anchorRef, popupRef, place);
  return position;
}

/** Inline style of a picker panel, which stays hidden until it is placed. */
export const pickerPopupStyle = (
  position: PickerPopupPosition | null
): React.CSSProperties => ({
  position: "fixed",
  margin: 0,
  top: position?.top ?? 0,
  bottom: "auto",
  left: position?.left ?? 0,
  right: "auto",
  maxWidth: position?.maxWidth,
  maxHeight: position?.maxHeight,
  visibility: position ? "visible" : "hidden",
});
