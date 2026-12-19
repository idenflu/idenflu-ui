import * as React from "react";
import { measureTokens, type MeasureRequest, type Measurement } from "./measure";

/**
 * Current values of the requested tokens. They are measured again when the document
 * settings change, or when the root changes its theme, inline overrides or font size.
 */
export function useCurrentTokenValues(requests: readonly MeasureRequest[]) {
  const [values, setValues] = React.useState<ReadonlyMap<string, Measurement>>(() => new Map());
  React.useLayoutEffect(() => {
    let frame = 0;
    const update = () => setValues(measureTokens(document, requests));
    // Several attribute changes from one settings update are measured once.
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    document.addEventListener("preferenceschange", schedule);
    const observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "data-theme", "class"] });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("preferenceschange", schedule);
    };
  }, [requests]);
  return values;
}
