import * as React from "react";

import { extractBoxStyles, type BoxStyleProps } from "./box-styles";

type BoxTag = keyof HTMLElementTagNameMap & keyof React.JSX.IntrinsicElements;

export type BoxProps<Tag extends BoxTag = "div"> = BoxStyleProps &
  Omit<React.ComponentPropsWithRef<Tag>, keyof BoxStyleProps> &
  (Tag extends "div" ? { as?: Tag } : { as: Tag });

/**
 * A container that applies CSS props as inline styles and defaults to a div.
 * Explicit style entries take precedence over the corresponding CSS props.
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
