import * as React from "react";
import { SelectionField, type SelectionFieldProps } from "./SelectionField";

export type RadioProps = SelectionFieldProps;

export const Radio = React.forwardRef<HTMLInputElement, RadioProps>(
  function Radio(props, ref) {
    return <SelectionField {...props} kind="radio" inputRef={ref} />;
  },
);
