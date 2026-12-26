import * as React from "react";
import { TextField } from "@idenflu/idf-ui-react";
import { parseColor } from "./settings";

/** The picker and the text field edit one color. Text that is not a color yet changes nothing. */
export function ColorField({ label, caption = label, value, onChange, action }: {
  label: string;
  /** Shorter visible name, where a heading above says the rest. The label must contain it. */
  caption?: string;
  value: string;
  onChange: (color: string) => void;
  action?: React.ReactNode;
}) {
  const [draft, setDraft] = React.useState(value);
  const [focused, setFocused] = React.useState(false);
  // The picker or a suggested color replaces the text; typing #abc keeps the short form.
  React.useEffect(() => setDraft((text) => (parseColor(text) === value ? text : value)), [value]);
  // An unfinished color is not a mistake until the field is left.
  const typing = focused && /^#?[\da-f]{0,6}$/i.test(draft.trim());
  const error = parseColor(draft) || typing ? undefined : `#RGB나 #RRGGBB로 입력해주세요. 지금은 ${value} 색을 사용합니다.`;
  return (
    <div className="theme-editor-color">
      <span aria-hidden="true">{caption}</span>
      <input
        type="color"
        aria-label={`${label} 고르기`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <TextField
        label={label}
        hideLabel
        value={draft}
        error={error}
        spellCheck={false}
        autoComplete="off"
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          if (parseColor(draft)) setDraft(value);
        }}
        onChange={(event) => {
          setDraft(event.target.value);
          const color = parseColor(event.target.value);
          if (color) onChange(color);
        }}
      />
      {action}
    </div>
  );
}

/** Moves focus to the hex field of the color a pressed button belongs to, for a button that goes away. */
export const focusColorField = (button: Element) =>
  button.closest(".theme-editor-color")?.querySelector<HTMLInputElement>('input:not([type="color"])')?.focus();
