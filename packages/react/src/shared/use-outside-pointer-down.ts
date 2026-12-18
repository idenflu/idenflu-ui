import * as React from "react";

/**
 * While open, calls onOutside for a pointer press outside the element.
 * Put the returned handler on the element as onPointerDownCapture to treat
 * presses in React portals rendered by its children as inside presses.
 */
export function useOutsidePointerDown(
  open: boolean,
  ref: React.RefObject<HTMLElement | null>,
  onOutside: (event: PointerEvent) => void
) {
  const latest = React.useRef(onOutside);
  latest.current = onOutside;
  const inside = React.useRef<Event | null>(null);
  React.useEffect(() => {
    if (!open) return;
    const owner = ref.current?.ownerDocument ?? document;
    const handle = (event: PointerEvent) => {
      if (
        event === inside.current ||
        ref.current?.contains(event.target as Node)
      )
        return;
      latest.current(event);
    };
    owner.addEventListener("pointerdown", handle);
    return () => owner.removeEventListener("pointerdown", handle);
  }, [open, ref]);
  return React.useCallback((event: React.PointerEvent) => {
    // React delivers portal events through the component tree before the
    // document listener runs, so the same native event can be recognized there.
    inside.current = event.nativeEvent;
  }, []);
}
