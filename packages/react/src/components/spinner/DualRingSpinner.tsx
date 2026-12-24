import * as React from "react";
import { SpinnerRing, strokeOf, type CircleOptions } from "./SpinnerRing";
import { SpinnerRoot, bounded, spinnerSizes, type SpinnerCommonProps, type SpinnerShape } from "./SpinnerRoot";

export interface DualRingSpinnerProps extends SpinnerCommonProps {
  /**
   * 선 두께(px). 최댓값은 지름의 1/4입니다.
   * @defaultValue sm부터 2·2.5·3·4
   */
  thickness?: number;
  /**
   * 회전하는 두 호 뒤에 배경 원을 표시합니다.
   * @defaultValue false
   */
  track?: boolean;
  /**
   * 앞선 호의 끝과 뒤따르는 호 사이의 빈 간격(px). 0부터 두 호가 반대쪽에서 겹치지 않는
   * 길이까지로 제한하며, 움직이는 동안 둘레의 8%까지 더 벌어집니다.
   * @defaultValue 둘레의 22%에서 선 두께를 뺀 값
   */
  gap?: number;
}

/** Start of the second arc, in percent of the circumference, for a visible gap in px. */
function trailStart(gap: number | undefined, diameter: number, strokeWidth: number) {
  const percent = 100 / (Math.PI * (diameter - strokeWidth));
  // Round caps extend each arc by half the stroke, so a visible gap needs one stroke more.
  // The second arc runs up to 32% past this gap (8% later, 24% long) before the first arc
  // starts again; the limit keeps 2% of the circumference empty there.
  const cap = strokeWidth * percent;
  const visible = bounded(gap, 0, (34 - 2 * cap) / percent);
  return visible === undefined ? undefined : 32 + visible * percent + cap;
}

export function dualRingShape({ size = "md", thickness, track, gap }: CircleOptions & { gap?: number }): SpinnerShape {
  const strokeWidth = strokeOf(size, thickness);
  const start = trailStart(gap, spinnerSizes[size], strokeWidth);
  return {
    className: "idsSpinner-dual",
    vars: start === undefined ? undefined : {
      "--_ids-spinner-trail": Number((-start).toFixed(2)),
      "--_ids-spinner-trail-far": Number((-start - 8).toFixed(2)),
    },
    children: <SpinnerRing size={size} strokeWidth={strokeWidth} track={track} dual />,
  };
}

export const DualRingSpinner = React.forwardRef<HTMLSpanElement, DualRingSpinnerProps>(
  function DualRingSpinner({ size, thickness, track, gap, ...props }, ref) {
    return <SpinnerRoot {...props} size={size} rootRef={ref} shape={dualRingShape({ size, thickness, track, gap })} />;
  }
);
