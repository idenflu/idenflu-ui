import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import type { TaskPlan } from "./gantt-model";

/** A change the app was asked for. It is read out once the tasks have it. */
export interface AskedChange {
  message: string;
  /** Read out once if the tasks do not have the change at first. The app may refuse it or still be saving. */
  pending?: string;
  kept: (plans: readonly TaskPlan[]) => boolean;
  /** Moves the focus to where the user goes on. */
  proceed?: () => void;
}

/** The app may refuse a change or store it later, so its result is read from the tasks. */
export function useAskedChange(plans: readonly TaskPlan[], say: (message: string) => void): (change: AskedChange) => void {
  // `late`: the app stored it later, and the user may have moved on.
  const [asked, setAsked] = React.useState<(AskedChange & { late: boolean }) | null>(null);
  useClientLayoutEffect(() => {
    if (!asked) return;
    if (!asked.kept(plans)) {
      if (!asked.late && asked.pending) say(asked.pending);
      asked.late = true;
      return;
    }
    setAsked(null);
    say(asked.message);
    // The closed dialog has already returned the focus to its opener, which may be gone.
    const { activeElement, body } = document;
    if (!asked.late || !activeElement || activeElement === body) asked.proceed?.();
  }, [asked, plans]);
  return (change) => setAsked({ ...change, late: false });
}
