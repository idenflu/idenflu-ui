import * as React from "react";
import { onFormReset } from "./form-reset";

export function useFormReset(
  ref: React.RefObject<HTMLElement | null>,
  reset: () => void
) {
  const latest = React.useRef(reset);
  latest.current = reset;
  React.useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    return onFormReset(form, () => latest.current());
  }, [ref]);
}
