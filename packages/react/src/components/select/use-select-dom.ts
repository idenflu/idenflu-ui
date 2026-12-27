// Focus, scroll and measurement of the Select family. Value and search state stay with the caller.
import * as React from "react";
import { useEscapeLayer } from "../../shared/escape-layer";
import { clampPopupPosition, popupViewport } from "../../shared/popup-position";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

type ElementRef<Element extends HTMLElement = HTMLElement> = React.RefObject<Element | null>;

/** Keeps focus usable after the field changes its own content. */
export function useSelectFocus(
  root: ElementRef,
  search: ElementRef<HTMLInputElement>,
  trigger: ElementRef,
  open: boolean,
  searchable: boolean | undefined,
  searchInput: boolean | undefined,
  selectedCount: number,
  /** Changes on every clear-button activation. */
  clearRequest: number,
  shownLabel: string | undefined,
  emptyShown: string | null
) {
  useClientLayoutEffect(() => {
    const field = root.current;
    if (!clearRequest || selectedCount || !field) return;
    // The clear button is now disabled or hidden. Replace only the focus it loses,
    // never focus the user or the parent already moved elsewhere.
    const owner = field.ownerDocument,
      focused = owner.activeElement;
    if (focused && focused !== owner.body && !field.contains(focused)) return;
    (searchInput || (open && searchable) ? search : trigger).current?.focus();
  }, [clearRequest]);
  // The closed SearchSelect input shows the selected label. Selecting it lets the next
  // key start a new search instead of adding to that label, as after a move with Tab.
  useClientLayoutEffect(() => {
    const input = search.current;
    if (searchInput && !open && input && input.ownerDocument.activeElement === input)
      input.select();
  }, [searchInput, open, shownLabel, emptyShown]);
}

/** Keeps a list placed with popupStrategy="absolute" inside the viewport. */
export function usePopupPlacement(
  open: boolean,
  strategy: "absolute" | "fixed" | undefined,
  anchorRef: ElementRef,
  popupRef: ElementRef,
  /** Changes that can resize the list. */
  content: React.DependencyList
) {
  useClientLayoutEffect(() => {
    const popup = popupRef.current,
      anchor = anchorRef.current,
      win = popup?.ownerDocument.defaultView;
    if (!open || strategy !== "absolute" || !popup || !anchor || !win) return;
    const update = () => {
      // Measure from the stylesheet position so a wider list can shift back inside the viewport.
      popup.style.left = "";
      const bounds = popup.getBoundingClientRect(),
        anchorBounds = anchor.getBoundingClientRect();
      if (!bounds.width) return;
      const rtl = win.getComputedStyle(anchor).direction === "rtl";
      const viewport = popupViewport(popup, win);
      const left = clampPopupPosition(
        rtl ? anchorBounds.right - bounds.width : anchorBounds.left,
        viewport.left,
        viewport.right,
        bounds.width
      );
      const scale = popup.offsetWidth ? bounds.width / popup.offsetWidth : 1;
      if (Math.abs(left - bounds.left) >= 0.5)
        popup.style.left = `${(left - bounds.left) / (scale || 1)}px`;
    };
    update();
    win.addEventListener("resize", update);
    return () => {
      win.removeEventListener("resize", update);
      popup.style.left = "";
    };
  }, [open, strategy, ...content]);
}

/** Scrolls the option the keyboard points at into its list, without scrolling the page. */
export function useActiveOptionScroll(
  open: boolean,
  listRef: ElementRef,
  activeIndex: number,
  id: string
) {
  React.useEffect(() => {
    const list = listRef.current;
    if (!open || !list || activeIndex < 0) return;
    const option = list.ownerDocument.getElementById(`${id}-option-${activeIndex}`);
    if (!option) return;
    const listBounds = list.getBoundingClientRect();
    const optionBounds = option.getBoundingClientRect();
    if (optionBounds.top < listBounds.top)
      list.scrollTop += optionBounds.top - listBounds.top;
    else if (optionBounds.bottom > listBounds.bottom)
      list.scrollTop += optionBounds.bottom - listBounds.bottom;
  }, [open, activeIndex, id]);
}

/**
 * Closes the list of every value of read-only inline tags: with Escape, from outside, and once
 * the field stops being read-only.
 */
export function useValuesPopupDismiss(
  root: ElementRef,
  popupRef: ElementRef,
  shown: boolean,
  available: boolean,
  setOpen: (open: boolean) => void
) {
  const close = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus)
      root.current?.querySelector<HTMLButtonElement>("button.idsSelect-more")?.focus();
  };
  useEscapeLayer(shown, popupRef, () => close(true));
  React.useEffect(() => {
    if (!available) setOpen(false);
  }, [available]);
  React.useEffect(() => {
    const owner = root.current?.ownerDocument;
    if (!shown || !owner) return;
    const dismiss = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    owner.addEventListener("pointerdown", dismiss);
    owner.addEventListener("focusin", dismiss);
    return () => {
      owner.removeEventListener("pointerdown", dismiss);
      owner.removeEventListener("focusin", dismiss);
    };
  }, [shown]);
  return close;
}
