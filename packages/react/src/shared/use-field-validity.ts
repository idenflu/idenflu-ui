import * as React from "react";

/**
 * Native validity of a field that keeps invalid text out of onValueChange.
 *
 * The parent still holds the last confirmed value while the text is invalid, so
 * `onValidityChange` tells it when that value no longer matches the screen. A
 * barred field, disabled or read-only, never blocks a form and counts as valid.
 */
export function useFieldValidity(
  controls: readonly React.RefObject<HTMLInputElement | null>[],
  message: string,
  barred: boolean,
  onValidityChange?: (valid: boolean, message: string) => void
) {
  React.useEffect(() => {
    for (const control of controls) control.current?.setCustomValidity(message);
  }, [message]);
  // Every field starts out valid, so only a field that is invalid at first reports on mount.
  const reported = React.useRef("");
  const current = barred ? "" : message;
  React.useEffect(() => {
    if (reported.current === current) return;
    reported.current = current;
    onValidityChange?.(!current, current);
  }, [current]);
}
