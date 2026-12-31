import tokens from "./tokens.json";
import { contrast, darkPrimaryButton, deriveColors } from "./theme-colors";

type Theme = "light" | "dark";
type Global = "--ids-space-unit" | "--ids-font-size-base" | "--ids-line-height-base";
type Dimension = "--ids-control-base-height" | "--ids-control-radius";
// Keep the declaration independent of JSON module support in consuming projects.
type Step = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
type Shade = "light" | "lighter" | "lightest";
type Role =
  | `color-${"blue" | "red" | "green" | "amber" | "orange" | "violet" | "slate" | "brand"}-${Step}`
  | "color-brand-350"
  | `color-neutral-${Step | 50 | 150 | 250 | 350 | 450 | 550 | 650 | 750 | 850 | 950}`
  | "color-white" | "color-ink" | "canvas" | "surface" | "surface-raised" | "surface-hover" | "surface-pressed"
  | "surface-selected" | "surface-selected-hover" | "surface-disabled" | "surface-readonly" | "surface-inverse" | "overlay-backdrop"
  | "text" | "text-secondary" | "text-muted" | "text-on-color" | "text-disabled" | "text-readonly" | "text-accent" | "text-danger"
  | "border" | "border-strong" | "border-hover" | "border-subtle" | "border-accent" | "border-danger" | "border-disabled" | "border-dark"
  | "focus" | "focus-on-danger" | "primary" | "secondary" | "secondary-darkest" | "info" | "success" | "warning" | "danger"
  | `${"primary" | "secondary" | "danger"}-${"hover" | "pressed"}` | `primary-${Shade}`
  | `${"info" | "success" | "warning" | "danger"}-${Shade | "dark"}`
  | `${"success" | "warning" | "danger"}-graphic`
  | "control-bg-hover" | "control-bg-pressed" | "control-border" | "control-border-hover";
const optionalColors = [
  "--ids-primary-control", "--ids-primary-control-hover", "--ids-primary-control-pressed", "--ids-text-on-primary",
  "--ids-danger-control", "--ids-danger-control-hover", "--ids-danger-control-pressed", "--ids-text-on-danger",
  "--ids-primary-fill-text", "--ids-danger-fill-text", "--ids-info-fill-text", "--ids-success-fill-text", "--ids-warning-fill-text",
  "--ids-primary-tint", "--ids-primary-tint-text", "--ids-danger-tint", "--ids-danger-tint-text", "--ids-info-tint", "--ids-info-tint-text",
  "--ids-toast-on-danger", "--ids-toast-on-info", "--ids-toast-on-success", "--ids-toast-on-warning",
  "--ids-border-field", "--ids-border-field-hover", "--ids-field-error-text", "--ids-selection-checked-mark",
  "--ids-date-picker-selected-bg-hover", "--ids-date-picker-selected-text",
  "--ids-chart-series-1", "--ids-chart-series-2", "--ids-chart-series-3", "--ids-chart-series-4",
] as const;
type Color = `--ids-${Role}` | typeof optionalColors[number];
type Settings = Partial<Record<Color | Dimension, string>>;

export interface BrandTheme {
  /** data-brand 값입니다. 영문자로 시작하며 영문자, 숫자, 하이픈만 허용합니다. */
  name: string;
  /** 모든 브랜드가 공유하는 :root의 글자와 간격 기준입니다. */
  global?: Partial<Record<Global, string>>;
  /** 두 테마에 공통으로 적용합니다. */
  common?: Settings;
  /** 라이트 영역에 적용합니다. */
  light?: Settings;
  /** 다크 영역에 적용합니다. */
  dark?: Settings;
}

const globalDimensions = new Set(["--ids-space-unit", "--ids-font-size-base", "--ids-line-height-base"]);
const dimensions = new Set(["--ids-control-base-height", "--ids-control-radius"]);
const extraColors = new Set<string>(optionalColors);
type Values = Record<string, string>;
type Token = Record<Theme, { value: string | number; css: string; references: string[] }>;
// Fail the package typecheck if a role is missing or removed from the token catalog.
type Catalog = keyof typeof tokens.color;
type PublicRoles = `--ids-${Role}`;
const palette: Catalog extends PublicRoles ? Record<string, Token> : never =
  tokens.color satisfies Record<PublicRoles, Token>;
const reference = /^var\((--ids-[a-z0-9-]+)\)$/;
const color = /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i;
const dimension = /^(?:0|(?:\d+|\d*\.\d+)(?:px|rem))$/;
const object = (input: unknown) => typeof input === "object" && input !== null &&
  (Object.getPrototypeOf(input) === Object.prototype || Object.getPrototypeOf(input) === null);

function validate(input: BrandTheme) {
  if (!object(input) || typeof input.name !== "string" || !/^[a-z][a-z0-9-]*$/i.test(input.name))
    throw new TypeError("data-brand 이름은 영문자로 시작하고 영문자, 숫자, 하이픈만 사용할 수 있습니다.");
  for (const [section, settings] of Object.entries(input)) {
    if (section === "name") continue;
    const path = input.name + "." + section;
    if (!["global", "common", "light", "dark"].includes(section) || !object(settings))
      throw new TypeError(path + " 설정 영역 또는 형식이 올바르지 않습니다.");
    for (const [key, value] of Object.entries(settings)) {
      const fail = (reason: string) => { throw new TypeError(path + "." + key + " " + reason); };
      if (!Object.prototype.hasOwnProperty.call(palette, key) && !extraColors.has(key) && !dimensions.has(key) && !globalDimensions.has(key))
        fail("지원하지 않는 공개 변수입니다.");
      if (globalDimensions.has(key) !== (section === "global")) fail("지정할 수 없는 범위입니다.");
      if (dimensions.has(key) || globalDimensions.has(key)) {
        if (typeof value !== "string" || !dimension.test(value) || !Number.isFinite(parseFloat(value))
          || (parseFloat(value) === 0 && key !== "--ids-control-radius")) fail("양수 px 또는 rem이 필요합니다. 모서리는 0도 허용합니다.");
      } else if (typeof value !== "string" || !(color.test(value) || reference.test(value))) {
        fail("색은 #RGB, #RRGGBB 또는 var(--ids-…)로 지정합니다.");
      }
    }
  }
}

function buildMode(input: BrandTheme, theme: Theme, warnings: string[]): Values {
  const entries: Values = { ...input.common, ...input[theme] };
  const path = input.name + "." + theme + ".";
  const resolved: Values = {};
  const aliases: Values = {
    "--ids-primary-control": "--ids-primary",
    "--ids-primary-control-hover": "--ids-primary-hover",
    "--ids-primary-control-pressed": "--ids-primary-pressed",
    "--ids-text-on-primary": "--ids-text-on-color",
    "--ids-border-field": theme === "light" ? "--ids-color-neutral-450" : "--ids-color-neutral-550",
    "--ids-border-field-hover": theme === "light" ? "--ids-color-neutral-600" : "--ids-color-neutral-400",
  };
  function resolve(key: string, stack: string[]): string {
    if (stack.includes(key)) throw new TypeError(path + [...stack, key].join(" → ") + " 순환 참조입니다.");
    if (resolved[key]) return resolved[key];
    const value = entries[key];
    const target = value && reference.exec(value)?.[1];
    if (target) {
      if (dimensions.has(target) || globalDimensions.has(target))
        throw new TypeError(path + key + " 색상만 참조할 수 있습니다.");
      return resolved[key] = resolve(target, [...stack, key]);
    }
    if (value) return resolved[key] = value;
    const token = palette[key]?.[theme];
    if (!token || typeof token.value !== "string" || !color.test(token.value))
      throw new TypeError(path + [...stack, key].join(" → ") + " 참조할 수 있는 색이 없습니다.");
    // A role can point back to a project setting through a package alias.
    const alias = reference.exec(token.css)?.[1];
    if (alias) return resolved[key] = resolve(alias, [...stack, key]);
    for (const name of token.references) if (entries[name]) resolve(name, [...stack, key]);
    return resolved[key] = token.value;
  }
  const chosen = Object.fromEntries(Object.keys(entries).map(key => [key, resolve(key, [])]));
  const defaults = Object.fromEntries(Object.entries(palette).map(([key, token]) => [key, String(token[theme].value)]));
  const colors = deriveColors(theme, chosen, defaults);
  // Keep the original value or explicit reference even when a derived state would differ.
  const result = { ...colors, ...entries };
  // A derived hover or tint may point back to its input even if the package default did not.
  const checked = new Set<string>();
  function checkReferences(key: string, stack: string[]) {
    if (stack.includes(key)) throw new TypeError(path + [...stack, key].join(" → ") + " 순환 참조입니다.");
    if (checked.has(key)) return;
    const css = result[key] ?? palette[key]?.[theme].css ?? "";
    for (const [, target] of css.matchAll(/var\((--ids-[a-z0-9-]+)/g)) checkReferences(target, [...stack, key]);
    checked.add(key);
  }
  for (const key of Object.keys(result)) checkReferences(key, []);
  const computed: Values = { ...defaults, ...(theme === "dark" && darkPrimaryButton), ...colors, ...chosen };
  for (const [key, source] of Object.entries(aliases)) computed[key] ??= computed[source];
  const check = (foreground: string, background: string, limit: number) => {
    const fg = computed[foreground], bg = computed[background];
    if (!color.test(fg) || !color.test(bg)) return;
    const ratio = contrast(fg, bg);
    if (ratio < limit) warnings.push(path + foreground + " / " + background + " 대비 " + ratio.toFixed(2) + " (권장 " + limit + " 이상)");
  };
  for (const bg of ["--ids-canvas", "--ids-surface-selected", "--ids-surface-selected-hover"]) {
    check("--ids-text", bg, 4.5);
    check("--ids-text-accent", bg, 4.5);
  }
  for (const state of ["", "-hover", "-pressed"]) {
    check("--ids-text-on-primary", "--ids-primary-control" + state, 4.5);
    check("--ids-text-on-danger", "--ids-danger-control" + state, 4.5);
  }
  for (const role of ["primary", "danger", "info", "success", "warning"]) {
    check("--ids-" + role + "-fill-text", "--ids-" + role, 4.5);
    check("--ids-" + role + "-tint-text", "--ids-" + role + "-tint", 4.5);
    check("--ids-toast-on-" + role, "--ids-" + role, 4.5);
  }
  for (const fg of ["--ids-focus", "--ids-border-field", "--ids-border-field-hover"]) check(fg, "--ids-canvas", 3);
  return result;
}

const block = (selector: string, values: Values) =>
  selector + " {\n" + Object.entries(values).map(([key, value]) => "  " + key + ": " + value + ";").join("\n") + "\n}";

/** 빌드에서 검증한 브랜드 CSS와 대비 안내를 반환합니다. 입력 오류가 있으면 CSS를 반환하지 않습니다. */
export function createThemeCss(input: BrandTheme): { css: string; warnings: string[] } {
  validate(input);
  const warnings: string[] = [];
  const light = buildMode(input, "light", warnings);
  const dark = buildMode(input, "dark", warnings);
  const rules: string[] = [];
  if (input.global && Object.keys(input.global).length) rules.push(block(":root", input.global));
  const keys = new Set([...Object.keys(light), ...Object.keys(dark)]);
  if (keys.size) {
    // A nested theme must also clear the other mode's optional component overrides.
    for (const key of keys) {
      const token: Token | undefined = palette[key] ?? tokens.control[key as Dimension];
      light[key] ??= token?.light.css ?? "initial";
      dark[key] ??= token?.dark.css ?? "initial";
    }
    const brand = '[data-brand="' + input.name + '"]';
    const area = ":where(" + brand + ")";
    const day = '[data-theme="light"]', night = '[data-theme="dark"]';
    rules.push(block(area, light));
    rules.push(block(":where(" + brand + night + ")", dark));
    rules.push("@scope (" + night + ") to (" + day + ") {\n" + block(area, dark) + "\n}");
    rules.push("@scope (" + brand + ") to ([data-brand]) {\n" +
      block(":where(" + day + ")", light) + "\n" + block(":where(" + night + ")", dark) + "\n}");
  }
  return { css: rules.join("\n"), warnings };
}

export type ScreenDensity = "compact" | "default" | "comfortable";
type DensitySettings = Readonly<Record<"--ids-control-base-height" | "--ids-space-unit", string>>;

/** 화면 밀도가 정하는 컨트롤 높이와 간격 단위입니다. 색, 모서리, 글자 크기는 바꾸지 않습니다. */
export const densityPresets: Readonly<Record<ScreenDensity, DensitySettings>> = {
  compact: { "--ids-control-base-height": "32px", "--ids-space-unit": "0.1875rem" },
  default: { "--ids-control-base-height": "36px", "--ids-space-unit": "0.25rem" },
  comfortable: { "--ids-control-base-height": "40px", "--ids-space-unit": "0.3125rem" },
};

/**
 * data-screen-density 영역에 적용할 CSS를 반환합니다. styles.css와 브랜드 CSS 다음에 불러옵니다.
 * 우선순위를 높이지 않으므로 앱의 클래스 선언과 컴포넌트의 size·density가 그대로 적용됩니다.
 */
export function createDensityCss(): string {
  // The spacing steps are computed on :root, so a scoped unit has to declare them again.
  const steps = Object.entries(tokens.space)
    .filter(([key]) => key !== "--ids-space-unit")
    .map(([key, token]) => [key, token.light.css]);
  return Object.entries(densityPresets)
    .map(([name, settings]) =>
      block(':where([data-screen-density="' + name + '"])', { ...settings, ...Object.fromEntries(steps) }))
    .join("\n");
}
