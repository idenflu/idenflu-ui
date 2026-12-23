import * as React from "react";
import { cva } from "class-variance-authority";

export type CardProps = React.HTMLAttributes<HTMLElement> & {
  /**
   * 기본 카드는 테두리로, fill은 배경색으로 영역을 구분합니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
};

const cardClasses = cva("idsCard-root", {
  variants: {
    variant: { default: null, fill: "idsCard-fill" },
  },
});

export const Card = React.forwardRef<HTMLElement, CardProps>(function Card({ className, variant = "default", ...props }, ref) {
  return (
    <article
      {...props}
      ref={ref}
      className={cardClasses({ variant, className })}
    />
  );
});

export type CardTitleProps = React.HTMLAttributes<HTMLHeadingElement> & {
  /**
   * 카드가 놓인 문서의 제목 구조에 맞는 태그입니다. 글자 크기는 바뀌지 않습니다.
   * @defaultValue 'h3'
   */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
};

export const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  CardTitleProps
>(function CardTitle({
  as: Heading = "h3",
  className,
  ...props
}, ref) {
  return (
    <Heading
      {...props}
      ref={ref}
      className={className ? `idsCard-title ${className}` : "idsCard-title"}
    />
  );
});

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(function CardDescription({
  className,
  ...props
}, ref) {
  return (
    <p
      {...props}
      ref={ref}
      className={
        className ? `idsCard-description ${className}` : "idsCard-description"
      }
    />
  );
});

export const CardLabel = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement>
>(function CardLabel({
  className,
  ...props
}, ref) {
  return (
    <span
      {...props}
      ref={ref}
      className={className ? `idsCard-label ${className}` : "idsCard-label"}
    />
  );
});

export const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(function CardFooter({
  className,
  ...props
}, ref) {
  return (
    <div
      {...props}
      ref={ref}
      className={className ? `idsCard-footer ${className}` : "idsCard-footer"}
    />
  );
});
