import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import type { Size } from "../../shared/types";

export interface SelectionFieldProps
  extends Omit<
    React.ComponentPropsWithoutRef<"input">,
    "children" | "role" | "size" | "type"
  > {
  label: React.ReactNode;
  description?: React.ReactNode;
  size?: Size;
  containerClassName?: string;
}

const selectionFieldClasses = cva("idsSelection", {
  variants: {
    kind: {
      checkbox: "idsSelection-checkbox",
      radio: "idsSelection-radio",
      switch: "idsSelection-switch",
    },
  },
});

const selectionInputClasses = cva("idsSelection-input");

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
  description,
  size: sizeProp,
  containerClassName,
  className,
  id,
  "aria-describedby": describedBy,
  ...inputProps
}: FieldProps) {
  const size = useControlSize(sizeProp);
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const descriptionId = description != null && `${generatedId}-description`;

  return (
    <div
      className={selectionFieldClasses({ kind, className: containerClassName })}
      data-size={size}
    >
      <label className="idsSelection-label" htmlFor={inputId}>
        <span className="idsSelection-control">
          <input
            {...inputProps}
            ref={inputRef}
            id={inputId}
            type={kind === "radio" ? "radio" : "checkbox"}
            role={kind === "switch" ? "switch" : undefined}
            className={selectionInputClasses({ className })}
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
        <div id={descriptionId} className="idsSelection-description">
          {description}
        </div>
      )}
    </div>
  );
}
