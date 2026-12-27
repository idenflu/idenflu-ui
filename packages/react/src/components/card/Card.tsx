import * as React from "react";
import { cva } from "class-variance-authority";

export type CardProps = React.HTMLAttributes<HTMLElement> & {
  /**
   * default는 영역의 data-surface-style을 따릅니다. 지정하지 않은 영역에서는 테두리형입니다.
   * outline, fill, shadow는 각각 테두리, 배경색, 그림자를 이 카드에 고정합니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "outline" | "fill" | "shadow";
  /** 그림자형에서만 적용합니다. 생략하면 영역의 data-shadow-strength 또는 medium을 따릅니다. */
  shadowStrength?: "weak" | "medium" | "strong";
};

const cardClasses = cva("idsCard-root", {
  variants: {
    variant: { default: null, outline: "idsCard-outline", fill: "idsCard-fill", shadow: "idsCard-shadow" },
    shadowStrength: { weak: "idsCard-weak", medium: "idsCard-medium", strong: "idsCard-strong" },
  },
});

export const Card = React.forwardRef<HTMLElement, CardProps>(function Card({ className, variant = "default", shadowStrength, ...props }, ref) {
  return (
    <article
      {...props}
      ref={ref}
      className={cardClasses({ variant, shadowStrength, className })}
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
