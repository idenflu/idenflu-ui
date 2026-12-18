import * as React from "react";
import { useClientLayoutEffect } from "./use-client-layout-effect";

/**
 * While open, calls `onOutside` when a press starts outside `ref`.
 * Put the returned handler on the element as `onPointerDownCapture` (or
 * `onMouseDownCapture` for "mousedown") to treat presses in React portals
 * rendered by its children as inside presses.
 */
export function useOutsidePress(
  open: boolean,
  ref: React.RefObject<HTMLElement | null>,
  type: "mousedown" | "pointerdown",
  onOutside: () => void
) {
  const latest = React.useRef(onOutside);
  latest.current = onOutside;
  const inside = React.useRef<Event | null>(null);
  useClientLayoutEffect(() => {
    const document = ref.current?.ownerDocument;
    if (!open || !document) return;
    const handle = (event: Event) => {
      if (event === inside.current || ref.current?.contains(event.target as Node))
        return;
      latest.current();
    };
    document.addEventListener(type, handle);
    return () => document.removeEventListener(type, handle);
  }, [open, ref, type]);
  // React delivers portal events through the component tree before the
  // document listener runs, so the same native event is recognized there.
  return React.useCallback((event: React.SyntheticEvent) => {
    inside.current = event.nativeEvent;
  }, []);
}
