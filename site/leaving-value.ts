import * as React from "react";

/** Longer than the closing motion of Dialog and Drawer. */
const leaveTime = 200;

/**
 * Keeps what a Dialog or Drawer shows until it has faded out. Clearing the value closes
 * the panel, and without this its content would vanish and the panel would shrink first.
 */
export function useLeavingValue<T>(value: T): T {
  const kept = React.useRef(value);
  const [, update] = React.useReducer((count: number) => count + 1, 0);
  if (value) kept.current = value;
  React.useEffect(() => {
    if (value || kept.current === value) return;
    const timer = setTimeout(() => {
      kept.current = value;
      update();
    }, leaveTime);
    return () => clearTimeout(timer);
  }, [value]);
  return kept.current;
}
