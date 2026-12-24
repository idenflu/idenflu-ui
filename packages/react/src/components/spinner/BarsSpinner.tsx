import * as React from "react";
import { SpinnerMarks, markCount, markPx } from "./SpinnerMarks";
import { SpinnerRoot, bounded, px, spinnerSizes, type SpinnerCommonProps, type SpinnerShape } from "./SpinnerRoot";

interface BarsOptions {
  /**
   * 막대의 개수. 소수는 버리고 2~8로 제한합니다.
   * @defaultValue 3
   */
  count?: number;
  /**
   * 막대의 너비(px). 1부터 높이의 1/3까지로 제한합니다.
   * @defaultValue sm부터 2·3·4·6
   */
  barWidth?: number;
  /**
   * 막대 사이 간격(px). 0부터 높이의 1/3까지로 제한합니다.
   * @defaultValue sm부터 3·4·6·8
   */
  gap?: number;
  /**
   * 막대의 모서리 반경(px). 0이면 각진 막대이고, 막대 너비의 절반부터는 끝이 반원입니다.
   * @defaultValue 막대 너비
   */
  radius?: number;
}

export interface BarsSpinnerProps extends SpinnerCommonProps, BarsOptions {}

export function barsShape({ size = "md", count: countProp, barWidth, gap, radius }: BarsOptions & Pick<SpinnerCommonProps, "size">): SpinnerShape {
  const count = markCount(countProp);
  return {
    className: "idsSpinner-bars",
    vars: {
      "--_ids-spinner-count": count === 3 ? undefined : count,
      "--_ids-spinner-bar": markPx(barWidth, size, 1),
      "--_ids-spinner-gap": markPx(gap, size, 0),
      "--_ids-spinner-radius": px(bounded(radius, 0, spinnerSizes[size])),
    },
    children: <SpinnerMarks count={count} />,
  };
}

export const BarsSpinner = React.forwardRef<HTMLSpanElement, BarsSpinnerProps>(
  function BarsSpinner({ size, count, barWidth, gap, radius, ...props }, ref) {
    return <SpinnerRoot {...props} size={size} rootRef={ref} shape={barsShape({ size, count, barWidth, gap, radius })} />;
  }
);
