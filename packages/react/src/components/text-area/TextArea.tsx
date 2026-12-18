import * as React from "react";
import { cva } from "class-variance-authority";
import { RequiredMark } from "../../shared/RequiredMark";
import { type FieldClassNames } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { type Alignment } from "../../shared/types";

export interface TextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: React.ReactNode;
  /** Keep the label accessible while hiding it visually. */
  hideLabel?: boolean;
  helperText?: React.ReactNode;
  error?: React.ReactNode;
  alignment?: Alignment;
  /** Field style. fill uses a filled background with a transparent border until hover or focus. Defaults to "default". */
  variant?: "default" | "fill";
  /** Added to the outer field that holds the label, textarea and messages. Use classNames.input for the textarea. */
  className?: string;
  /** Classes for inner elements. Supported keys: label, input, helperText, error. */
  classNames?: FieldClassNames;
}

const rootClasses = cva("idsField-root idsTextArea-root", {
  variants: {
    alignment: {
      start: "idsField-alignStart",
      center: "idsField-alignCenter",
      end: "idsField-alignEnd",
    },
    hideLabel: { true: "idsField-labelHidden", false: null },
    variant: { default: null, fill: "idsField-fill" },
  },
});

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(
    {
      id,
      label,
      hideLabel = false,
      helperText,
      error,
      alignment,
      variant = "default",
      className,
      classNames,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) {
    const generated = React.useId();
    const inputId = id || `textarea-${generated}`;
    const helperId = `${inputId}-help`;
    const errorId = `${inputId}-error`;
    const showError = hasFieldError(error);
    const described =
      [describedBy, helperText != null && helperId, showError && errorId]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div className={rootClasses({ alignment, hideLabel, variant, className })}>
        <label
          className={`idsField-label${
            classNames?.label ? ` ${classNames.label}` : ""
          }`}
          htmlFor={inputId}
        >
          {label}
          {props.required && !hideLabel && <RequiredMark />}
        </label>
        <textarea
          {...props}
          ref={ref}
          id={inputId}
          aria-describedby={described}
          aria-invalid={showError ? true : ariaInvalid}
          className={`idsField-input idsTextArea-input${
            classNames?.input ? ` ${classNames.input}` : ""
          }`}
        />
        {helperText != null && (
          <p
            className={`idsField-helper${
              classNames?.helperText ? ` ${classNames.helperText}` : ""
            }`}
            id={helperId}
          >
            {helperText}
          </p>
        )}
        {showError && (
          <p
            className={`idsField-helper idsField-error${
              classNames?.error ? ` ${classNames.error}` : ""
            }`}
            id={errorId}
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);
