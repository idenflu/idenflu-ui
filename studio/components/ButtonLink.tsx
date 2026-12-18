import * as React from "react";
import type {
  ButtonColor,
  ButtonSize,
  ButtonVariant,
} from "@idenflu/idf-ui-react";

/**
 * A documentation link that navigates like an anchor (href, new tab, middle click)
 * while using the public Button appearance classes.
 */
export function ButtonLink({
  variant = "default",
  color = "primary",
  size = "md",
  className,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: ButtonVariant;
  color?: ButtonColor;
  size?: ButtonSize;
}) {
  return (
    <a
      {...props}
      data-size={size}
      className={`idsControl idsButton-root idsButton-${variant} idsButton-${color} studio-button-link${
        className ? ` ${className}` : ""
      }`}
    />
  );
}
