import * as React from "react";
import { createPortal } from "react-dom";
import {
  Button,
  ButtonGroup,
  Segmented,
  Select,
  TextField,
  type ButtonVariant,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

// #87: one condition varies across the columns and every other setting, the label and the
// value stay the same. Static samples use the public state props (disabled, loading, error,
// readOnly) and the docs-only preview classes in site.css for hover, pressed and focus, so the
// package needs no state-forcing props. The theme columns render in their own documents
// because the package resolves light tokens only on the root.

type ComponentKey = "button" | "button-group" | "text-field";
type Axis = "size" | "variant" | "color" | "theme";
type SizeValue = "sm" | "md" | "lg";
type ColorValue = "primary" | "secondary" | "danger";
type Theme = "light" | "dark";
type StateKey =
  | "rest"
  | "hover"
  | "pressed"
  | "focus"
  | "error"
  | "readonly"
  | "disabled"
  | "loading";

interface Conditions {
  size: SizeValue;
  variant: string;
  color: ColorValue;
  theme: Theme;
}

interface Settings {
  component: ComponentKey;
  axis: Axis;
  label: string;
  size: SizeValue;
  variant: string;
  color: ColorValue;
}

interface ComponentSpec {
  name: string;
  defaultLabel: string;
  axes: readonly Axis[];
  variants: readonly string[];
  states: readonly StateKey[];
}

const specs: Record<ComponentKey, ComponentSpec> = {
  button: {
    name: "Button",
    defaultLabel: "저장",
    axes: ["size", "variant", "color", "theme"],
    variants: ["default", "soft", "outline", "ghost", "text"],
    states: ["rest", "hover", "pressed", "focus", "disabled", "loading"],
  },
  "button-group": {
    name: "ButtonGroup",
    defaultLabel: "저장",
    axes: ["size", "color", "theme"],
    variants: ["default"],
    states: ["rest", "hover", "pressed", "focus", "disabled"],
  },
  "text-field": {
    name: "TextField",
    defaultLabel: "이메일",
    axes: ["size", "variant", "theme"],
    variants: ["default", "fill"],
    states: ["rest", "hover", "focus", "error", "readonly", "disabled"],
  },
};

const componentKeys = Object.keys(specs) as ComponentKey[];

const componentDocs = [
  { href: "#/components/buttons?section=button-states-title", title: "Button 상태" },
  { href: "#/components/button-group", title: "ButtonGroup" },
  { href: "#/components/text-fields", title: "TextField · TextArea" },
] as const;

const axisNames: Record<Axis, string> = {
  size: "크기",
  variant: "종류",
  color: "색상",
  theme: "테마",
};

const axisOrder: readonly Axis[] = ["size", "variant", "color", "theme"];
const sizes: readonly SizeValue[] = ["sm", "md", "lg"];
const colors: readonly ColorValue[] = ["primary", "secondary", "danger"];
const themes: readonly Theme[] = ["light", "dark"];
const themeNames: Record<Theme, string> = { light: "라이트", dark: "다크" };

const stateNames: Record<StateKey, string> = {
  rest: "기본",
  hover: "호버",
  pressed: "눌림",
  focus: "포커스",
  error: "오류",
  readonly: "읽기 전용",
  disabled: "비활성",
  loading: "처리 중",
};

const previewClasses: Partial<Record<StateKey, string>> = {
  hover: "site-state-preview-hover",
  pressed: "site-state-preview-pressed",
  focus: "site-state-preview-focus",
};

const fieldValue = "minsu@example.com";
const fieldError = "이미 사용 중인 이메일입니다.";

const initialSettings: Settings = {
  component: "button",
  axis: "size",
  label: specs.button.defaultLabel,
  size: "md",
  variant: "default",
  color: "primary",
};

const readTheme = (): Theme =>
  typeof document !== "undefined" &&
  document.documentElement.dataset.theme === "dark"
    ? "dark"
    : "light";

function usePageTheme() {
  const [theme, setTheme] = React.useState<Theme>(readTheme);
  React.useEffect(() => {
    const update = () => setTheme(readTheme());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    update();
    return () => observer.disconnect();
  }, []);
  return theme;
}

function axisValues(axis: Axis, spec: ComponentSpec): readonly string[] {
  if (axis === "size") return sizes;
  if (axis === "variant") return spec.variants;
  if (axis === "color") return colors;
  return themes;
}

const valueName = (axis: Axis, value: string) =>
  axis === "theme" ? themeNames[value as Theme] : value;

const columnName = (axis: Axis, value: string) =>
  `${axisNames[axis]} ${valueName(axis, value)}`;

/** Conditions of one column: the fixed settings with the compared axis set to its value. */
function columnConditions(
  settings: Settings,
  value: string,
  pageTheme: Theme
): Conditions {
  const conditions: Conditions = {
    size: settings.size,
    variant: settings.variant,
    color: settings.color,
    theme: pageTheme,
  };
  return { ...conditions, [settings.axis]: value } as Conditions;
}

function ComparedComponent({
  component,
  conditions,
  label,
  state,
  onAction,
}: {
  component: ComponentKey;
  conditions: Conditions;
  label: string;
  /** Static state sample, or the interactive example when omitted. */
  state?: StateKey;
  onAction?: (message: string) => void;
}) {
  const preview = state ? previewClasses[state] : undefined;
  if (component === "text-field") {
    return (
      <TextField
        label={label}
        size={conditions.size}
        variant={conditions.variant === "fill" ? "fill" : "default"}
        defaultValue={fieldValue}
        classNames={preview ? { input: preview } : undefined}
        data-preview-variant={conditions.variant}
        error={state === "error" ? fieldError : undefined}
        readOnly={state === "readonly"}
        disabled={state === "disabled"}
      />
    );
  }
  if (component === "button-group") {
    return (
      <ButtonGroup className="site-preview-group" size={conditions.size} aria-label={`${label} 작업`}>
        <Button
          color={conditions.color}
          data-preview-color={conditions.color}
          className={preview}
          disabled={state === "disabled"}
          onClick={() => onAction?.(`${label} 버튼을 눌렀습니다.`)}
        >
          {label}
        </Button>
        <Button
          color="secondary"
          onClick={() => onAction?.("취소 버튼을 눌렀습니다.")}
        >
          취소
        </Button>
      </ButtonGroup>
    );
  }
  return (
    <Button
      size={conditions.size}
      variant={conditions.variant as ButtonVariant}
      color={conditions.color}
      data-preview-color={conditions.color}
      data-preview-variant={conditions.variant}
      className={preview}
      disabled={state === "disabled"}
      loading={state === "loading"}
      onClick={() => onAction?.(`${label} 버튼을 눌렀습니다.`)}
    >
      {label}
    </Button>
  );
}

function ColumnBody({
  component,
  conditions,
  label,
  name,
  feedback,
  onAction,
}: {
  component: ComponentKey;
  conditions: Conditions;
  label: string;
  name: string;
  feedback: string;
  onAction: (message: string) => void;
}) {
  return (
    <div className="site-compare-body">
      <p className="site-compare-part">정적 상태 샘플</p>
      <ul className="site-compare-states" aria-label={`${name} 정적 상태 샘플`}>
        {specs[component].states.map((state) => (
          <li
            key={state}
            className="site-compare-state"
            data-compare-state={state}
          >
            <span className="site-compare-state-name">{stateNames[state]}</span>
            {/* inert keeps pointer, focus and assistive technology out of the fixed sample. */}
            <div className="site-compare-sample" inert>
              <ComparedComponent
                component={component}
                conditions={conditions}
                label={label}
                state={state}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="site-compare-part">직접 조작</p>
      <div className="site-compare-live" data-compare-live="">
        <ComparedComponent
          component={component}
          conditions={conditions}
          label={label}
          onAction={onAction}
        />
      </div>
      {component !== "text-field" && (
        <p className="site-caption site-compare-feedback" role="status">
          {feedback}
        </p>
      )}
    </div>
  );
}

/**
 * Renders children in a document of the given theme. It reads the page's stylesheets and the
 * docs color settings (IdenfluPreferences.cssText) and never changes the page theme or root.
 */
function ThemeFrame({
  theme,
  title,
  children,
}: {
  theme: Theme;
  title: string;
  children: React.ReactNode;
}) {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const [body, setBody] = React.useState<HTMLElement | null>(null);
  const [height, setHeight] = React.useState<number>();
  const srcDoc = `<!doctype html><html lang="ko" data-theme="${theme}"><head><meta charset="utf-8"></head><body class="docs-app site-compare-frame-body"></body></html>`;

  const setup = () => {
    const doc = frame.current?.contentDocument;
    if (!doc?.body) return;
    for (const source of document.head.querySelectorAll<
      HTMLLinkElement | HTMLStyleElement
    >('link[rel="stylesheet"], style')) {
      // The frame gets the color settings of both themes from cssText below.
      if (source.id === "idenflu-preferences-rules") continue;
      if (source instanceof HTMLLinkElement) {
        const link = doc.createElement("link");
        link.rel = "stylesheet";
        link.href = source.href;
        doc.head.append(link);
      } else {
        const style = doc.createElement("style");
        style.textContent = source.textContent;
        doc.head.append(style);
      }
    }
    const preferences = doc.createElement("style");
    preferences.dataset.comparePreferences = "";
    doc.head.append(preferences);
    setBody(doc.body);
  };

  React.useEffect(() => {
    if (!body) return;
    const doc = body.ownerDocument;
    const preferences = doc.head.querySelector<HTMLStyleElement>(
      "style[data-compare-preferences]"
    );
    const apply = () => {
      if (preferences)
        preferences.textContent = window.IdenfluPreferences.cssText();
    };
    apply();
    document.addEventListener("preferenceschange", apply);
    const view = doc.defaultView;
    const fit = () => setHeight(Math.ceil(body.getBoundingClientRect().height));
    const observer = view ? new view.ResizeObserver(fit) : null;
    observer?.observe(body);
    fit();
    return () => {
      document.removeEventListener("preferenceschange", apply);
      observer?.disconnect();
    };
  }, [body]);

  return (
    <>
      <iframe
        ref={frame}
        className="site-compare-frame"
        title={title}
        srcDoc={srcDoc}
        onLoad={setup}
        style={height ? { height } : undefined}
        data-compare-theme={theme}
      />
      {body && createPortal(children, body)}
    </>
  );
}

function ConditionList({
  component,
  conditions,
  axis,
  pageTheme,
}: {
  component: ComponentKey;
  conditions: Conditions;
  axis: Axis;
  pageTheme: Theme;
}) {
  const spec = specs[component];
  const items = axisOrder.filter((item) => spec.axes.includes(item));
  return (
    <p className="site-caption site-compare-conditions">
      {items.map((item, index) => {
        const value = conditions[item];
        const text =
          item === "theme" && axis !== "theme"
            ? `${axisNames.theme} ${themeNames[pageTheme]}(페이지)`
            : `${axisNames[item]} ${valueName(item, value)}`;
        return (
          <React.Fragment key={item}>
            {index > 0 && " · "}
            {item === axis ? <strong>{text}</strong> : text}
          </React.Fragment>
        );
      })}
    </p>
  );
}

export function StateComparison() {
  const [settings, setSettings] = React.useState<Settings>(initialSettings);
  const [feedback, setFeedback] = React.useState<Record<string, string>>({});
  const pageTheme = usePageTheme();
  const spec = specs[settings.component];
  const label = settings.label.trim() || spec.defaultLabel;
  const values = axisValues(settings.axis, spec);
  const changed = (Object.keys(initialSettings) as (keyof Settings)[]).some(
    (key) => settings[key] !== initialSettings[key]
  );

  const update = (partial: Partial<Settings>) =>
    setSettings((current) => ({ ...current, ...partial }));

  const selectComponent = (value: string) => {
    const component = value as ComponentKey;
    setSettings((current) => {
      const next = specs[component];
      return {
        ...current,
        component,
        // A label still at the previous default follows the new component's default.
        label:
          current.label === specs[current.component].defaultLabel
            ? next.defaultLabel
            : current.label,
        axis: next.axes.includes(current.axis) ? current.axis : "size",
        variant: next.variants.includes(current.variant)
          ? current.variant
          : next.variants[0],
      };
    });
    setFeedback({});
  };

  const reset = () => {
    setSettings(initialSettings);
    setFeedback({});
  };

  const fixed = axisOrder.filter(
    (axis) => axis !== "theme" && axis !== settings.axis && spec.axes.includes(axis)
  );

  return (
    <Section
      id="states-compare"
      title="같은 조건에서 상태 비교"
      description="컴포넌트와 바꿀 조건 하나를 고르면 같은 레이블과 설정으로 지원하는 상태를 나란히 보여줍니다. 정적 샘플은 상태를 고정해 조작할 수 없고, 직접 조작 예시에서 실제 호버·눌림·포커스를 확인합니다."
    >
      <div className="site-compare-controls">
        <Select
          label="컴포넌트"
          value={settings.component}
          options={componentKeys.map((key) => ({
            value: key,
            label: specs[key].name,
          }))}
          onValueChange={selectComponent}
        />
        <TextField
          label="레이블"
          value={settings.label}
          placeholder={spec.defaultLabel}
          helperText="모든 열에 같은 레이블을 사용합니다."
          onChange={(event) => update({ label: event.currentTarget.value })}
        />
        <div className="site-compare-axis">
          <span className="site-compare-axis-label" aria-hidden="true">
            비교할 조건
          </span>
          <Segmented
            label="비교할 조건"
            value={settings.axis}
            options={spec.axes.map((axis) => ({
              value: axis,
              label: axisNames[axis],
            }))}
            onValueChange={(value) => update({ axis: value as Axis })}
          />
        </div>
        {fixed.map((axis) => (
          <Select
            key={axis}
            label={`고정할 ${axisNames[axis]}`}
            value={settings[axis as "size" | "variant" | "color"]}
            options={(axis === "variant"
              ? spec.variants
              : axis === "size"
              ? sizes
              : colors
            ).map((value) => ({ value, label: value }))}
            onValueChange={(value) =>
              update(
                axis === "size"
                  ? { size: value as SizeValue }
                  : axis === "color"
                  ? { color: value as ColorValue }
                  : { variant: value }
              )
            }
          />
        ))}
        <div className="site-compare-reset">
          <Button variant="outline" color="secondary" onClick={reset}>
            비교 초기화
          </Button>
        </div>
      </div>
      <p className="site-caption" aria-live="polite">
        {`${spec.name} · ${axisNames[settings.axis]} 비교: ${values
          .map((value) => valueName(settings.axis, value))
          .join(", ")}`}
        {changed ? " · 설정 변경됨" : ""}
      </p>
      <div className="site-compare-columns">
        {values.map((value) => {
          const name = columnName(settings.axis, value);
          const conditions = columnConditions(settings, value, pageTheme);
          const headingId = `states-compare-${settings.axis}-${value}`;
          const body = (
            <ColumnBody
              component={settings.component}
              conditions={conditions}
              label={label}
              name={name}
              feedback={feedback[value] ?? ""}
              onAction={(message) =>
                setFeedback((current) => ({
                  ...current,
                  [value]: `${name}: ${message}`,
                }))
              }
            />
          );
          return (
            <section
              key={`${settings.component}-${settings.axis}-${value}`}
              className="site-compare-column"
              aria-labelledby={headingId}
              data-compare-value={value}
            >
              <h3 id={headingId} className="site-compare-heading">
                {name}
              </h3>
              <ConditionList
                component={settings.component}
                conditions={conditions}
                axis={settings.axis}
                pageTheme={pageTheme}
              />
              {settings.axis === "theme" ? (
                <ThemeFrame theme={value as Theme} title={`${name} 예시`}>
                  {body}
                </ThemeFrame>
              ) : (
                body
              )}
            </section>
          );
        })}
      </div>
      <nav className="site-compare-docs" aria-label="비교한 컴포넌트 문서">
        <span className="site-caption">컴포넌트 문서</span>
        <ul>
          {componentDocs.map((doc) => (
            <li key={doc.href}>
              <a href={doc.href}>{doc.title}</a>
            </li>
          ))}
        </ul>
      </nav>
    </Section>
  );
}
