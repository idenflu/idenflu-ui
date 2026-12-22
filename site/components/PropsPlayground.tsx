import * as React from "react";
import { Button, CodeBlock, Segmented, Select, Switch } from "@idenflu/idf-ui-react";

export type PlaygroundValues = Readonly<Record<string, string | boolean>>;

export type PlaygroundOption = { value: string; label?: string };

export type PlaygroundControl<V extends PlaygroundValues> = {
  /** The value the control changes, usually the prop of the same name. */
  name: keyof V & string;
  /** Visible name; defaults to name, so a prop reads as it is written in the code. */
  label?: string;
  /**
   * Choices of a string value. Up to four are shown at once with Segmented, more in a
   * Select. Omit them for a boolean value, which uses a Switch.
   */
  options?: readonly PlaygroundOption[];
};

type AttributeValue = string | number | boolean | undefined;

/**
 * JSX attributes in the order given, for the copied code. A string becomes name="value",
 * true a bare name and a number name={n}; false and undefined are left out, the same way
 * spreading the object leaves them at the component's default.
 */
export function jsxAttributes(props: Readonly<Record<string, AttributeValue>>) {
  return Object.entries(props)
    .map(([name, value]) => {
      if (value === true) return ` ${name}`;
      if (typeof value === "number") return ` ${name}={${value}}`;
      if (typeof value !== "string") return "";
      return value.includes('"') ? ` ${name}={${JSON.stringify(value)}}` : ` ${name}="${value}"`;
    })
    .join("");
}

/**
 * Edits a component's props in place. The preview, the TSX shown below it and the copied
 * code follow the same values, and 기본값으로 되돌리기 restores the defaults together with
 * the preview's own state. The editor itself is documentation only: code() returns a
 * standalone module that does not include it.
 */
export function PropsPlayground<V extends PlaygroundValues>({
  label,
  controls,
  defaults,
  code,
  children,
}: {
  /** Component name, such as Button. Names the editor, its preview and its code. */
  label: string;
  controls: readonly PlaygroundControl<V>[];
  /** Initial values. Use the defaults of the component's public API. */
  defaults: V;
  /** Copy-ready TSX for the values, with its imports, state and events. */
  code: (values: V) => string;
  /** The live example for the values. It is mounted again when the values are reset. */
  children: (values: V) => React.ReactNode;
}) {
  const [values, setValues] = React.useState<V>(defaults);
  // Restoring the defaults also clears what the reader did in the preview, such as a toggle.
  const [generation, setGeneration] = React.useState(0);
  const update = (name: keyof V & string, value: string | boolean) =>
    setValues((current) => ({ ...current, [name]: value }));
  const reset = () => {
    setValues(defaults);
    setGeneration((value) => value + 1);
  };
  const changed = controls.filter((control) => values[control.name] !== defaults[control.name]).length;

  return (
    <div className="site-playground" role="group" aria-label={`${label} 조합 편집기`}>
      <div className="site-playground-workspace">
        <div className="site-playground-preview" role="region" aria-label={`${label} 미리보기`}>
          <React.Fragment key={generation}>{children(values)}</React.Fragment>
        </div>
        <div className="site-playground-controls" role="group" aria-label={`${label} 속성`}>
          {controls.map((control) => {
            const name = control.label ?? control.name;
            // A prop name is shown as code; a descriptive label, such as 동작, as text.
            const nameClass = control.label ? undefined : "site-playground-code-name";
            const value = values[control.name];
            if (!control.options) {
              return (
                <Switch
                  key={control.name}
                  className="site-playground-control"
                  classNames={{ label: nameClass }}
                  label={name}
                  checked={value === true}
                  onChange={(event) => update(control.name, event.currentTarget.checked)}
                />
              );
            }
            const options = control.options.map((option) => ({ value: option.value, label: option.label ?? option.value }));
            if (options.length > 4) {
              return (
                <Select
                  key={control.name}
                  className="site-playground-control"
                  classNames={{ label: nameClass }}
                  label={name}
                  value={String(value)}
                  options={options}
                  onValueChange={(next) => update(control.name, next)}
                />
              );
            }
            return (
              <div key={control.name} className="site-playground-control site-playground-choice">
                {/* Segmented names its group with label; the visible name repeats it. */}
                <span className={["site-playground-name", nameClass].filter(Boolean).join(" ")} aria-hidden="true">{name}</span>
                <Segmented
                  label={name}
                  size="sm"
                  value={String(value)}
                  options={options}
                  onValueChange={(next) => update(control.name, next)}
                />
              </div>
            );
          })}
          <div className="site-playground-reset">
            <Button variant="outline" color="secondary" size="sm" onClick={reset}>
              기본값으로 되돌리기
            </Button>
            <span className="site-caption" role="status">
              {changed ? `기본값과 다른 속성 ${changed}개` : "기본값입니다."}
            </span>
          </div>
        </div>
      </div>
      <CodeBlock code={code(values)} language="tsx" copy maxHeight={480} aria-label={`${label} 조합 코드`} />
    </div>
  );
}
