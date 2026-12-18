import * as React from "react";
import { cva } from "class-variance-authority";

export interface DividerProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  orientation?: "horizontal" | "vertical";
  variant?: "solid" | "dashed";
  align?: "start" | "center" | "end";
  decorative?: boolean;
  label?: React.ReactNode;
}

const dividerClasses = cva("idsDivider-root", {
  variants: {
    orientation: {
      horizontal: "idsDivider-horizontal",
      vertical: "idsDivider-vertical",
    },
    variant: {
      solid: "idsDivider-solid",
      dashed: "idsDivider-dashed",
    },
    align: {
      start: "idsDivider-start",
      center: "idsDivider-center",
      end: "idsDivider-end",
    },
    hasLabel: {
      true: "idsDivider-labeled",
    },
  },
});

export const Divider = React.forwardRef<HTMLDivElement, DividerProps>(
  (
    {
      orientation = "horizontal",
      variant = "solid",
      align = "center",
      decorative = false,
      label,
      className,
      "aria-label": ariaLabel,
      "aria-labelledby": labelledBy,
      ...props
    },
    ref
  ) => {
    const labelId = React.useId();
    const hasLabel = label != null && label !== false && label !== "";

    return (
      <div
        {...props}
        ref={ref}
        role={decorative ? "presentation" : "separator"}
        aria-hidden={decorative || props["aria-hidden"]}
        aria-orientation={decorative ? undefined : orientation}
        aria-label={decorative ? undefined : ariaLabel}
        aria-labelledby={
          decorative
            ? undefined
            : labelledBy || (!ariaLabel && hasLabel ? labelId : undefined)
        }
        className={dividerClasses({
          orientation,
          variant,
          align,
          hasLabel,
          className,
        })}
      >
        {hasLabel && (
          <span id={labelId} className="idsDivider-label">
            {label}
          </span>
        )}
      </div>
    );
  }
);
