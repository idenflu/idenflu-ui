import * as React from "react";
import { Icon } from "../icon/Icon";
import { SelectionField, type SelectionFieldProps } from "./SelectionField";

export interface CheckboxProps extends SelectionFieldProps {
  indeterminate?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ indeterminate = false, onChange, ...props }, ref) {
    // A duplicate can become the group's owner when the previous item leaves.
    // Forward the replacement node as well as its indeterminate state.
    const inputRef = React.useCallback((node: HTMLInputElement | null) => {
      if (node) node.indeterminate = indeterminate;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    }, [ref, indeterminate]);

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
