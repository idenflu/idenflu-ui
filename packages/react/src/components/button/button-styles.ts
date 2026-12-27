import { cva } from "class-variance-authority";

/** Button and the native file picker trigger share the same variant and color axes. */
export const buttonClasses = cva("idsControl idsButton-root", {
  variants: {
    variant: {
      default: "idsButton-default",
      soft: "idsButton-soft",
      outline: "idsButton-outline",
      ghost: "idsButton-ghost",
      text: "idsButton-text",
    },
    color: {
      primary: "idsButton-primary",
      secondary: "idsButton-secondary",
      danger: "idsButton-danger",
    },
    grouped: { true: "idsButton-grouped" },
    wrapped: { true: "idsButton-wrapped" },
    fullWidth: { true: "idsButton-fullWidth", false: null },
    iconOnly: { true: "idsButton-icon", false: null },
  },
});
