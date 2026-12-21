import * as React from "react";
import { type BadgeProps } from "./Badge";

import { overlayPosition, type BadgeAnchorOffset } from "./offset";

export type { BadgeAnchorOffset };

export interface BadgeAnchorProps {
  children: React.ReactNode;
  badge?: React.ReactElement<BadgeProps> | null;
  /** Physical offsets in pixels. Each axis defaults to top or right at 0px. */
  offset?: BadgeAnchorOffset;
}

/**
 * Places a Badge element over its children. Kept for existing code: new code
 * wraps the target in Badge itself (`<Badge count={3}>…</Badge>`,
 * `<Badge dot={hasUnread}>…</Badge>`), which takes the same offset.
 */
export const BadgeAnchor = React.forwardRef<
  HTMLSpanElement,
  BadgeAnchorProps
>(function BadgeAnchor({ children, badge, offset }, ref) {
  return (
    <span ref={ref} className="idsBadgeAnchor-root">
      {children}
      {badge && (
        <span className="idsBadgeAnchor-overlay" style={overlayPosition(offset)}>
          {badge}
        </span>
      )}
    </span>
  );
});
