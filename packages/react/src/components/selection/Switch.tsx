import * as React from "react";
import { SelectionField, type SelectionFieldProps } from "./SelectionField";

export type SwitchProps = SelectionFieldProps;

export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  function Switch(props, ref) {
    return <SelectionField {...props} kind="switch" inputRef={ref} />;
  }
);
