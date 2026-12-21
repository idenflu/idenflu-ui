import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

interface NativeSelectProps {
  name?: string;
  required?: boolean;
  disabled?: boolean;
  multiple?: boolean;
  value: string | readonly string[];
  controlRef: React.RefObject<HTMLElement | null>;
  onInvalid: () => void;
  children: React.ReactNode;
}

/** Mirrors the selection for FormData, browser constraint validation and form.reset(). */
export function NativeSelect({
  name, required, disabled, multiple, value, controlRef, onInvalid, children,
}: NativeSelectProps) {
  const native = React.useRef<HTMLSelectElement>(null);
  useClientLayoutEffect(() => {
    // The browser resets options after the reset listener has committed React's value.
    // Reapply defaults when options change, including after a remote search.
    const values = new Set(typeof value === "string" ? [value] : value);
    for (const option of native.current?.options ?? []) {
      const selected = values.has(option.value);
      if (option.defaultSelected !== selected) option.defaultSelected = selected;
    }
  });

  return (
    <select
      ref={native}
      className="idsSelect-native"
      aria-hidden="true"
      tabIndex={-1}
      name={name}
      multiple={multiple}
      required={required}
      disabled={disabled}
      value={value}
      onChange={() => {}}
      onInvalid={(event) => {
        event.preventDefault();
        onInvalid();
        const input = event.currentTarget;
        const first = input.form && Array.from(input.form.elements).find((field) => {
          const candidate = field as HTMLInputElement;
          return candidate.willValidate && !candidate.validity.valid;
        });
        if (!first || first === input) controlRef.current?.focus();
      }}
    >
      {children}
    </select>
  );
}
