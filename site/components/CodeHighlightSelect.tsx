import { Select, type CodeBlockHighlight } from "@idenflu/idf-ui-react";

const options = [
  { value: "default", label: "Default" },
  { value: "subtle", label: "Subtle" },
  { value: "vivid", label: "Vivid" },
  { value: "off", label: "끄기" },
];

export function CodeHighlightSelect({ label, value, onChange }: {
  label: string;
  value: CodeBlockHighlight;
  onChange: (value: CodeBlockHighlight) => void;
}) {
  return (
    <Select
      label={label}
      value={value || "off"}
      options={options}
      popupStrategy="fixed"
      onValueChange={next => {
        if (next === "off") onChange(false);
        if (next === "default" || next === "subtle" || next === "vivid") onChange(next);
      }}
    />
  );
}
