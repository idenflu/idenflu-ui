import * as React from "react";

export type CardProps = React.HTMLAttributes<HTMLElement> & {
  /** Corner radius; numbers are interpreted as pixels. Defaults to 0px. */
  radius?: React.CSSProperties["borderRadius"];
};

export const Card = React.forwardRef<HTMLElement, CardProps>(function Card({ className, radius, style, ...props }, ref) {
  return (
    <article
      {...props}
      ref={ref}
      className={className ? `idsCard-root ${className}` : "idsCard-root"}
      style={radius === undefined ? style : { borderRadius: radius, ...style }}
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
