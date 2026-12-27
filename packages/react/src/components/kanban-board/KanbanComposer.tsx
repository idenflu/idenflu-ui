import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { Button } from "../button/Button";
import { TextField } from "../text-field/TextField";

/**
 * Field for the title of a card or a column. It is not a form, because the board can be inside
 * one. Leaving it without a change closes it, and typed text stays.
 */
export function KanbanComposer({
  label,
  submitLabel,
  cancelLabel,
  initial = "",
  check,
  onSubmit,
  onClose,
}: {
  label: string;
  submitLabel: string;
  cancelLabel: string;
  initial?: string;
  /** Why a title cannot be used. */
  check?: (title: string) => string | undefined;
  /** Returning true keeps the field open for the next title. */
  onSubmit: (title: string) => boolean;
  /** `back` is false when the focus already went elsewhere. */
  onClose: (back: boolean) => void;
}) {
  const [value, setValue] = React.useState(initial);
  const [error, setError] = React.useState<string>();
  const input = React.useRef<HTMLInputElement>(null);
  // Before the board looks for a lost focus, which it would give to the column.
  useClientLayoutEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);
  const submit = () => {
    const title = value.trim();
    const refusal = title ? check?.(title) : undefined;
    setError(refusal);
    if (!title || refusal) {
      input.current?.focus();
      return;
    }
    if (!onSubmit(title)) return;
    setValue("");
    input.current?.focus();
  };
  return (
    <div
      className="idsKanbanBoard-composer"
      onKeyDown={(event) => {
        // Enter also ends the composition of Korean text.
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === "Escape") {
          // A dialog around the board stays open.
          event.preventDefault();
          event.stopPropagation();
          onClose(true);
        } else if (event.key === "Enter" && event.target === input.current) {
          event.preventDefault();
          submit();
        }
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        // Leaving the window keeps the active element.
        if (event.target.ownerDocument.activeElement === event.target) return;
        if (!value.trim() || value === initial) onClose(false);
      }}
    >
      <TextField
        ref={input}
        label={label}
        hideLabel
        placeholder={label}
        size="sm"
        clearable={false}
        autoComplete="off"
        value={value}
        error={error}
        onChange={(event) => {
          setValue(event.target.value);
          setError(undefined);
        }}
      />
      <div className="idsKanbanBoard-composerActions">
        <Button size="sm" onClick={submit}>
          {submitLabel}
        </Button>
        <Button size="sm" variant="ghost" color="secondary" onClick={() => onClose(true)}>
          {cancelLabel}
        </Button>
      </div>
    </div>
  );
}
