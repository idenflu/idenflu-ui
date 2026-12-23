import * as React from "react";
import { cva } from "class-variance-authority";
import type { Alignment } from "../../shared/types";

/** Options shared by Heading, Text and Caption. */
export interface TypographyProps {
  /** 글자색 역할입니다. 현재 테마의 --text 계열 색을 사용합니다. */
  color?: "default" | "secondary" | "accent" | "danger";
  /**
   * 텍스트 정렬입니다. 생략하면 상위 정렬을 상속합니다. 블록 요소에 적용되므로
   * span처럼 문장 안에 놓이는 요소에서는 상위 블록에서 정렬합니다.
   */
  align?: Alignment;
  /** 한 줄로 표시하고 넘치는 내용을 말줄임표로 줄입니다. */
  truncate?: boolean;
  /** 표시할 최대 줄 수입니다. 양의 정수이면 truncate보다 우선하고, 그 밖의 값은 무시합니다. */
  lineClamp?: number;
  /** 숫자 폭을 같게 맞춥니다. 금액이나 갱신되는 수치를 비교할 때 사용합니다. */
  tabularNums?: boolean;
}

const typographyClasses = cva(null, {
  variants: {
    color: {
      default: "idsTypography-default",
      secondary: "idsTypography-secondary",
      accent: "idsTypography-accent",
      danger: "idsTypography-danger",
    },
    align: {
      start: "idsTypography-start",
      center: "idsTypography-center",
      end: "idsTypography-end",
    },
    tabularNums: {
      true: "idsTypography-tabularNums",
    },
    overflow: {
      truncate: "idsTypography-truncate",
      lineClamp: "idsTypography-lineClamp",
    },
    /** Shortened inline elements need a box of their own but stay in the sentence. */
    inlineBox: {
      true: "idsTypography-inlineBox",
    },
  },
});

const blockTags = /^(?:p|h[1-6])$/;

/** Turns the shared options into a class list and inline style, and leaves the native attributes. */
export function typographyAttributes<
  Props extends TypographyProps & {
    className?: string;
    style?: React.CSSProperties;
  },
>(
  tag: string,
  {
    color,
    align,
    truncate,
    lineClamp,
    tabularNums,
    className,
    style,
    ...attributes
  }: Props
) {
  const lines =
    lineClamp !== undefined && Number.isInteger(lineClamp) && lineClamp > 0
      ? lineClamp
      : undefined;
  const overflow = lines ? "lineClamp" : truncate ? "truncate" : undefined;
  return {
    ...attributes,
    className: typographyClasses({
      color,
      align,
      tabularNums: tabularNums || undefined,
      overflow,
      inlineBox: (overflow && !blockTags.test(tag)) || undefined,
      className,
    }),
    style: lines ? { WebkitLineClamp: lines, ...style } : style,
  };
}
