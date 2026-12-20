import * as React from "react";
import { type BadgeProps } from "./Badge";

export type BadgeAnchorOffset = (
  | { top?: number; bottom?: never }
  | { top?: never; bottom: number }
) & (
  | { right?: number; left?: never }
  | { right?: never; left: number }
);

export interface BadgeAnchorProps {
  children: React.ReactNode;
  badge?: React.ReactElement<BadgeProps> | null;
  /** Physical offsets in pixels. Each axis defaults to top or right at 0px. */
  offset?: BadgeAnchorOffset;
}

export const BadgeAnchor = React.forwardRef<
  HTMLSpanElement,
  BadgeAnchorProps
>(function BadgeAnchor({ children, badge, offset }, ref) {
  const { top, right, bottom, left } = offset ?? {};
  return (
    <span ref={ref} className="idsBadgeAnchor-root">
      {children}
      {badge && (
        <span
          className="idsBadgeAnchor-overlay"
          style={{
            top: bottom === undefined ? (top ?? 0) : undefined,
            bottom,
            right: left === undefined ? (right ?? 0) : undefined,
            left,
          }}
        >
          {badge}
        </span>
      )}
    </span>
  );
});
