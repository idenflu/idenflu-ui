import * as React from "react";
import { cva } from "class-variance-authority";
import { typographyAttributes, type TypographyProps } from "./typography-styles";

export interface CaptionProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "color">,
    TypographyProps {
  /**
   * 렌더링할 요소입니다. 문단은 p, 저작권·법적 고지 같은 부가 설명은 small을 사용합니다.
   * @defaultValue 'span'
   */
  as?: "span" | "p" | "small";
}

const captionClasses = cva("idsCaption-root");

/** 날짜·단위·보조 설명처럼 본문보다 작은 텍스트입니다. ref는 렌더링한 요소를 가리킵니다. */
export const Caption = React.forwardRef<
  HTMLElement,
  CaptionProps
>(function Caption({
  as: Tag = "span",
  color = "secondary",
  ...props
}, ref) {
  const { className, ...attributes } = typographyAttributes(Tag, { ...props, color });
  // Every tag is an HTMLElement; the cast only satisfies the paragraph in the union.
  return (
    <Tag
      {...attributes}
      ref={ref as React.Ref<HTMLParagraphElement>}
      className={captionClasses({ className })}
    />
  );
});
