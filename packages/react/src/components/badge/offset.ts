import type * as React from "react";

export type BadgeAnchorOffset = (
  | { top?: number; bottom?: never }
  | { top?: never; bottom: number }
) & (
  | { right?: number; left?: never }
  | { right?: never; left: number }
);

/** Physical overlay position. Each axis defaults to top or right at 0px. */
export function overlayPosition(
  offset: BadgeAnchorOffset | undefined
): React.CSSProperties {
  const { top, right, bottom, left } = offset ?? {};
  return {
    top: bottom === undefined ? (top ?? 0) : undefined,
    bottom,
    right: left === undefined ? (right ?? 0) : undefined,
    left,
  };
}
