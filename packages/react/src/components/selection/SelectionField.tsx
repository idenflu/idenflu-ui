import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";
import { SelectionGroupContext } from "./selection-group-context";

/**
 * Classes added to the inner elements of Checkbox, Radio and Switch after the
 * package classes. className targets the outer element, like every field.
 */
export interface SelectionClassNames {
  /** The label element that holds the control and the label text. */
  label?: string;
  /** The native input. */
  input?: string;
  /** description text below the label. */
  description?: string;
}

export interface SelectionFieldProps
  extends Omit<
    React.ComponentPropsWithoutRef<"input">,
    "children" | "role" | "size" | "type"
  > {
  label: React.ReactNode;
  /** Keep the label text accessible while hiding it visually. */
  hideLabel?: boolean;
  description?: React.ReactNode;
  size?: Size;
  /** Added to the outer element that holds the control, label and description. Use classNames.input for the input. */
  className?: string;
  /** Classes for inner elements. Supported keys: label, input, description. */
  classNames?: SelectionClassNames;
}

const selectionFieldClasses = cva("idsSelection", {
  variants: {
    kind: {
      checkbox: "idsSelection-checkbox",
      radio: "idsSelection-radio",
      switch: "idsSelection-switch",
    },
    hideLabel: { true: "idsSelection-labelHidden", false: null },
  },
});

interface FieldProps extends SelectionFieldProps {
  kind: "checkbox" | "radio" | "switch";
  indicator?: React.ReactNode;
  inputRef: React.Ref<HTMLInputElement>;
}

export function SelectionField({
  kind,
  indicator,
  inputRef,
  label,
  hideLabel = false,
  description,
  size: sizeProp,
  className,
  classNames,
  id,
  "aria-describedby": describedBy,
  ...inputProps
}: FieldProps) {
  const size = useControlSize(sizeProp);
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const descriptionId = description != null && `${generatedId}-description`;
  // A CheckboxGroup reaches Checkbox and Switch, a RadioGroup reaches Radio.
  const context = React.useContext(SelectionGroupContext);
  const group =
    context && (context.kind === "radio") === (kind === "radio")
      ? context
      : null;
  const itemValue =
    inputProps.value == null ? undefined : String(inputProps.value);
  // A group that owns the selection checks the item by its value. An item it cannot
  // tell apart, without a value or repeating an earlier one, keeps its own checked
  // state and native value instead of following a value shared with its siblings.
  const [duplicate, setDuplicate] = React.useState(false);
  const register = group?.register;
  useClientLayoutEffect(() => register?.(itemValue, setDuplicate), [register, itemValue]);
  const groupValue = duplicate ? undefined : itemValue;
  const groupSelection =
    group?.isSelected && groupValue !== undefined
      ? {
          checked: group.isSelected(groupValue),
          defaultChecked: undefined,
          onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
            inputProps.onChange?.(event);
            group.onSelectedChange?.(groupValue, event.currentTarget.checked);
          },
        }
      : null;

  return (
    <div
      className={selectionFieldClasses({ kind, hideLabel, className })}
      data-size={size}
    >
      <label
        className={`idsSelection-label${
          classNames?.label ? ` ${classNames.label}` : ""
        }`}
        htmlFor={inputId}
      >
        <span className="idsSelection-control">
          <input
            key={groupSelection ? "managed" : "individual"}
            {...inputProps}
            name={inputProps.name ?? group?.name}
            required={inputProps.required ?? group?.required}
            {...groupSelection}
            ref={inputRef}
            id={inputId}
            type={kind === "radio" ? "radio" : "checkbox"}
            role={kind === "switch" ? "switch" : undefined}
            className={`idsSelection-input${
              classNames?.input ? ` ${classNames.input}` : ""
            }`}
            aria-describedby={
              [describedBy, descriptionId].filter(Boolean).join(" ") ||
              undefined
            }
          />
          <span className="idsSelection-indicator" aria-hidden="true">
            {indicator}
          </span>
        </span>
        <span className="idsSelection-labelText">{label}</span>
      </label>
      {descriptionId && (
        <div
          id={descriptionId}
          className={`idsSelection-description${
            classNames?.description ? ` ${classNames.description}` : ""
          }`}
        >
          {description}
        </div>
      )}
    </div>
  );
}
