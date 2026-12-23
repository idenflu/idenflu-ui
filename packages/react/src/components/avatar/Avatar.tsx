import * as React from "react";
import { type Size } from "../../shared/types";
import { cva } from "class-variance-authority";

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: Size;
  /** Corner shape. Defaults to circle. */
  shape?: "square" | "circle";
  color?: "primary" | "neutral";
}

const avatarClasses = cva("idsAvatar-root", {
  variants: {
    size: {
      sm: "idsAvatar-sm",
      md: "idsAvatar-md",
      lg: "idsAvatar-lg",
    },
    shape: {
      square: "idsAvatar-square",
      circle: "idsAvatar-circle",
    },
    color: {
      primary: "idsAvatar-primary",
      neutral: "idsAvatar-neutral",
    },
  },
});

export const Avatar = React.forwardRef<
  HTMLSpanElement,
  AvatarProps
>(function Avatar({
  size = "md",
  shape = "circle",
  color = "primary",
  className,
  ...props
}, ref) {
  return (
    <span
      {...props}
      ref={ref}
      className={avatarClasses({ size, shape, color, className })}
    />
  );
});
