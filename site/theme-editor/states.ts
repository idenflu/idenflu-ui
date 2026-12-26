import tokens from "@idenflu/idf-ui-react/tokens.json";
import { createThemeCss } from "@idenflu/idf-ui-react/theme";
import {
  composite,
  contrastCriteria,
  contrastRatio,
  parseColor as parsePaint,
  toHex,
  type ContrastRole,
  type Rgba,
} from "../pages/foundations/states/contrast";
import { chartDefaults } from "./chart-palette";
import { brandTheme, createThemeOutput, readableBrandColor, type ThemeMode, type ThemeSettings } from "./settings";

/**
 * Contrast of the component states a brand color changes. Each rule names the colors the package
 * CSS paints in that state, and they are computed from the same generated values the preview and
 * the exported CSS use. theme-editor-states.spec.cjs hovers and presses the real components and
 * compares what they paint with these results, so a changed package rule fails there.
 */
export type StateKind = "rest" | "hover" | "pressed" | "focus" | "selected" | "selected-hover";
export const stateNames: Readonly<Record<StateKind, string>> = {
  rest: "기본",
  hover: "호버",
  pressed: "누름",
  focus: "포커스",
  selected: "선택",
  "selected-hover": "선택 호버",
};
export type StateCheck = {
  id: string;
  mode: ThemeMode;
  component: string;
  state: StateKind;
  role: ContrastRole;
  /** What the pair is, such as 글자 / 버튼 배경. */
  foregroundName: string;
  backgroundName: string;
  /** Painted colors as #RRGGBB. */
  foreground: string;
  background: string;
  /** Public tokens the two colors are read from, for the reason shown with a failure. */
  foregroundTokens: string[];
  backgroundTokens: string[];
  ratio: number;
  criterion: number;
  passed: boolean;
};

type Rule = {
  id: string;
  component: string;
  state: StateKind;
  role: ContrastRole;
  names: readonly [foreground: string, background: string];
  /** CSS colors in the light theme, or in both when dark is left out. */
  colors: readonly [foreground: string, background: string];
  dark?: readonly [foreground: string, background: string];
};

const v = (name: string, fallback?: string) => `var(--ids-${name}${fallback ? `, ${fallback}` : ""})`;
const mix = (color: string, amount: number, other: string) => `color-mix(in srgb, ${color} ${amount}%, ${other})`;
const primary = v("primary");
const canvas = v("canvas");
const raised = v("surface-raised");
const selected = v("surface-selected");
const selectedHover = v("surface-selected-hover");
const accent = v("text-accent");
const onPrimary = v("text-on-primary", v("text-on-color"));
const mark = v("selection-checked-mark", v("text-on-color"));
const day = v("date-picker-selected-text", v("text-on-color"));
const text = "글자", background = "배경";

const text45 = (
  id: string, component: string, state: StateKind, colors: Rule["colors"], options: { dark?: Rule["colors"]; names?: Rule["names"] } = {},
): Rule => ({ id, component, state, role: "text", colors, names: options.names ?? [text, background], dark: options.dark });
const edge3 = (id: string, component: string, state: StateKind, names: Rule["names"], colors: Rule["colors"]): Rule =>
  ({ id, component, state, role: "boundary", names, colors });

const rules: readonly Rule[] = [
  text45("button-rest", "Button 기본", "rest", [onPrimary, v("primary-control", primary)]),
  text45("button-hover", "Button 기본", "hover", [onPrimary, v("primary-control-hover", v("primary-hover"))]),
  text45("button-pressed", "Button 기본", "pressed", [onPrimary, v("primary-control-pressed", v("primary-pressed"))]),
  text45("button-soft-rest", "Button soft", "rest",
    [mix(primary, 72, v("text")), mix(mix(primary, 16, raised), 62.5, raised)],
    { dark: [mix(primary, 60, v("text")), mix(mix(primary, 42, "black"), 80, raised)] }),
  text45("button-soft-hover", "Button soft", "hover",
    [mix(primary, 65, v("text")), mix(primary, 16, raised)],
    { dark: [mix(primary, 60, v("text")), mix(primary, 42, "black")] }),
  text45("button-soft-pressed", "Button soft", "pressed",
    [mix(primary, 50, v("text")), mix(primary, 24, raised)],
    { dark: [mix(primary, 35, v("text")), mix(primary, 47, "black")] }),
  text45("button-outline-rest", "Button outline", "rest", [primary, canvas]),
  text45("button-outline-hover", "Button outline", "hover", [primary, v("primary-lightest")],
    { dark: [primary, mix(v("primary-lightest"), 75, v("primary-lighter"))] }),
  text45("button-outline-pressed", "Button outline", "pressed", [v("primary-pressed"), v("primary-lighter")],
    { dark: [primary, v("primary-lighter")] }),
  text45("tab-selected", "Tabs", "selected", [primary, canvas]),
  text45("tab-selected-hover", "Tabs", "selected-hover", [primary, v("surface")]),
  text45("segmented-selected", "Segmented", "selected", [accent, selected]),
  text45("option-selected", "Select 옵션", "selected", [primary, selected]),
  text45("option-selected-hover", "Select 옵션", "selected-hover", [primary, selectedHover]),
  text45("day-selected", "DatePicker 날짜", "selected", [day, primary]),
  text45("day-selected-hover", "DatePicker 날짜", "selected-hover", [day, v("date-picker-selected-bg-hover", v("primary-hover"))]),
  text45("row-selected", "DataGrid 행", "selected", [v("text"), selected]),
  text45("row-selected-hover", "DataGrid 행", "selected-hover", [v("text"), selectedHover]),
  text45("link-rest", "Link", "rest", [accent, canvas]),
  text45("link-hover", "Link", "hover", [v("primary-hover"), canvas]),
  text45("badge-rest", "Badge", "rest", [v("primary-tint-text", accent), v("primary-tint", v("primary-lightest"))]),
  text45("required-rest", "필수 표시", "rest", [primary, canvas]),
  edge3("focus-ring", "Button·Tabs·입력", "focus", ["포커스 테두리", "페이지 배경"], [v("focus"), canvas]),
  edge3("outline-edge", "Button outline", "rest", ["테두리", "페이지 배경"], [v("border-accent"), canvas]),
  edge3("segmented-edge", "Segmented", "selected", ["선택 테두리", "컨트롤 배경"], [v("border-accent"), raised]),
  edge3("check-fill", "Checkbox·Radio", "selected", ["선택 채움", "컨트롤 배경"], [primary, raised]),
  edge3("check-mark", "Checkbox", "selected", ["체크 표시", "선택 채움"], [mark, primary]),
  edge3("switch-track", "Switch", "selected", ["켜진 트랙", "페이지 배경"], [primary, canvas]),
  edge3("switch-thumb", "Switch", "selected", ["손잡이", "켜진 트랙"], [mark, primary]),
];
export const stateRuleCount = rules.length;

/** Split a function's arguments outside nested parentheses. */
function splitArguments(value: string): string[] {
  const parts: string[] = [];
  let depth = 0, start = 0;
  for (let index = 0; index < value.length; index++) {
    if (value[index] === "(") depth++;
    else if (value[index] === ")") depth--;
    else if (value[index] === "," && !depth) {
      parts.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }
  return [...parts, value.slice(start).trim()];
}

const keywords: Readonly<Record<string, Rgba>> = { black: [0, 0, 0, 1], white: [255, 255, 255, 1] };

/** Computes the colors the generated CSS and the package rules use: hex, rgb(), var() and color-mix(). */
function paint(css: string, values: ReadonlyMap<string, string>): Rgba {
  const value = css.trim();
  const call = /^(var|color-mix)\(([\s\S]*)\)$/.exec(value);
  if (!call) {
    const color = keywords[value] ?? parsePaint(value);
    if (!color) throw new Error(`계산할 수 없는 색입니다: ${value}`);
    return color;
  }
  const [first, ...rest] = splitArguments(call[2]);
  if (call[1] === "var") {
    const known = values.get(first);
    if (known !== undefined) return paint(known, values);
    if (!rest.length) throw new Error(`값이 없는 변수입니다: ${first}`);
    return paint(rest.join(", "), values);
  }
  const [color, amount] = [rest[0].replace(/\s+[\d.]+%$/, ""), Number(/([\d.]+)%$/.exec(rest[0])?.[1] ?? 50) / 100];
  const [a, b] = [paint(color, values), paint(rest[1], values)];
  const channel = (index: 0 | 1 | 2) => a[index] * amount + b[index] * (1 - amount);
  return [channel(0), channel(1), channel(2), 1];
}

/**
 * The lower of the computed ratio and the ratio of the 8-bit colors a screen paints and this page
 * shows. Rounding can take a pair from 4.508 to 4.494, and such a pair must not count as passing.
 */
export function paintedRatio(over: Rgba, under: Rgba): number {
  return Math.min(contrastRatio(over, under), contrastRatio(parsePaint(toHex(over))!, parsePaint(toHex(under))!));
}

const packageValues = (mode: ThemeMode) =>
  Object.entries(tokens.color).map(([name, token]) => [name, token[mode].css] as const);
const defaults = {
  light: [...packageValues("light"), ...Object.entries(chartDefaults.light)],
  dark: [...packageValues("dark"), ...Object.entries(chartDefaults.dark)],
};

/** The colors a theme area ends up with: the package colors under the generated brand block. */
export function themeValues(settings: ThemeSettings, mode: ThemeMode): ReadonlyMap<string, string> {
  const { css } = createThemeCss({ ...brandTheme(settings), name: "states" });
  const selector = `:where([data-brand="states"]${mode === "dark" ? '[data-theme="dark"]' : ""}) {`;
  const start = css.indexOf(selector) + selector.length;
  const values = new Map<string, string>(defaults[mode]);
  for (const [, name, value] of css.slice(start, css.indexOf("}", start)).matchAll(/(--ids-[\w-]+): ([^;]+);/g)) {
    // initial leaves the value the package falls back to, or none.
    if (!(name in tokens.control) && value !== "initial") values.set(name, value);
  }
  return values;
}

/** An opaque color of a theme area. */
export const paintedColor = (values: ReadonlyMap<string, string>, name: string) => paint(`var(${name})`, values);

const publicTokens = (css: string, values: ReadonlyMap<string, string>): string[] => {
  // A fallback is read only when the name before it has no value.
  const call = /^var\((--[\w-]+)(?:,\s*([\s\S]*))?\)$/.exec(css);
  if (call) return values.has(call[1]) || !call[2] ? [call[1]] : publicTokens(call[2], values);
  return [...new Set([...css.matchAll(/var\((--ids-[\w-]+)/g)].map(([, name]) => name))];
};

function checkMode(settings: ThemeSettings, mode: ThemeMode): StateCheck[] {
  const values = themeValues(settings, mode);
  return rules.map(({ colors, dark, names, ...rule }) => {
    const [front, back] = mode === "dark" ? dark ?? colors : colors;
    const under = paint(back, values);
    const over = composite([paint(front, values), under])!;
    const ratio = paintedRatio(over, under);
    const criterion = contrastCriteria[rule.role];
    return {
      ...rule, mode, criterion, ratio,
      foregroundName: names[0], backgroundName: names[1],
      foreground: toHex(over), background: toHex(under),
      foregroundTokens: publicTokens(front, values), backgroundTokens: publicTokens(back, values),
      passed: ratio >= criterion,
    };
  });
}

/** Every checked state in the light theme and then the dark theme. */
export const checkThemeStates = (settings: ThemeSettings): StateCheck[] =>
  [...checkMode(settings, "light"), ...checkMode(settings, "dark")];

const channels = (color: string) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
export const toward = (color: string, end: number, amount: number) =>
  `#${channels(color).map((channel) => Math.round(channel + (end - channel) * amount).toString(16).padStart(2, "0")).join("")}`;

/** Whether a theme's color meets every state check and every notice of the package's generator. */
function meets(settings: ThemeSettings, mode: ThemeMode) {
  return checkMode(settings, mode).every((check) => check.passed)
    && !createThemeOutput(settings).warnings.some((warning) => warning.mode === mode);
}

/**
 * The nearest shade of the brand color that meets every check of a theme. It moves in 1% steps
 * toward black in the light theme and toward white in the dark theme, which keeps the hue. The
 * package's own suggestion is the last resort. A color that already passes is returned as it is.
 */
export function adjustBrandColor(settings: ThemeSettings, mode: ThemeMode): string {
  const end = mode === "light" ? 0 : 255;
  for (const target of [end, 255 - end]) {
    for (let step = 0; step <= 100; step++) {
      const color = toward(settings[mode], target, step / 100);
      if (meets({ ...settings, [mode]: color }, mode)) return color;
    }
  }
  return readableBrandColor(mode, settings[mode]);
}

/** Public color values that two settings do not share, as an app would compute them. */
export type ColorDifference = { name: string; mode: ThemeMode; from: string | null; to: string | null };
export function compareThemeColors(from: ThemeSettings, to: ThemeSettings): ColorDifference[] {
  return (["light", "dark"] as const).flatMap((mode) => {
    const [before, after] = [themeValues(from, mode), themeValues(to, mode)];
    const read = (values: ReadonlyMap<string, string>, name: string) => {
      const css = values.get(name);
      return css === undefined ? null : toHex(paint(css, values));
    };
    return [...new Set([...before.keys(), ...after.keys()])]
      // The backdrop is translucent and no setting of the editor changes it.
      .filter((name) => name !== "--ids-overlay-backdrop")
      .map((name) => ({ name, mode, from: read(before, name), to: read(after, name) }))
      .filter((difference) => difference.from !== difference.to);
  });
}
