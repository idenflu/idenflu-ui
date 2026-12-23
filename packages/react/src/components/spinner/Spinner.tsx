import * as React from "react";
import { barsShape } from "./BarsSpinner";
import { dotsShape } from "./DotsSpinner";
import { dualRingShape } from "./DualRingSpinner";
import { ringShape } from "./RingSpinner";
import { SpinnerRoot, type SpinnerCommonProps } from "./SpinnerRoot";

export { RingSpinner, type RingSpinnerProps } from "./RingSpinner";
export { DualRingSpinner, type DualRingSpinnerProps } from "./DualRingSpinner";
export { DotsSpinner, type DotsSpinnerProps } from "./DotsSpinner";
export { BarsSpinner, type BarsSpinnerProps } from "./BarsSpinner";

export interface SpinnerProps extends SpinnerCommonProps {
  /**
   * 모양. 모양이 정해져 있으면 RingSpinner, DualRingSpinner, DotsSpinner, BarsSpinner를
   * 사용해 해당 모양의 속성을 조절합니다.
   * @defaultValue ring
   */
  variant?: "ring" | "dual" | "dots" | "bars";
  /**
   * ring과 dual의 선 두께(px). 최댓값은 지름의 1/4입니다.
   * @defaultValue sm부터 2·2.5·3·4
   */
  thickness?: number;
  /**
   * ring과 dual의 호 뒤에 배경 원을 표시합니다.
   * @defaultValue ring은 true, dual은 false
   */
  track?: boolean;
}

/** Chooses the shape by value. A screen with a fixed shape imports that shape's component. */
export const Spinner = React.forwardRef<HTMLSpanElement, SpinnerProps>(
  function Spinner({ variant = "ring", size, thickness, track, ...props }, ref) {
    const shape =
      variant === "dots" ? dotsShape({ size })
      : variant === "bars" ? barsShape({ size })
      : variant === "dual" ? dualRingShape({ size, thickness, track })
      : ringShape({ size, thickness, track });
    return <SpinnerRoot {...props} size={size} rootRef={ref} shape={shape} />;
  }
);
