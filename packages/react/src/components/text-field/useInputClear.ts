import { useEffect, useState } from "react";
import type { ChangeEvent, InputHTMLAttributes, RefObject } from "react";

type ClearableInputProps = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "form" | "disabled" | "readOnly" | "onChange"
>;

export const useInputClear = (
  inputRef: RefObject<HTMLInputElement | null>,
  enabled: boolean,
  {
    value,
    defaultValue,
    form,
    disabled,
    readOnly,
    onChange,
  }: ClearableInputProps
) => {
  const [hasUncontrolledValue, setHasUncontrolledValue] = useState(
    () => String(defaultValue ?? "").length > 0
  );
  const hasValue =
    value === undefined ? hasUncontrolledValue : String(value ?? "").length > 0;

  useEffect(() => {
    if (!enabled) return;
    const syncValue = () => {
      setHasUncontrolledValue(Boolean(inputRef.current?.value));
    };
    syncValue();

    const owningForm = inputRef.current?.form;
    if (!owningForm) return;
    let active = true;
    const onReset = (event: Event) => {
      queueMicrotask(() => {
        if (active && !event.defaultPrevented) syncValue();
      });
    };
    owningForm.addEventListener("reset", onReset);
    return () => {
      active = false;
      owningForm.removeEventListener("reset", onReset);
    };
  }, [inputRef, enabled, defaultValue, form]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setHasUncontrolledValue(Boolean(event.currentTarget.value));
    onChange?.(event);
  };

  const clear = () => {
    const input = inputRef.current;
    if (!input || !enabled || disabled || readOnly) return;

    const view = input.ownerDocument.defaultView!;
    // Use the native setter so React observes the dispatched input event.
    Object.getOwnPropertyDescriptor(
      view.HTMLInputElement.prototype,
      "value"
    )!.set!.call(input, "");
    input.dispatchEvent(new view.Event("input", { bubbles: true }));
    setHasUncontrolledValue(Boolean(input.value));
    input.focus();
  };

  return {
    canClear: enabled && hasValue && !disabled && !readOnly,
    onChange: enabled ? handleChange : onChange,
    clear,
  };
};
