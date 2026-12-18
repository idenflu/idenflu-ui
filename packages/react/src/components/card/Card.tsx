import * as React from "react";
import { cva } from "class-variance-authority";

export type CardProps = React.HTMLAttributes<HTMLElement> & {
  /** Corner shape. square has no radius and rounded uses 8px. Use style for other radii. */
  shape?: "square" | "rounded";
};

const cardClasses = cva("idsCard-root", {
  variants: {
    shape: { square: null, rounded: "idsCard-rounded" },
  },
});

export const Card = React.forwardRef<HTMLElement, CardProps>(function Card({ className, shape = "square", ...props }, ref) {
  return (
    <article
      {...props}
      ref={ref}
      className={cardClasses({ shape, className })}
    />
  );
});

export type CardTitleProps = React.HTMLAttributes<HTMLHeadingElement> & {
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
