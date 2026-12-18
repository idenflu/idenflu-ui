import * as React from "react";
import { useClientLayoutEffect } from "./use-client-layout-effect";

/** While open, calls `onOutside` when a press starts outside `ref`. */
export function useOutsidePress(
  open: boolean,
  ref: React.RefObject<HTMLElement | null>,
  type: "mousedown" | "pointerdown",
  onOutside: () => void
) {
  const latest = React.useRef(onOutside);
  latest.current = onOutside;
  useClientLayoutEffect(() => {
    const document = ref.current?.ownerDocument;
    if (!open || !document) return;
    const handle = (event: Event) => {
      if (!ref.current?.contains(event.target as Node)) latest.current();
    };
    document.addEventListener(type, handle);
    return () => document.removeEventListener(type, handle);
  }, [open, ref, type]);
}
