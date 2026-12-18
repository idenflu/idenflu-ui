import { cva } from "class-variance-authority";
import * as React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "rectangular" | "circular" | "rounded";
  width?: number | string;
  height?: number | string;
  animation?: "pulse" | "wave" | false;
}

const skeletonClasses = cva("idsSkeleton-root", {
  variants: {
    variant: {
      rectangular: "idsSkeleton-rectangular",
      circular: "idsSkeleton-circular",
      rounded: "idsSkeleton-rounded",
    },
    animation: {
      pulse: "idsSkeleton-pulse",
      wave: "idsSkeleton-wave",
      false: null,
    },
  },
  defaultVariants: {
    variant: "rectangular",
    animation: "pulse",
  },
});

export const Skeleton = React.forwardRef<
  HTMLSpanElement,
  SkeletonProps
>(function Skeleton({
  variant,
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
      className={skeletonClasses({ variant, animation, className })}
      style={{ width, height, ...style }}
    />
  );
});
