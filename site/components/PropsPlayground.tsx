import * as React from "react";
import { Button, CodeBlock, Segmented, Select, Switch } from "@idenflu/idf-ui-react";
import { documentHref, parseDocumentHash } from "../document-routes";
import { PreviewWidth } from "./PreviewWidth";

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
  /**
   * Shows the control only while another control has one of these values, such as the
   * options of one shape. Changing that control returns this one to its default.
   */
  belongsTo?: { name: keyof V & string; values: readonly string[] };
};

type AttributeValue = string | number | boolean | undefined;

/**
 * JSX attributes in the order given, for the copied code. A string becomes name="value",
 * true a bare name and a number name={n}. Only undefined leaves the prop at its default.
 */
export function jsxAttributes(props: Readonly<Record<string, AttributeValue>>) {
  return Object.entries(props)
    .map(([name, value]) => {
      if (value === true) return ` ${name}`;
      if (value === false || typeof value === "number") return ` ${name}={${value}}`;
      if (typeof value !== "string") return "";
      return value.includes('"') ? ` ${name}={${JSON.stringify(value)}}` : ` ${name}="${value}"`;
    })
    .join("");
}

function isShown<V extends PlaygroundValues>({ belongsTo }: PlaygroundControl<V>, values: V) {
  return !belongsTo || belongsTo.values.includes(String(values[belongsTo.name]));
}

/** The values after one control changes. Options that belonged to its old value are dropped. */
export function changePlaygroundValue<V extends PlaygroundValues>(
  values: V, name: keyof V & string, value: string | boolean, controls: readonly PlaygroundControl<V>[], defaults: V,
): V {
  if (values[name] === value) return values;
  const next: Record<string, string | boolean> = { ...values, [name]: value };
  for (const control of controls) if (control.belongsTo?.name === name) next[control.name] = defaults[control.name];
  return next as V;
}

/**
 * The settings of a shared link: the value of every shown control, defaults included, so a link opens the
 * same combination even over an edited page. Nothing else on the page is written.
 */
export function writePlaygroundSettings<V extends PlaygroundValues>(values: V, controls: readonly PlaygroundControl<V>[]) {
  const settings = new URLSearchParams();
  for (const control of controls) if (isShown(control, values)) settings.set(control.name, String(values[control.name]));
  return settings.toString();
}

/**
 * Values of a shared link. Unknown names are ignored; a missing or unsupported value, or one
 * whose control is not shown for this combination, is the default.
 */
export function readPlaygroundSettings<V extends PlaygroundValues>(text: string, controls: readonly PlaygroundControl<V>[], defaults: V): V {
  const settings = new URLSearchParams(text);
  const values: Record<string, string | boolean> = { ...defaults };
  for (const { name, options } of controls) {
    const value = settings.get(name);
    if (value == null) continue;
    if (options) {
      if (options.some((option) => option.value === value)) values[name] = value;
    } else if (value === "true" || value === "false") values[name] = value === "true";
  }
  for (const control of controls) if (!isShown(control, values as V)) values[control.name] = defaults[control.name];
  return values as V;
}

/** The part of an address meant for one editor, or null when it opens another section. */
function addressFor(section: string, url: string) {
  const address = parseDocumentHash(new URL(url).hash);
  // Section links use the id of the section or of its heading.
  return address.section?.replace(/-title$/, "") === section ? { settings: address.playgroundProps } : null;
}

/**
 * Edits a component's props in place. The preview, the TSX shown below it and the copied
 * code follow the same values, and 기본값으로 되돌리기 restores the defaults together with
 * the preview's own state. 링크 복사 shares the values as an address of the Section around the
 * editor, so give each editor its own Section whose id ends in -playground. The editor itself is documentation only: code() returns a
 * standalone module that does not include it.
 */
export function PropsPlayground<V extends PlaygroundValues>({
  label,
  minPreviewWidth,
  controls,
  defaults,
  code,
  children,
}: {
  /** Component name, such as Button. Names the editor, its preview and its code. */
  label: string;
  /** Smallest usable width in pixels for an example with fixed-width controls. */
  minPreviewWidth?: number;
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
  const root = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const [linkMessage, setLinkMessage] = React.useState("");
  const linkRequest = React.useRef(0);
  const latest = React.useRef({ controls, defaults });
  latest.current = { controls, defaults };

  // A shared link sets the values before the first paint and when the address changes in place.
  React.useLayoutEffect(() => {
    const section = root.current?.closest("section[id]")?.id;
    if (!section) return;
    const open = (settings?: string) => {
      const { controls, defaults } = latest.current;
      setValues(settings ? readPlaygroundSettings(settings, controls, defaults) : defaults);
      setGeneration((value) => value + 1);
    };
    const settings = addressFor(section, location.href)?.settings;
    if (settings) open(settings);
    const change = (event: HashChangeEvent) => {
      const next = addressFor(section, event.newURL);
      if (!next) return;
      // Going back from a shared link to the plain section address returns to the defaults.
      // A plain link from elsewhere, such as the contents, keeps what the reader chose.
      if (next.settings || addressFor(section, event.oldURL)?.settings) open(next.settings);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);

  // The message describes the link of the values on screen, also when copying ends late.
  React.useEffect(() => {
    linkRequest.current++;
    setLinkMessage("");
  }, [values, generation]);
  const copyLink = async () => {
    const request = ++linkRequest.current;
    setLinkMessage("");
    let message = "링크를 복사하지 못했습니다.";
    try {
      const section = root.current?.closest("section[id]")?.id;
      if (section) {
        const { path } = parseDocumentHash(location.hash);
        const link = new URL(location.href);
        link.search = "";
        link.hash = documentHref(path, `${section}-title`, writePlaygroundSettings(values, controls));
        await navigator.clipboard.writeText(link.href);
        message = "링크를 복사했습니다.";
      }
    } catch {
      // The failure message stays.
    }
    if (request === linkRequest.current) setLinkMessage(message);
  };

  const update = (name: keyof V & string, value: string | boolean) =>
    setValues((current) => changePlaygroundValue(current, name, value, controls, defaults));
  const reset = () => {
    setValues(defaults);
    setGeneration((value) => value + 1);
  };
  const isChanged = (name: keyof V & string) => values[name] !== defaults[name];
  const shown = controls.filter((control) => isShown(control, values));
  const changed = shown.filter((control) => isChanged(control.name)).length;

  return (
    <div ref={root} className="site-playground" data-document-example="" role="group" aria-label={`${label} 조합 편집기`}>
      <div className="site-playground-workspace">
        {/* The width belongs to the frame: resizing keeps the values, and resetting them keeps the width. */}
        <PreviewWidth
          minWidth={minPreviewWidth}
          label={`${label} 미리보기 너비`}
          region={`${label} 미리보기`}
          className="site-playground-canvas"
          areaClassName="site-playground-preview"
        >
          <React.Fragment key={generation}>{children(values)}</React.Fragment>
        </PreviewWidth>
        <div className="site-playground-controls" role="group" aria-label={`${label} 속성`}>
          {shown.map((control) => {
            const name = control.label ?? control.name;
            // A prop name is shown as code; a descriptive label, such as 동작, as text.
            const nameClass = control.label ? undefined : "site-playground-code-name";
            const value = values[control.name];
            const initial = defaults[control.name];
            const options = control.options?.map((option) => ({ value: option.value, label: option.label ?? option.value }));
            const describedBy = isChanged(control.name) ? `${id}-${control.name}-changed` : undefined;
            const initialName = options
              ? options.find((option) => option.value === initial)?.label ?? String(initial)
              : initial ? "켜짐" : "꺼짐";
            const mark = describedBy && (
              <span id={describedBy} className="site-playground-changed">변경됨 · 기본값 {initialName}</span>
            );
            if (!options) {
              return (
                <div key={control.name} className="site-playground-control site-playground-heading">
                  <Switch
                    classNames={{ label: nameClass }}
                    label={name}
                    checked={value === true}
                    aria-describedby={describedBy}
                    onChange={(event) => update(control.name, event.currentTarget.checked)}
                  />
                  {mark}
                </div>
              );
            }
            return (
              <div key={control.name} className="site-playground-control site-playground-choice">
                <div className="site-playground-heading">
                  {/* The control below has the same accessible name. */}
                  <span className={["site-playground-name", nameClass].filter(Boolean).join(" ")} aria-hidden="true">{name}</span>
                  {mark}
                </div>
                {options.length > 4 ? (
                  <Select
                    className="site-playground-select"
                    label={name}
                    hideLabel
                    value={String(value)}
                    options={options}
                    aria-describedby={describedBy}
                    onValueChange={(next) => update(control.name, next)}
                  />
                ) : (
                  <Segmented
                    // Segmented has no aria-describedby prop, so its group gets the attribute here.
                    ref={(group) => {
                      if (describedBy) group?.setAttribute("aria-describedby", describedBy);
                      else group?.removeAttribute("aria-describedby");
                    }}
                    label={name}
                    size="sm"
                    value={String(value)}
                    options={options}
                    onValueChange={(next) => update(control.name, next)}
                  />
                )}
              </div>
            );
          })}
          <div className="site-playground-reset">
            <Button variant="outline" color="secondary" size="sm" onClick={reset}>
              기본값으로 되돌리기
            </Button>
            <Button variant="outline" color="secondary" size="sm" onClick={copyLink}>
              링크 복사
            </Button>
            <span className="site-caption" role="status">
              {changed ? `기본값과 다른 속성 ${changed}개` : "기본값입니다."}
            </span>
            <span className="site-caption" role="status">{linkMessage}</span>
          </div>
        </div>
      </div>
      <CodeBlock code={code(values)} language="tsx" copy maxHeight={480} aria-label={`${label} 조합 코드`} />
    </div>
  );
}
