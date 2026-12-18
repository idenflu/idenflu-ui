import type * as React from "react";

const stylePropNames = [
  "boxSizing",
  "display",
  "width",
  "minWidth",
  "maxWidth",
  "height",
  "minHeight",
  "maxHeight",
  "margin",
  "marginBlock",
  "marginInline",
  "padding",
  "paddingBlock",
  "paddingInline",
  "gap",
  "rowGap",
  "columnGap",
  "alignItems",
  "alignSelf",
  "justifyContent",
  "justifyItems",
  "justifySelf",
  "flex",
  "flexBasis",
  "flexDirection",
  "flexGrow",
  "flexShrink",
  "flexWrap",
  "gridTemplateColumns",
  "gridTemplateRows",
  "gridColumn",
  "gridRow",
  "backgroundColor",
  "color",
  "border",
  "borderRadius",
  "overflow",
  "overflowX",
  "overflowY",
] as const satisfies readonly (keyof React.CSSProperties)[];

const spacingAliases = {
  pt: "paddingTop",
  pb: "paddingBottom",
  pr: "paddingRight",
  pl: "paddingLeft",
  mt: "marginTop",
  mb: "marginBottom",
  ml: "marginLeft",
  mr: "marginRight",
} as const satisfies Record<string, keyof React.CSSProperties>;

type SpacingAlias = keyof typeof spacingAliases;
export type BoxStyleProps = Pick<
  React.CSSProperties,
  (typeof stylePropNames)[number]
> & {
  [Alias in SpacingAlias]?: React.CSSProperties[(typeof spacingAliases)[Alias]];
};

export function extractBoxStyles(domProps: BoxStyleProps): React.CSSProperties {
  const inlineStyle: React.CSSProperties = {};
  for (const name of stylePropNames) {
    if (name in domProps) {
      Object.assign(inlineStyle, { [name]: domProps[name] });
      delete domProps[name];
    }
  }
  for (const alias of Object.keys(spacingAliases) as SpacingAlias[]) {
    if (alias in domProps) {
      inlineStyle[spacingAliases[alias]] = domProps[alias];
      delete domProps[alias];
    }
  }
  return inlineStyle;
}
