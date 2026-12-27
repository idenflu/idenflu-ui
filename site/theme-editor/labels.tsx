import { motionNames } from "../motion";
import { surfaceText } from "../surface";
import tokens from "@idenflu/idf-ui-react/tokens.json";
import { densityPresets, type ScreenDensity } from "@idenflu/idf-ui-react/theme";
import * as React from "react";
import { documentHref } from "../document-routes";
import { chartNumber, chartVariables } from "./chart-palette";
import type { ThemeMode, ThemeSettings } from "./settings";

export const modeNames: Readonly<Record<ThemeMode, string>> = { light: "라이트", dark: "다크" };
export const modes: readonly ThemeMode[] = ["light", "dark"];
export const densityNames: Readonly<Record<ScreenDensity, string>> = { compact: "조밀", default: "기본", comfortable: "여유" };

export function densityText(density: ScreenDensity) {
  const { "--ids-control-base-height": height, "--ids-space-unit": space } = densityPresets[density];
  return `높이 ${height} · 간격 ${parseFloat(space) * 16}px`;
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}

export const Swatch = ({ color }: { color: string }) => (
  <span className="theme-editor-swatch" style={{ background: color }} aria-hidden="true" />
);

/** Colors, corners and density of a theme in one line, so a list can be read without opening each. */
export function ThemeSummary({ settings }: { settings: ThemeSettings }) {
  return (
    <span className="theme-editor-summary">
      {modes.map((mode) => (
        <span key={mode}><Swatch color={settings[mode]} />{modeNames[mode]} {settings[mode]}</span>
      ))}
      <span>모서리 {settings.radius}px</span>
      <span>밀도 {densityNames[settings.density]}</span>
      <span>표면 {surfaceText(settings)}</span>
      <span>모션 {motionNames[settings.motion ?? "smooth"]}</span>
      {modes.flatMap((mode) => chartVariables.map((variable) => {
        const color = settings.chart?.[mode]?.[variable];
        return color && <span key={mode + variable}><Swatch color={color} />{modeNames[mode]} 차트 {chartNumber(variable)} {color}</span>;
      }))}
    </span>
  );
}

/** A variable name, linked to its page when tokens.json lists it. Optional component colors have none. */
export function TokenLink({ name }: { name: string }) {
  if (!(name in tokens.color)) return <code>{name}</code>;
  return (
    <a href={documentHref("foundations/tokens", `token-web-react-${name.slice("--ids-".length)}`)}><code>{name}</code></a>
  );
}
