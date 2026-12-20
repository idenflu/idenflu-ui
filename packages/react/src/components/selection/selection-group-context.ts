import * as React from "react";

/**
 * What a CheckboxGroup or RadioGroup shares with the items inside it. A
 * checkbox group reaches Checkbox and Switch, a radio group reaches Radio, and
 * other items ignore it. Kept apart from the groups so Select and DataGrid,
 * which render Checkbox, do not bundle the group components.
 */
export interface SelectionGroupContextValue {
  kind: "checkbox" | "radio";
  /** Submission name for items that do not set their own. */
  name?: string;
  /** Native required state for items that do not set their own. */
  required?: boolean;
  /** Mounted items with the same value must not all follow one selection. */
  register?: (value: string | undefined, setDuplicate: (duplicate: boolean) => void) => () => void;
  isSelected?: (value: string) => boolean;
  onSelectedChange?: (value: string, checked: boolean) => void;
}

export const SelectionGroupContext =
  React.createContext<SelectionGroupContextValue | null>(null);
