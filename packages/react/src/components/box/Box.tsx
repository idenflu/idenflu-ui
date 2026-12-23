import * as React from "react";

import { extractBoxStyles, type BoxStyleProps } from "./box-styles";

type BoxTag = keyof HTMLElementTagNameMap & keyof React.JSX.IntrinsicElements;

export type BoxProps<Tag extends BoxTag = "div"> = BoxStyleProps &
  Omit<React.ComponentPropsWithRef<Tag>, keyof BoxStyleProps> &
  (Tag extends "div"
    ? {
        /**
         * 콘텐츠의 의미에 맞는 HTML 태그입니다.
         * @defaultValue 'div'
         */
        as?: Tag;
      }
    : {
        /** 콘텐츠의 의미에 맞는 HTML 태그입니다. */
        as: Tag;
      });

/**
 * CSS 속성을 인라인 스타일로 적용하는 컨테이너입니다. 같은 속성을 style에도 지정하면
 * style이 우선합니다.
 */
export const Box = React.forwardRef<
  HTMLElement,
  React.HTMLAttributes<HTMLElement> & BoxStyleProps & { as?: BoxTag }
>(({ as: Tag = "div", style, ...domProps }, ref) => {
  const boxStyle = extractBoxStyles(domProps);
  return React.createElement(Tag, {
    ...domProps,
    ref,
    style: { ...boxStyle, ...style },
  });
}) as {
  <Tag extends BoxTag>(
    props: BoxProps<Tag> & { as: Tag }
  ): React.ReactElement | null;
  (props: BoxProps): React.ReactElement | null;
};
