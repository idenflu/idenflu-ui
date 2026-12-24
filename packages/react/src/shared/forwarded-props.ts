import type * as React from "react";

/** Focus events reported for a whole component, including its buttons and popup. */
export interface FocusWithinProps {
  /**
   * 포커스가 컴포넌트 밖에서 안으로 들어오면 한 번 호출합니다. 안에 있는 버튼이나
   * 팝업 사이를 이동할 때는 호출하지 않습니다.
   * @defaultValue undefined
   */
  onFocus?: React.FocusEventHandler<HTMLElement>;
  /**
   * 포커스가 컴포넌트와 팝업을 모두 벗어나면 한 번 호출합니다. 폼 라이브러리에서
   * 방문한 필드를 기록할 때 사용합니다.
   * @defaultValue undefined
   */
  onBlur?: React.FocusEventHandler<HTMLElement>;
}

/**
 * data-* attributes among props the component does not read. JSX accepts any
 * data-* attribute, so a component that drops them fails without a type error.
 * Spread the result before the attributes the component sets itself.
 */
export function dataAttributes(props: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).filter(([name]) => name.startsWith("data-"))
  );
}

// Elements whose current visit was reported. React sends no blur when it removes the
// focused element, so focus that returns to the same component continues that visit.
const visited = new WeakSet<Element>();

/**
 * Handlers for the element that contains the control and its popup. Moves inside
 * that element are ignored, so each visit reports one onFocus and one onBlur.
 */
export function focusWithin({ onFocus, onBlur }: FocusWithinProps) {
  const inside = (event: React.FocusEvent<HTMLElement>) =>
    event.currentTarget.contains(event.relatedTarget as Node | null);
  const reported = onFocus || onBlur;
  return {
    onFocus:
      reported &&
      ((event: React.FocusEvent<HTMLElement>) => {
        if (inside(event) || visited.has(event.currentTarget)) return;
        visited.add(event.currentTarget);
        onFocus?.(event);
      }),
    onBlur:
      reported &&
      ((event: React.FocusEvent<HTMLElement>) => {
        if (inside(event)) return;
        visited.delete(event.currentTarget);
        onBlur?.(event);
      }),
  };
}
