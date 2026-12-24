import type * as React from "react";

/** 대상 모서리에서 떨어진 물리적 거리(px)입니다. 세로와 가로 축에서 하나씩 지정합니다. */
export type BadgeAnchorOffset = (
  | {
      /**
       * 위쪽 모서리에서 떨어진 거리입니다. 음수는 대상 바깥쪽으로 옮깁니다.
       * @defaultValue 0
       */
      top?: number;
      bottom?: never;
    }
  | {
      top?: never;
      /** 아래쪽 모서리에서 떨어진 거리입니다. top 대신 지정합니다. */
      bottom: number;
    }
) & (
  | {
      /**
       * 오른쪽 모서리에서 떨어진 거리입니다. 음수는 대상 바깥쪽으로 옮깁니다.
       * @defaultValue 0
       */
      right?: number;
      left?: never;
    }
  | {
      right?: never;
      /** 왼쪽 모서리에서 떨어진 거리입니다. right 대신 지정합니다. */
      left: number;
    }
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
