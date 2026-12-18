import { useControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { RequiredMark } from "../../shared/RequiredMark";
import { type Size, type Alignment } from "../../shared/types";
import { Icon } from "../icon/Icon";
import { useInputClear } from "./useInputClear";
import { useLocale } from "../locale/LocaleProvider";

/**
 * Classes added to TextField's inner elements after the package classes.
 * Keys that share an element with an existing prop are applied together.
 */
export interface TextFieldClassNames {
  /** Outer field with the label, input and messages. Same element as containerClassName. */
  root?: string;
  /** Visible label element. */
  label?: string;
  /** The native input. Same element as className. */
  input?: string;
  /** helperText message below the input. */
  helperText?: string;
  /** error message below the input. */
  error?: string;
}

export interface TextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
  label: React.ReactNode;
  /** Keep the label accessible while hiding it visually. */
  hideLabel?: boolean;
  helperText?: React.ReactNode;
  error?: React.ReactNode;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  /** Show the clear button for text and search inputs. Defaults to true for search. */
  clearable?: boolean;
  /** Custom trailing action. Replaces the clear button and appears alongside the password visibility button. */
  action?: React.ReactNode;
  prefixDecorative?: boolean;
  suffixDecorative?: boolean;
  labelPosition?: "top" | "left";
  alignment?: Alignment;
  size?: Size;
  /** Field style. fill uses a filled background with a transparent border until hover or focus. Defaults to "default". */
  variant?: "default" | "fill";
  /** Added to the outer field container. className stays on the input. */
  containerClassName?: string;
  /** Classes for inner elements. Supported keys: root, label, input, helperText, error. */
  classNames?: TextFieldClassNames;
}

const groupClasses = cva("idsControl", {
  variants: { grouped: { true: "idsField-group", false: null } },
});

const rootClasses = cva("idsField-root", {
  variants: {
    labelPosition: {
      top: null,
      left: "idsField-horizontal idsControl",
    },
    hideLabel: { true: "idsField-labelHidden", false: null },
    variant: { default: null, fill: "idsField-fill" },
    alignment: {
      start: "idsField-alignStart",
      center: "idsField-alignCenter",
      end: "idsField-alignEnd",
    },
  },
});

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    {
      id,
      label,
      hideLabel = false,
      helperText,
      error,
      prefix,
      suffix,
      clearable,
      action,
      prefixDecorative = false,
      suffixDecorative = false,
      labelPosition = "top",
      alignment,
      size: sizeProp,
      variant = "default",
      containerClassName,
      className,
      classNames,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) {
    const size = useControlSize(sizeProp);
    const generated = React.useId();
    const inputId = id || `field-${generated}`;
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current!);

    const text = useLocale().messages.field;
    const { type, required, disabled } = props;
    const inputType = type?.toLowerCase() || "text";
    const effectiveLabelPosition = hideLabel ? "top" : labelPosition;
    const isSearch = inputType === "search";
    const isPassword = inputType === "password";
    const automaticClear =
      (inputType === "text" || isSearch) &&
      (clearable ?? isSearch) &&
      action == null;
    const fallbackClearLabel = isSearch ? text.clearSearch : text.clearInput;
    const inputClear = useInputClear(inputRef, automaticClear, props);
    const [passwordVisible, setPasswordVisible] = React.useState(false);
    if (passwordVisible && (!isPassword || disabled)) setPasswordVisible(false);

    const grouped =
      prefix != null ||
      suffix != null ||
      action != null ||
      automaticClear ||
      isPassword;
    const helperId = `${inputId}-help`;
    const errorId = `${inputId}-error`;
    const prefixId =
      prefix != null && !prefixDecorative ? `${inputId}-prefix` : undefined;
    const suffixId =
      suffix != null && !suffixDecorative ? `${inputId}-suffix` : undefined;
    const described =
      [
        describedBy,
        prefixId,
        suffixId,
        helperText && helperId,
        error && errorId,
      ]
        .filter(Boolean)
        .join(" ") || undefined;
    return (
      <div
        className={rootClasses({
          labelPosition: effectiveLabelPosition,
          hideLabel,
          alignment,
          variant,
          className: [containerClassName, classNames?.root],
        })}
        data-size={effectiveLabelPosition === "left" ? size : undefined}
      >
        <label
          className={`idsField-label${
            classNames?.label ? ` ${classNames.label}` : ""
          }`}
          htmlFor={inputId}
        >
          {label}
          {required && !hideLabel && <RequiredMark />}
        </label>
        <div className="idsField-body">
          <div
            className={groupClasses({ grouped })}
            data-size={size}
          >
            {prefix && (
              <span
                id={prefixId}
                aria-hidden={prefixDecorative || undefined}
                className="idsField-prefix"
              >
                {prefix}
              </span>
            )}
            <input
              {...props}
              type={passwordVisible ? "text" : type}
              ref={inputRef}
              onChange={inputClear.onChange}
              id={inputId}
              aria-invalid={error != null ? true : ariaInvalid}
              aria-describedby={described}
              className={`idsField-input${className ? ` ${className}` : ""}${
                classNames?.input ? ` ${classNames.input}` : ""
              }`}
            />
            {suffix && (
              <span
                id={suffixId}
                aria-hidden={suffixDecorative || undefined}
                className="idsField-suffix"
              >
                {suffix}
              </span>
            )}
            {automaticClear ? (
              <button
                type="button"
                className="idsField-action"
                aria-label={
                  typeof label === "string"
                    ? text.clearLabel(label)
                    : fallbackClearLabel
                }
                hidden={!inputClear.canClear}
                onMouseDown={(event) => event.preventDefault()}
                onClick={inputClear.clear}
              >
                <Icon name="x" />
              </button>
            ) : (
              action
            )}
            {isPassword && (
              <button
                type="button"
                className="idsField-action"
                disabled={disabled}
                aria-controls={inputId}
                aria-label={(passwordVisible
                  ? text.hidePassword
                  : text.showPassword)(
                  typeof label === "string" ? label : text.password
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                <Icon
                  name={passwordVisible ? "visibility-off" : "visibility"}
                />
              </button>
            )}
          </div>
          {helperText && (
            <p
              id={helperId}
              className={`idsField-helper${
                classNames?.helperText ? ` ${classNames.helperText}` : ""
              }`}
            >
              {helperText}
            </p>
          )}
          {error && (
            <p
              id={errorId}
              className={`idsField-helper idsField-error${
                classNames?.error ? ` ${classNames.error}` : ""
              }`}
            >
              {error}
            </p>
          )}
        </div>
      </div>
    );
  }
);
