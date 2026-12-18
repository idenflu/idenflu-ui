import * as React from "react";
import { cva } from "class-variance-authority";
import { RequiredMark } from "../../shared/RequiredMark";
import { type Alignment } from "../../shared/types";

export interface TextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: React.ReactNode;
  helperText?: React.ReactNode;
  error?: React.ReactNode;
  alignment?: Alignment;
  /** Field style. fill uses a filled background with a transparent border until hover or focus. Defaults to "default". */
  variant?: "default" | "fill";
  containerClassName?: string;
}

const rootClasses = cva("idsField-root idsTextArea-root", {
  variants: {
    alignment: {
      start: "idsField-alignStart",
      center: "idsField-alignCenter",
      end: "idsField-alignEnd",
    },
    variant: { default: null, fill: "idsField-fill" },
  },
});

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(
    {
      id,
      label,
      helperText,
      error,
      alignment,
      variant = "default",
      containerClassName,
      className,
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
    const described =
      [describedBy, helperText != null && helperId, error != null && errorId]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div className={rootClasses({ alignment, variant, className: containerClassName })}>
        <label className="idsField-label" htmlFor={inputId}>
          {label}
          {props.required && <RequiredMark />}
        </label>
        <textarea
          {...props}
          ref={ref}
          id={inputId}
          aria-describedby={described}
          aria-invalid={error != null ? true : ariaInvalid}
          className={
            className
              ? `idsField-input idsTextArea-input ${className}`
              : "idsField-input idsTextArea-input"
          }
        />
        {helperText != null && (
          <p className="idsField-helper" id={helperId}>
            {helperText}
          </p>
        )}
        {error != null && (
          <p className="idsField-helper idsField-error" id={errorId}>
            {error}
          </p>
        )}
      </div>
    );
  }
);
