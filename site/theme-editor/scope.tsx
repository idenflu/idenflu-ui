import tokens from "@idenflu/idf-ui-react/tokens.json";
import { createThemeCss, type BrandTheme } from "@idenflu/idf-ui-react/theme";
import type { PreviewStage } from "../components/PreviewWidth";
import { chartVariables } from "./chart-palette";
import { createThemeOutput, themeAttributes, type ThemeMode, type ThemeSettings } from "./settings";

/*
 * A preview area inside a document inherits the values a reader set in 화면 조정, which are
 * written on the root element. An app that loads the exported CSS has the package defaults there,
 * so the area declares them again below the exported rules. Every selector is a zero-specificity
 * :where(), like the package's, and nothing here matches outside the area.
 */
const scopeClass = "site-theme-scope";

const defaults = [tokens.space, tokens.typography, tokens.control].flatMap((group) =>
  Object.entries(group).flatMap(([name, token]) =>
    name.startsWith("--ids-") && "light" in token ? [[name, String(token.light.css)]] : []));

// data-theme declares the color roles again. The optional colors below have no default to return
// to, so they are unset. The generator names them: it unsets the ones only the other theme uses.
const everyColor: BrandTheme["light"] = {
  "--ids-primary": "#808080", "--ids-canvas": "#808080", "--ids-danger": "#808080",
  "--ids-info": "#808080", "--ids-success": "#808080", "--ids-warning": "#808080",
};
const optional = [...new Set([...createThemeCss({ name: "probe", light: everyColor }).css.matchAll(/(--ids-[\w-]+): initial;/g)]
  .map(([, name]) => name))];
const unset = [...optional, ...chartVariables, "--ids-badge-base-font-size", "--ids-badge-base-line-height"];

const baseline = `:where(.${scopeClass}) {\n${[...defaults, ...unset.map((name) => [name, "initial"])]
  .map(([name, value]) => `  ${name}: ${value};`).join("\n")}\n}`;

/** The attributes of an area that shows the settings as an app with the exported CSS would. */
export const themeScope = (settings: ThemeSettings, mode: ThemeMode): PreviewStage => ({
  className: scopeClass,
  "data-theme": mode,
  "data-motion": "smooth",
  "data-surface-style": "outline",
  "data-shadow-strength": "medium",
  ...themeAttributes(settings),
});

/**
 * The rules for every area with themeScope. Render it once beside them: the package defaults must
 * come before every brand, so a second theme on the page goes into the same element.
 */
export function ThemeScopeStyles({ settings, compared }: { settings: ThemeSettings; compared?: ThemeSettings }) {
  return (
    <style>
      {[baseline, createThemeOutput(settings).css, ...(compared ? [createThemeOutput(compared).css] : [])].join("\n")}
    </style>
  );
}
