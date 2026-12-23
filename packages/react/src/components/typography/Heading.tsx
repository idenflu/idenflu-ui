import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";
import { typographyAttributes, type TypographyProps } from "./typography-styles";

export interface HeadingProps
  extends Omit<React.HTMLAttributes<HTMLHeadingElement>, "color">,
    TypographyProps {
  /**
   * 문서 구조에 맞는 제목 단계입니다. 글자 크기는 size로 따로 정합니다.
   * @defaultValue 'h2'
   */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  /**
   * 글자 크기와 행간입니다. 기본 설정에서 sm 16/24px, md 18/28px, lg 24/32px입니다.
   * @defaultValue 'md'
   */
  size?: Size;
}

const headingClasses = cva("idsHeading-root", {
  variants: {
    size: {
      sm: "idsHeading-sm",
      md: "idsHeading-md",
      lg: "idsHeading-lg",
    },
  },
});

/** 화면과 영역의 제목입니다. ref는 렌더링한 제목 요소를 가리킵니다. */
export const Heading = React.forwardRef<
  HTMLHeadingElement,
  HeadingProps
>(function Heading({
  as: Tag = "h2",
  size = "md",
  color = "default",
  ...props
}, ref) {
  const { className, ...attributes } = typographyAttributes(Tag, { ...props, color });
  return (
    <Tag
      {...attributes}
      ref={ref}
      className={headingClasses({ size, className })}
    />
  );
});
