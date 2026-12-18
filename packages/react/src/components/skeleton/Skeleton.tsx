import { cva } from "class-variance-authority";
import * as React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Corner shape. Defaults to square. */
  shape?: "square" | "rounded" | "circle";
  width?: number | string;
  height?: number | string;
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
      pulse: "idsSkeleton-pulse",
      wave: "idsSkeleton-wave",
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
