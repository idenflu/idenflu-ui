import { cva } from "class-variance-authority";

/** Shared by interactive tooltips and the non-interactive truncated value preview. */
export const tooltipClasses = cva("idsTooltip-root", {
  variants: {
    nestedTrigger: { true: "idsTooltip-nestedTrigger" },
  },
});

export const tooltipContent = cva("idsTooltip-content");
