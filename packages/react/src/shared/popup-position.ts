import { setDataFlag } from './data-flag';
import * as React from 'react';
import { useClientLayoutEffect } from './use-client-layout-effect';
import type { Placement } from './types';

/**
 * Popover and DropdownMenu open below the trigger, aligned to its logical start,
 * center or end, and flip above it when only that side has room.
 */
export type PopupPlacement = Extract<Placement, 'bottom-start' | 'bottom' | 'bottom-end'>;

/** Distance between the trigger and the popup. */
const popupGap = 6;

type PositionPopup = (anchor: HTMLElement, element: HTMLElement, view: Window, topLayer: boolean) => void;

export function useAnchoredPopup(
  open: boolean,
  trigger: React.RefObject<HTMLElement | null>,
  popup: React.RefObject<HTMLElement | null>,
  position: PositionPopup,
) {
  const update = React.useCallback(() => {
    const anchor = trigger.current, element = popup.current;
    const view = element?.ownerDocument.defaultView;
    if (!anchor || !element || !view) return;
    const supportsPopover = typeof element.showPopover === 'function';
    const rendered = open && (!supportsPopover || anchor.getClientRects().length > 0);
    let shown = false;
    if (supportsPopover) {
      shown = element.matches(':popover-open');
      // Wait for a containing dialog or popup to render its trigger before raising this layer.
      if (rendered && !shown) {
        element.setAttribute('popover', 'manual');
        try {
          element.showPopover();
          shown = element.matches(':popover-open');
        } catch {
          // Use normal positioning if the browser cannot raise this element.
        }
        if (!shown) element.removeAttribute('popover');
      } else if (!rendered && shown) {
        element.hidePopover();
        element.removeAttribute('popover');
      }
    }
    if (rendered) position(anchor, element, view, shown);
  }, [open, position, trigger, popup]);

  // A render can move the trigger without changing its size.
  useClientLayoutEffect(update);
  useClientLayoutEffect(() => {
    if (!open) return;
    const element = popup.current, anchor = trigger.current, view = element?.ownerDocument.defaultView;
    if (!element || !anchor || !view) return;
    const Observer = (view as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    const observer = Observer ? new Observer(update) : null;
    observer?.observe(anchor);
    observer?.observe(element);
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update, true);
    view.visualViewport?.addEventListener('resize', update);
    view.visualViewport?.addEventListener('scroll', update);
    return () => {
      observer?.disconnect();
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update, true);
      view.visualViewport?.removeEventListener('resize', update);
      view.visualViewport?.removeEventListener('scroll', update);
    };
  }, [open, popup, trigger, update]);
}

export function popupViewport(element: HTMLElement, view: Window) {
  const viewport = view.visualViewport;
  const { clientWidth, clientHeight } = element.ownerDocument.documentElement;
  const left = (viewport?.offsetLeft ?? 0) + 12;
  const top = (viewport?.offsetTop ?? 0) + 12;
  const right = left + Math.min(clientWidth || view.innerWidth, viewport?.width ?? Infinity) - 24;
  const bottom = top + Math.min(clientHeight || view.innerHeight, viewport?.height ?? Infinity) - 24;
  return { left, top, right, bottom };
}

export function clampPopupPosition(value: number, start: number, end: number, size: number) {
  return Math.max(start, Math.min(value, end - size));
}

const focusable = 'a[href],button,input,select,textarea,[tabindex]';

/**
 * Places the popup below or above the trigger. One that fits on neither side takes
 * the larger side's height and scrolls inside. Returns true while such a popup has no
 * control of its own, so the caller can give it a Tab stop to scroll it by keyboard.
 */
export function usePopupPosition(open: boolean, placement: PopupPlacement, trigger: React.RefObject<HTMLElement | null>, popup: React.RefObject<HTMLElement | null>) {
  const align = placement === 'bottom' ? 'center' : placement === 'bottom-end' ? 'end' : 'start';
  const [needsTabStop, setNeedsTabStop] = React.useState(false);
  const position = React.useCallback<PositionPopup>((anchor, element, view, topLayer) => {
    const viewport = popupViewport(element, view);
    const anchorBounds = anchor.getBoundingClientRect();
    const below = viewport.bottom - anchorBounds.bottom - popupGap;
    const above = anchorBounds.top - popupGap - viewport.top;
    let opensAbove = false;
    if (topLayer) {
      // A limited popup reports its content height. The spare pixel keeps rounding from toggling the limit.
      const wasLimited = element.hasAttribute('data-scrollable');
      const height = wasLimited
        ? element.scrollHeight + element.offsetHeight - element.clientHeight + 1
        : element.getBoundingClientRect().height;
      const limited = height > below && height > above;
      opensAbove = limited ? above > below : height > below;
      const space = Math.min(opensAbove ? above : below, viewport.bottom - viewport.top);
      setDataFlag(element, 'data-scrollable', limited);
      element.style.maxHeight = limited ? `${Math.max(0, space)}px` : '';
      // Browsers bring back the scroll position of the previous opening.
      if (limited && !wasLimited) element.scrollTop = 0;
      setNeedsTabStop(limited && !element.querySelector(focusable));
    } else {
      // Measuring left:0 includes offset-parent borders, scrolling and transforms.
      element.style.left = '0px';
      element.style.right = 'auto';
    }
    const bounds = element.getBoundingClientRect();
    const rtl = view.getComputedStyle(anchor).direction === 'rtl';
    const preferredLeft = align === 'center'
      ? anchorBounds.left + (anchorBounds.width - bounds.width) / 2
      : (align === 'start') !== rtl ? anchorBounds.left : anchorBounds.right - bounds.width;
    const left = clampPopupPosition(preferredLeft, viewport.left, viewport.right, bounds.width);
    if (topLayer) {
      element.style.left = `${left}px`;
      element.style.top = `${opensAbove ? anchorBounds.top - popupGap - bounds.height : anchorBounds.bottom + popupGap}px`;
    } else {
      const scale = element.offsetWidth ? bounds.width / element.offsetWidth : 1;
      element.style.left = `${(left - bounds.left) / (scale || 1)}px`;
    }
  }, [align]);
  useAnchoredPopup(open, trigger, popup, position);
  useClientLayoutEffect(() => {
    const element = popup.current;
    if (!open || !element) return;
    // The next opening measures the whole popup again.
    return () => {
      element.removeAttribute('data-scrollable');
      element.style.maxHeight = '';
    };
  }, [open, popup]);
  return open && needsTabStop;
}
