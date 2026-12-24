import * as React from "react";
import { type Size } from "../../shared/types";
import { cva } from "class-variance-authority";

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * 아바타 크기를 sm·md·lg로 정합니다.
   * @defaultValue 'md'
   */
  size?: Size;
  /**
   * circle은 원형, square는 각진 모서리입니다.
   * @defaultValue 'circle'
   */
  shape?: "square" | "circle";
  /**
   * primary는 브랜드 색 배경, neutral은 중립 배경입니다.
   * @defaultValue 'primary'
   */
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
