import * as React from "react";
import { Button, type ButtonProps } from "../button/Button";
import { Tooltip, type TooltipProps } from "../tooltip/Tooltip";
import { cva } from "class-variance-authority";

export interface IconButtonProps
  extends Omit<
    ButtonProps,
    "iconOnly" | "fullWidth" | "aria-label" | "aria-labelledby" | "children"
  > {
  /** Accessible name for the button. */
  label: string;
  children: React.ReactNode;
  /** Optional tooltip content. Pass false to omit it. */
  tooltip?: React.ReactNode | false;
  tooltipPlacement?: TooltipProps["placement"];
  /** Delay in milliseconds before showing the tooltip on pointer enter. */
  tooltipEnterDelay?: number;
  /** Delay in milliseconds before hiding the tooltip on pointer leave. */
  tooltipLeaveDelay?: number;
}

/** Square Button with a required accessible name and an optional tooltip. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    {
      label,
      tooltip,
      tooltipPlacement,
      tooltipEnterDelay,
      tooltipLeaveDelay,
      variant = "ghost",
      color = "secondary",
      children,
      className,
      ...props
    },
    ref
  ) {
    const button = (
      <Button
        {...props}
        ref={ref}
        variant={variant}
        color={color}
        iconOnly
        fullWidth={false}
        className={cva("idsIconButton-root")({ className })}
        aria-label={label}
        aria-labelledby={undefined}
      >
        <span className="idsIconButton-content" aria-hidden="true">
          {children}
        </span>
      </Button>
    );
    if (typeof tooltip === "boolean" || tooltip == null) return button;
    return (
      <Tooltip
        content={tooltip}
        placement={tooltipPlacement}
        enterDelay={tooltipEnterDelay}
        leaveDelay={tooltipLeaveDelay}
      >
        {button}
      </Tooltip>
    );
  }
);
