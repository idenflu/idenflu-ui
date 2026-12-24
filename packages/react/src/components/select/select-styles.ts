import { cva } from "class-variance-authority";

/** Select and TreeSelect render the same trigger, value, and popup slots. */
export const selectClasses = cva("idsControl idsSelect-root", {
  variants: {
    search: { true: "idsSelect-search" },
    variant: { default: null, fill: "idsSelect-fill" },
  },
});

export const selectSlots = {
  field: "idsSelect-field",
  trigger: "idsSelect-trigger",
  valueContent: "idsSelect-valueContent",
  valueText: "idsSelect-valueText",
  chevron: "idsSelect-chevron",
  valueClear: "idsSelect-valueClear",
  clearIcon: "idsSelect-clearIcon",
  popup: "idsSelect-popup",
  popupSearch: "idsSelect-popupSearch",
  popupInput: "idsSelect-popupInput",
  empty: "idsSelect-empty",
} as const;
