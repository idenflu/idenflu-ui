import * as React from "react";
import { SpinnerMarks, markCount, markPx } from "./SpinnerMarks";
import { SpinnerRoot, type SpinnerCommonProps, type SpinnerShape } from "./SpinnerRoot";

interface DotsOptions {
  /**
   * 점의 개수. 소수는 버리고 2~8로 제한합니다.
   * @defaultValue 3
   */
  count?: number;
  /**
   * 점의 지름(px). 1부터 높이의 1/3까지로 제한합니다.
   * @defaultValue sm부터 4·5·6·9
   */
  dotSize?: number;
  /**
   * 점 사이 간격(px). 0부터 높이의 1/3까지로 제한합니다.
   * @defaultValue sm부터 3·4·6·8
   */
  gap?: number;
  /**
   * 움직임. pulse는 차례로 커지고 bounce는 차례로 튀어 오릅니다.
   * @defaultValue pulse
   */
  animation?: "pulse" | "bounce";
}

export interface DotsSpinnerProps extends SpinnerCommonProps, DotsOptions {}

export function dotsShape({ size = "md", count: countProp, dotSize, gap, animation }: DotsOptions & Pick<SpinnerCommonProps, "size">): SpinnerShape {
  const count = markCount(countProp);
  return {
    className: animation === "bounce" ? "idsSpinner-dots idsSpinner-motion-bounce" : "idsSpinner-dots",
    vars: {
      "--_ids-spinner-count": count === 3 ? undefined : count,
      "--_ids-spinner-dot": markPx(dotSize, size, 1),
      "--_ids-spinner-gap": markPx(gap, size, 0),
    },
    children: <SpinnerMarks count={count} />,
  };
}

export const DotsSpinner = React.forwardRef<HTMLSpanElement, DotsSpinnerProps>(
  function DotsSpinner({ size, count, dotSize, gap, animation, ...props }, ref) {
    return <SpinnerRoot {...props} size={size} rootRef={ref} shape={dotsShape({ size, count, dotSize, gap, animation })} />;
  }
);
