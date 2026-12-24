import { cva } from "class-variance-authority";
import * as React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * 불러올 내용의 모양입니다.
   * @defaultValue 'square'
   */
  shape?: "square" | "rounded" | "circle";
  /**
   * 너비입니다. 숫자는 px이며 CSS 길이도 사용할 수 있습니다. style의 width가 우선합니다.
   * @defaultValue undefined
   */
  width?: number | string;
  /**
   * 높이입니다. 숫자는 px이며 CSS 길이도 사용할 수 있습니다. style의 height가 우선합니다.
   * @defaultValue undefined
   */
  height?: number | string;
  /**
   * 움직이는 방식입니다. false이면 멈춘 상태로 표시하며, 움직임 줄이기 설정에서는 항상
   * 멈춥니다.
   * @defaultValue 'pulse'
   */
  animation?: "pulse" | "wave" | false;
}

const skeletonClasses = cva("idsSkeleton-root", {
  variants: {
    shape: {
      square: "idsSkeleton-square",
      rounded: "idsSkeleton-rounded",
      circle: "idsSkeleton-circle",
    },
    animation: {
      pulse: "idsSkeleton-motion-pulse",
      wave: "idsSkeleton-motion-wave",
      false: null,
    },
  },
  defaultVariants: {
    shape: "square",
    animation: "pulse",
  },
});

export const Skeleton = React.forwardRef<
  HTMLSpanElement,
  SkeletonProps
>(function Skeleton({
  shape,
  width,
  height,
  animation,
  className,
  style,
  ...props
}, ref) {
  return (
    <span
      {...props}
      ref={ref}
      aria-hidden="true"
      className={skeletonClasses({ shape, animation, className })}
      style={{ width, height, ...style }}
    />
  );
});
