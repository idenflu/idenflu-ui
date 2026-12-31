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

/** Scrolls an option into its list, without scrolling the page. */
export function revealOption(list: HTMLElement | null, optionId: string) {
  const option = list?.ownerDocument.getElementById(optionId);
  if (!list || !option) return;
  const listBounds = list.getBoundingClientRect();
  const optionBounds = option.getBoundingClientRect();
  if (optionBounds.top < listBounds.top)
    list.scrollTop += optionBounds.top - listBounds.top;
  else if (optionBounds.bottom > listBounds.bottom)
    list.scrollTop += optionBounds.bottom - listBounds.bottom;
}

/** Scrolls the option the keyboard points at into its list. */
export function useActiveOptionScroll(
  open: boolean,
  listRef: ElementRef,
  activeIndex: number,
  id: string
) {
  React.useEffect(() => {
    if (open && activeIndex >= 0) revealOption(listRef.current, `${id}-option-${activeIndex}`);
  }, [open, activeIndex, id]);
}

/** Options left below the active one when the next page is requested. */
const optionsAhead = 5;

/**
 * Requests the next page when the end of the list comes near, by scrolling, with the keyboard or
 * because the results do not fill the list. The same results request it once, so an answer without
 * new options does not repeat itself. New results, a new search and opening the list again do.
 */
export function useLoadMore(
  /** The text whose results are shown, or null while the list is closed or its results are not known. */
  search: string | null,
  /** Whether a page may be requested now: more results exist and no request runs or failed. */
  idle: boolean,
  listRef: ElementRef,
  /** Changes with the results. */
  page: string,
  /** Options after the active one. */
  ahead: number,
  onLoadMore: () => void
) {
  const ready = search !== null && idle;
  const requested = React.useRef<string | null>(null);
  const searched = React.useRef(search);
  const load = () => {
    requested.current = page;
    onLoadMore();
  };
  const check = () => {
    const list = listRef.current;
    if (!ready || !list || requested.current === page) return;
    const { clientHeight, scrollHeight, scrollTop } = list;
    // One more view is left. A list that is not on the screen yet has no height.
    if (ahead < optionsAhead || (clientHeight && scrollHeight - scrollTop < 2 * clientHeight)) load();
  };
  const latestCheck = React.useRef(check);
  React.useEffect(() => {
    latestCheck.current = check;
    if (searched.current !== search) requested.current = null;
    searched.current = search;
    check();
  });
  React.useEffect(() => {
    const list = listRef.current;
    if (!ready || !list) return;
    const scroll = () => latestCheck.current();
    list.addEventListener("scroll", scroll, { passive: true });
    return () => list.removeEventListener("scroll", scroll);
  }, [ready, listRef]);
  return load;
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
