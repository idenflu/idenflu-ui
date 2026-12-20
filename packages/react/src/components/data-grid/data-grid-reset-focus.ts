import * as React from 'react';
import { useClientLayoutEffect } from '../../shared/use-client-layout-effect';

interface PendingReset {
  button: HTMLElement;
  release: () => void;
}

/**
 * Keeps keyboard focus in the grid when a reset removes the button that was pressed.
 * Clearing the search or resetting the conditions hides that button, which would drop
 * focus on the document body. Call the returned function from the button's click
 * handler. Once a commit no longer contains the button and focus has fallen to the
 * body, `target()` receives focus. A controlled owner may apply the reset later; if the
 * user focuses or presses anything else in the meantime, the request is dropped so
 * focus is never taken back.
 */
export function useFocusAfterReset(target: () => HTMLElement | null | undefined) {
  const pending = React.useRef<PendingReset | null>(null);
  const release = React.useCallback(() => {
    pending.current?.release();
    pending.current = null;
  }, []);
  React.useEffect(() => release, [release]);
  useClientLayoutEffect(() => {
    const request = pending.current;
    if (!request || request.button.isConnected) return;
    release();
    const { activeElement, body } = request.button.ownerDocument;
    if (!activeElement || activeElement === body) target()?.focus();
  });
  return React.useCallback((button: HTMLElement) => {
    release();
    const document = button.ownerDocument;
    const leave = (event: Event) => {
      if (!button.contains(event.target as Node | null)) release();
    };
    document.addEventListener('focusin', leave, true);
    document.addEventListener('pointerdown', leave, true);
    pending.current = {
      button,
      release: () => {
        document.removeEventListener('focusin', leave, true);
        document.removeEventListener('pointerdown', leave, true);
      },
    };
  }, [release]);
}
