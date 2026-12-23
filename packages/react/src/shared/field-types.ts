import type * as React from "react";
import type { Size } from "./types";

/**
 * Classes added to a field's inner elements after the package classes.
 * className always targets the outer field that holds the label, control and
 * messages, so there is no root key.
 */
export interface FieldClassNames {
  /** Visible label element. */
  label?: string;
  /** The native input or textarea. Range pickers apply it to both inputs. */
  input?: string;
  /** helperText message below the control. */
  helperText?: string;
  /** error message below the control. */
  error?: string;
}

export type BaseField = {
  label: React.ReactNode;
  /** Keep the label accessible while hiding it visually. */
  hideLabel?: boolean;
  id?: string;
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Content of the mark beside a required label. Overrides LocaleProvider requiredMark; false or null hides it. Visual only: required still decides validation. Defaults to the LocaleProvider mark, then the field.required text. */
  requiredMark?: React.ReactNode;
  size?: Size;
  helperText?: React.ReactNode;
  /** Message below the field. Any React node; native validation reads its text. */
  error?: React.ReactNode;
  /** Added to the outer field that holds the label, control and messages. */
  className?: string;
  /** Classes for inner elements. Supported keys: label, input, helperText, error. */
  classNames?: FieldClassNames;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
};
