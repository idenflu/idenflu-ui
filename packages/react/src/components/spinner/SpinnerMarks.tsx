import * as React from "react";
import { bounded, px, spinnerSizes, type SpinnerSize } from "./SpinnerRoot";

/** Marks per row. spinner.css staggers up to this many. */
export function markCount(count: number | undefined) {
  return Math.floor(bounded(count, 2, 8) ?? 3);
}

/**
 * Marks and gaps take up to a third of the height each, so the widest row, eight marks
 * and seven gaps, is five times the height: 240px at xl, within a 320px screen.
 */
export const markPx = (value: number | undefined, size: SpinnerSize, min: number) =>
  px(bounded(value, min, spinnerSizes[size] / 3));

export function SpinnerMarks({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} aria-hidden="true" className="idsSpinner-mark" />
      ))}
    </>
  );
}
