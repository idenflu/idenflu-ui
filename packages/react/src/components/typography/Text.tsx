import * as React from "react";
import { cva } from "class-variance-authority";
import { typographyAttributes, type TypographyProps } from "./typography-styles";

export interface TextProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "color">,
    TypographyProps {
  /** 렌더링할 요소입니다. 문단은 p, 중요한 내용은 strong, 강조할 어구는 em을 사용합니다. */
  as?: "span" | "p" | "strong" | "em";
  /** 글자 굵기입니다. 생략하면 regular이며, as가 strong이면 semibold입니다. */
  weight?: "regular" | "medium" | "semibold" | "bold";
}

const textClasses = cva("idsText-root", {
  variants: {
    weight: {
      regular: "idsText-regular",
      medium: "idsText-medium",
      semibold: "idsText-semibold",
      bold: "idsText-bold",
    },
  },
});

/** 본문 크기의 텍스트입니다. ref는 렌더링한 요소를 가리킵니다. */
export const Text = React.forwardRef<HTMLElement, TextProps>(function Text({
  as: Tag = "span",
  weight = Tag === "strong" ? "semibold" : "regular",
  color = "default",
  ...props
}, ref) {
  const { className, ...attributes } = typographyAttributes(Tag, { ...props, color });
  // Every tag is an HTMLElement; the cast only satisfies the paragraph in the union.
  return (
    <Tag
      {...attributes}
      ref={ref as React.Ref<HTMLParagraphElement>}
      className={textClasses({ weight, className })}
    />
  );
});
