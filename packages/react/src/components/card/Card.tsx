import * as React from "react";

export type CardProps = React.HTMLAttributes<HTMLElement> & {
  /** Corner radius; numbers are interpreted as pixels. Defaults to 0px. */
  radius?: React.CSSProperties["borderRadius"];
};

export const Card = ({ className, radius, style, ...props }: CardProps) => {
  return (
    <article
      {...props}
      className={className ? `idsCard-root ${className}` : "idsCard-root"}
      style={radius === undefined ? style : { borderRadius: radius, ...style }}
    />
  );
};

export type CardTitleProps = React.HTMLAttributes<HTMLHeadingElement> & {
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
};

export const CardTitle = ({
  as: Heading = "h3",
  className,
  ...props
}: CardTitleProps) => {
  return (
    <Heading
      {...props}
      className={className ? `idsCard-title ${className}` : "idsCard-title"}
    />
  );
};

export const CardDescription = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) => {
  return (
    <p
      {...props}
      className={
        className ? `idsCard-description ${className}` : "idsCard-description"
      }
    />
  );
};

export const CardLabel = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => {
  return (
    <span
      {...props}
      className={className ? `idsCard-label ${className}` : "idsCard-label"}
    />
  );
};

export const CardFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      {...props}
      className={className ? `idsCard-footer ${className}` : "idsCard-footer"}
    />
  );
};
