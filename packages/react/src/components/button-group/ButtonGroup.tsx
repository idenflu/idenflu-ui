import * as React from "react";
import type { Size } from "../../shared/types";
import { cva } from "class-variance-authority";

export interface ButtonGroupProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "role"> {
  size?: Size;
}

const buttonGroupClasses = cva("idsControl idsButtonGroup-root", {
  variants: {
    size: {
      sm: "idsButtonGroup-sm",
      md: "idsButtonGroup-md",
      lg: "idsButtonGroup-lg",
    },
  },
});

export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(
  function ButtonGroup({ className, size, ...props }, ref) {
    return (
      <div
        {...props}
        ref={ref}
        role="group"
        data-size={size}
        className={buttonGroupClasses({ size, className })}
      />
    );
  }
);
