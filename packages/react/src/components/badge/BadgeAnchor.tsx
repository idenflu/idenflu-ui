import * as React from "react";
import { type BadgeProps } from "./Badge";

import { overlayPosition, type BadgeAnchorOffset } from "./offset";

export type { BadgeAnchorOffset };

export interface BadgeAnchorProps {
  /** 배지를 붙일 대상입니다. */
  children: React.ReactNode;
  /**
   * 대상 위에 표시할 Badge 요소입니다. null이면 대상만 표시합니다.
   * @defaultValue undefined
   */
  badge?: React.ReactElement<BadgeProps> | null;
  /**
   * 대상 모서리에서 떨어진 물리적 거리(px)입니다. 생략한 축은 0px입니다.
   * @defaultValue top 0 · right 0
   */
  offset?: BadgeAnchorOffset;
}

/**
 * 대상 위에 Badge 요소를 놓습니다. 기존 코드를 위해 유지하며, 새 코드에서는 같은 offset을
 * 받는 Badge로 대상을 직접 감쌉니다(`<Badge count={3}>…</Badge>`,
 * `<Badge dot={hasUnread}>…</Badge>`).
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
