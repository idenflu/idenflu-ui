import * as React from "react";
import { Icon } from "../icon/Icon";
import { SelectionField, type SelectionFieldProps } from "./SelectionField";

export interface CheckboxProps extends SelectionFieldProps {
  indeterminate?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ indeterminate = false, onChange, ...props }, ref) {
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useEffect(() => {
      if (inputRef.current) inputRef.current.indeterminate = indeterminate;
    }, [indeterminate]);
    React.useImperativeHandle(ref, () => inputRef.current!, []);

    return (
      <SelectionField
        {...props}
        kind="checkbox"
        inputRef={inputRef}
        onChange={(event) => {
          event.currentTarget.indeterminate = indeterminate;
          onChange?.(event);
        }}
        indicator={
          <>
            <Icon name="check" className="idsSelection-checkIcon" />
            <Icon name="minus" className="idsSelection-minusIcon" />
          </>
        }
      />
    );
  },
);
