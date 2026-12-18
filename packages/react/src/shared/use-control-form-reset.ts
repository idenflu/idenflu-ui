import * as React from "react";
import { useFormReset } from "./use-form-reset";

/**
 * useFormReset for a native form control. The control's form property also
 * finds a form linked with the form attribute outside the control's ancestors.
 */
export function useControlFormReset(
  control: React.RefObject<HTMLInputElement | null>,
  reset: () => void
) {
  const form = React.useMemo<React.RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return control.current?.form ?? null;
      },
    }),
    [control]
  );
  useFormReset(form, reset);
}
