import { motionNames, type Motion } from "../motion";
import { surfaceNames, strengthNames, type SurfaceSettings } from "../surface";
import tokens from "@idenflu/idf-ui-react/tokens.json";
import {
  createDensityCss,
  createThemeCss,
  densityPresets,
  type BrandTheme,
  type ScreenDensity,
} from "@idenflu/idf-ui-react/theme";
import { chartSettings, chartVariables, type ChartSettings } from "./chart-palette";

/**
 * The settings of the theme editor and everything made from them. The preview and the exported
 * files read the same css, which comes only from the package's public generators. Values from
 * outside, such as pasted JSON, are checked here first, so no other text reaches a style element.
 */
export type ThemeMode = "light" | "dark";
export type ThemeSettings = Readonly<SurfaceSettings & {
  /** The data-brand value and the name of the exported files. */
  name: string;
  /** Brand color of each theme as #rrggbb. */
  light: string;
  dark: string;
  /** Control radius in px. */
  radius: number;
  density: ScreenDensity;
  motion?: Motion;
  /** Only the chart colors that differ from the package's. Missing while none does. */
  chart?: ChartSettings;
}>;

export const radiusRange = { min: 0, max: 16 } as const;
export const densities = Object.keys(densityPresets) as ScreenDensity[];
const primary = "--ids-primary";
const radius = "--ids-control-radius";
const packageColor = (mode: ThemeMode) => tokens.color[primary][mode].value.toLowerCase();

/** The package's own values, so the editor starts from the default look. */
export const defaultThemeSettings: ThemeSettings = {
  name: "my-brand",
  light: packageColor("light"),
  dark: packageColor("dark"),
  radius: 0,
  density: "default",
};

/** #rgb or #rrggbb, with or without #, as lowercase #rrggbb. Anything else is null. */
export function parseColor(text: string): string | null {
  const digits = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(text.trim())?.[1].toLowerCase();
  if (!digits) return null;
  return `#${digits.length === 3 ? [...digits].map((digit) => digit + digit).join("") : digits}`;
}

/** The rule createThemeCss applies to data-brand, and short enough for a file name. */
export const isThemeName = (text: string) => /^[a-z][a-z0-9-]{0,39}$/i.test(text);

export function brandTheme(settings: ThemeSettings): BrandTheme {
  // The density sets the control height. A height here would stay in nested theme areas.
  return {
    name: settings.name,
    common: { [radius]: `${settings.radius}px` },
    light: { [primary]: settings.light, ...settings.chart?.light },
    dark: { [primary]: settings.dark, ...settings.chart?.dark },
  };
}

/** The attributes that apply the exported CSS to an app or an area. */
export const themeAttributes = (settings: ThemeSettings) => ({
  "data-brand": settings.name,
  "data-screen-density": settings.density,
  ...(settings.motion && { "data-motion": settings.motion }),
  ...(settings.surfaceStyle && { "data-surface-style": settings.surfaceStyle }),
  ...(settings.shadowStrength && { "data-shadow-strength": settings.shadowStrength }),
});

/** A pair of colors under its recommended contrast. */
export type ThemeWarning = { mode: ThemeMode; text: string };

const colorNames: Readonly<Record<string, string>> = {
  "--ids-canvas": "배경",
  "--ids-focus": "포커스 테두리",
  "--ids-text": "본문 글자",
  "--ids-text-accent": "강조 글자",
  "--ids-surface-selected": "선택 배경",
  "--ids-surface-selected-hover": "선택 배경 호버",
  "--ids-text-on-primary": "버튼 글자",
  "--ids-primary": "브랜드 색",
  "--ids-primary-control": "버튼 배경",
  "--ids-primary-control-hover": "버튼 배경 호버",
  "--ids-primary-control-pressed": "버튼 배경 눌림",
  "--ids-primary-fill-text": "브랜드 색 위 글자",
};

/** The generator's notice in the reader's words. A notice in another form is shown as it is. */
export function readWarning(warning: string): ThemeWarning {
  const match = /^[\w-]+\.(light|dark)\.(--[\w-]+) \/ (--[\w-]+) 대비 ([\d.]+) \(권장 ([\d.]+) 이상\)$/.exec(warning);
  if (!match) return { mode: warning.includes(".dark.") ? "dark" : "light", text: warning };
  const [, mode, foreground, background, ratio, limit] = match;
  const name = (token: string) => colorNames[token] ?? token;
  // The generator rounds to two digits, so 2.996 arrives as 3.00. Every notice is under its limit.
  const below = Math.min(Number(ratio), Number(limit) - 0.01).toFixed(2);
  return { mode: mode as ThemeMode, text: `${name(foreground)}와 ${name(background)} 대비 ${below}:1 · 권장 ${limit}:1 이상` };
}

export type ThemeOutput = { css: string; warnings: ThemeWarning[] };

/** WCAG contrast of two #rrggbb colors. */
export function contrastRatio(a: string, b: string): number {
  const luminance = (color: string) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
    const channel = parseInt(color.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * The generator checks the text colors it derives. The selected tab and the required mark use the
 * brand color itself as text, so the editor checks that pair too.
 */
function brandTextWarnings(settings: ThemeSettings): ThemeWarning[] {
  return (["light", "dark"] as const).flatMap((mode) => {
    const ratio = contrastRatio(settings[mode], tokens.color["--ids-canvas"][mode].value.toLowerCase());
    if (ratio >= 4.5) return [];
    // Rounded down, so 4.496 is not shown as meeting 4.5.
    return [{ mode, text: `선택한 탭과 필수 표시 글자 대비 ${(Math.floor(ratio * 100) / 100).toFixed(2)}:1 · 권장 4.5:1 이상` }];
  });
}

/** Brand and density CSS in the order an app loads them, and the contrast notices. */
export function createThemeOutput(settings: ThemeSettings): ThemeOutput {
  const brand = createThemeCss(brandTheme(settings));
  return {
    css: `${brand.css}\n${createDensityCss()}`,
    warnings: [...brandTextWarnings(settings), ...brand.warnings.map(readWarning)]
      .sort((a, b) => Number(a.mode === "dark") - Number(b.mode === "dark")),
  };
}

/**
 * The nearest color to a brand color that reads as text in a theme, at 4.5:1 or more on its canvas
 * and selected rows. It is the --ids-text-accent the package derives for that color.
 */
export function readableBrandColor(mode: ThemeMode, color: string): string {
  const { css } = createThemeCss({ name: "readable", [mode]: { [primary]: color } });
  const selector = mode === "light" ? ':where([data-brand="readable"])' : ':where([data-brand="readable"][data-theme="dark"])';
  const block = css.slice(css.indexOf(`${selector} {`));
  return parseColor(/--ids-text-accent: ([^;]+);/.exec(block)?.[1] ?? "") ?? color;
}

export const attributeText = (settings: ThemeSettings) =>
  Object.entries(themeAttributes(settings)).map(([name, value]) => `${name}="${value}"`).join(" ");

/** The CSS file. Its first line says how to use it, since the file travels without the editor. */
export const themeCssFile = (settings: ThemeSettings) =>
  `/* styles.css 다음에 불러오고 앱의 최상위 요소에 ${attributeText(settings)}를 지정합니다. */\n${createThemeOutput(settings).css}\n`;

function themeFile(settings: ThemeSettings) {
  const { density, motion, surfaceStyle, shadowStrength } = settings;
  return { brand: brandTheme(settings), density, motion, surfaceStyle, shadowStrength };
}

/** The settings file. brand is the argument of createThemeCss. */
export const themeJsonFile = (settings: ThemeSettings) =>
  `${JSON.stringify(themeFile(settings), null, 2)}\n`;

/** The same settings on one line, short enough for an address. parseThemeSettings reads it back. */
export const themeAddressText = (settings: ThemeSettings) =>
  JSON.stringify(themeFile(settings));

export const themeUsage = (settings: ThemeSettings) => `// 앱 진입 파일: 패키지 스타일 다음에 테마를 불러옵니다.
import '@idenflu/idf-ui-react/styles.css';
import './${settings.name}.css';

// 앱을 감싸는 최상위 요소: 테마는 light 또는 dark입니다.
<html lang="ko" data-theme="light" ${attributeText(settings)}>`;

export const themeBuildScript = (settings: ThemeSettings) => `// build-theme.mjs: 저장한 설정에서 같은 CSS를 만듭니다.
import { readFile, writeFile } from 'node:fs/promises';
import { createDensityCss, createThemeCss } from '@idenflu/idf-ui-react/theme';

const { brand } = JSON.parse(await readFile('${settings.name}.json', 'utf8'));
const { css, warnings } = createThemeCss(brand);
for (const warning of warnings) console.warn(warning);
await writeFile('${settings.name}.css', css + '\\n' + createDensityCss() + '\\n');`;

const maxSettingsLength = 10_000;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

class SettingsError extends Error {}

/** Reads one group of the settings and refuses every key the editor cannot show. */
function readGroup(value: unknown, path: string, allowed: readonly string[]): Record<string, unknown> {
  if (value === undefined) return {};
  if (!isRecord(value)) throw new SettingsError(`${path}은(는) 객체여야 합니다.`);
  const unknown = Object.keys(value).find((key) => !allowed.includes(key));
  // An empty key is falsy, but it is still a key the editor cannot show.
  if (unknown === "") throw new SettingsError(`${path}에 이름이 빈 설정이 있습니다. 이름을 입력하거나 해당 항목을 지워주세요.`);
  if (unknown !== undefined) throw new SettingsError(`${path}.${unknown}은(는) 이 편집기에서 다루지 않는 설정입니다.`);
  return value;
}

/**
 * Settings from JSON the editor exported, or from one brand of a brands.json file. The result has
 * only checked names, colors and lengths; the first problem is reported with its path instead.
 */
export function parseThemeSettings(text: string): { settings: ThemeSettings } | { error: string } {
  try {
    if (!text.trim()) throw new SettingsError("테마 설정을 입력해주세요.");
    if (text.length > maxSettingsLength) throw new SettingsError("테마 설정이 너무 깁니다. 이 편집기에서 내보낸 JSON인지 확인해주세요.");
    let input: unknown;
    try {
      input = JSON.parse(text);
    } catch {
      throw new SettingsError("JSON 형식이 아닙니다. 괄호와 쉼표, 따옴표를 확인해주세요.");
    }
    if (!isRecord(input)) throw new SettingsError("테마 설정은 { }로 감싼 객체 하나여야 합니다.");
    const file = "brand" in input ? readGroup(input, "설정", ["brand", "density", "motion", "surfaceStyle", "shadowStrength"]) : { brand: input };
    const brand = readGroup(file.brand ?? {}, "brand", ["name", "common", "light", "dark"]);
    const { name } = brand;
    if (typeof name !== "string" || !isThemeName(name))
      throw new SettingsError("brand.name은 영문자로 시작하고 영문자, 숫자, 하이픈으로 40자까지 쓸 수 있습니다.");
    const color = (mode: ThemeMode, name: string) => {
      const value = readGroup(brand[mode], `brand.${mode}`, [primary, ...chartVariables])[name];
      if (value === undefined) return undefined;
      const parsed = typeof value === "string" && value.startsWith("#") ? parseColor(value) : null;
      if (!parsed) throw new SettingsError(`brand.${mode}.${name}에는 #RGB 또는 #RRGGBB 색을 지정해야 합니다.`);
      return parsed;
    };
    const [light = defaultThemeSettings.light, dark = defaultThemeSettings.dark] = [color("light", primary), color("dark", primary)];
    const chart = chartSettings(color);
    // Only a missing value has a default. null is a mistake, and must not reset what is being edited.
    const { [radius]: length = `${defaultThemeSettings.radius}px` } = readGroup(brand.common, "brand.common", [radius]);
    const pixels = typeof length === "string" ? /^(\d{1,2})px$|^0$/.exec(length) : null;
    const corner = pixels ? Number(pixels[1] ?? 0) : NaN;
    if (!(corner >= radiusRange.min && corner <= radiusRange.max))
      throw new SettingsError(`brand.common.${radius}는 ${radiusRange.min}px부터 ${radiusRange.max}px까지의 정수여야 합니다.`);
    const { density = defaultThemeSettings.density, motion, surfaceStyle, shadowStrength } = file as Record<string, unknown>;
    if (!densities.includes(density as ScreenDensity))
      throw new SettingsError(`density는 ${densities.join(", ")} 중 하나여야 합니다.`);
    if (motion !== undefined && (typeof motion !== "string" || !Object.prototype.hasOwnProperty.call(motionNames, motion)))
      throw new SettingsError("motion은 none, quick, smooth 중 하나여야 합니다.");
    const surface: SurfaceSettings = {};
    if (surfaceStyle !== undefined) {
      if (typeof surfaceStyle !== "string" || !Object.prototype.hasOwnProperty.call(surfaceNames, surfaceStyle))
        throw new SettingsError("surfaceStyle은 flat, outline, shadow 중 하나여야 합니다.");
      surface.surfaceStyle = surfaceStyle as keyof typeof surfaceNames;
    }
    if (shadowStrength !== undefined) {
      if (typeof shadowStrength !== "string" || !Object.prototype.hasOwnProperty.call(strengthNames, shadowStrength))
        throw new SettingsError("shadowStrength는 weak, medium, strong 중 하나여야 합니다.");
      surface.shadowStrength = shadowStrength as keyof typeof strengthNames;
    }
    return { settings: { name, light, dark, radius: corner, density: density as ScreenDensity, ...(motion && { motion: motion as Motion }), ...surface, ...(chart && { chart }) } };
  } catch (error) {
    if (error instanceof SettingsError) return { error: error.message };
    throw error;
  }
}
