import * as React from "react";
import { SpinnerRing, strokeOf, type CircleOptions } from "./SpinnerRing";
import { SpinnerRoot, bounded, type SpinnerCommonProps, type SpinnerShape } from "./SpinnerRoot";

export interface RingSpinnerProps extends SpinnerCommonProps {
  /**
   * 선 두께(px). 최댓값은 지름의 1/4입니다.
   * @defaultValue sm부터 2·2.5·3·4
   */
  thickness?: number;
  /**
   * 회전하는 호 뒤에 배경 원을 표시합니다.
   * @defaultValue true
   */
  track?: boolean;
  /**
   * 호가 가장 길 때의 길이. 둘레에 대한 비율(%)이며 10~80으로 제한합니다.
   * @defaultValue 68
   */
  arcLength?: number;
}

const dash = (length: number) => {
  const visible = Number(length.toFixed(2));
  return `${visible} ${Number((100 - visible).toFixed(2))}`;
};

export function ringShape({ size = "md", thickness, track = true, arcLength }: CircleOptions & { arcLength?: number }): SpinnerShape {
  const longest = bounded(arcLength, 10, 80);
  // The shortest and the resting arc keep their share of the default 68%.
  const ratio = longest === undefined ? undefined : longest / 68;
  return {
    className: "idsSpinner-ring",
    vars: ratio === undefined ? undefined : {
      "--_ids-spinner-arc": dash(32 * ratio),
      "--_ids-spinner-arc-short": dash(18 * ratio),
      "--_ids-spinner-arc-long": dash(68 * ratio),
      "--_ids-spinner-arc-shift": Number((25 * ratio).toFixed(2)),
    },
    children: <SpinnerRing size={size} strokeWidth={strokeOf(size, thickness)} track={track} />,
  };
}

export const RingSpinner = React.forwardRef<HTMLSpanElement, RingSpinnerProps>(
  function RingSpinner({ size, thickness, track, arcLength, ...props }, ref) {
    return <SpinnerRoot {...props} size={size} rootRef={ref} shape={ringShape({ size, thickness, track, arcLength })} />;
  }
);
