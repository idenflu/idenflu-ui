import tokens from "@idenflu/idf-ui-react/tokens.json";
import { motionNames } from "../motion";
import { surfaceNames, surfaceText, type SurfaceStyle } from "../surface";
import { chartNumber, chartVariables } from "../theme-editor/chart-palette";
import { densityNames, modeNames, modes } from "../theme-editor/labels";
import {
  attributeText,
  parseThemeSettings,
  themeAddressText,
  themeCssFile,
  themeJsonFile,
  type ThemeSettings,
} from "../theme-editor/settings";
import type { TemplateId } from "./catalog";

/**
 * The edited theme on a template: the address that opens it and the files that carry it in a
 * download. Without a theme both stay exactly as they were.
 */
export type ProjectFiles = Readonly<Record<string, string>>;

/** The surface style a theme has by itself. The package default is outline. */
export const themeSurface = (settings: ThemeSettings | null): SurfaceStyle => settings?.surfaceStyle ?? "outline";

/** A surface style chosen for one template replaces the one of its theme. */
export const withSurface = (settings: ThemeSettings | null, surface: SurfaceStyle | null) =>
  settings && surface ? { ...settings, surfaceStyle: surface } : settings;

/** The settings travel in the address, so a reload or a shared link shows the same theme and surface style. */
export function templateAddress(id: TemplateId, settings: ThemeSettings | null, followed?: string, surface?: SurfaceStyle | null, enhanced = false) {
  const params = new URLSearchParams({ template: id });
  if (settings) params.set("theme", themeAddressText(settings));
  if (settings && followed) params.set("follow", followed);
  if (surface) params.set("surface", surface);
  if (enhanced) params.set("layout", "enhanced");
  return `?${params}`;
}

/** The surface style of an address, or null for the one its theme has. */
export function requestedSurface(params: URLSearchParams): SurfaceStyle | null {
  const requested = params.get("surface");
  return (Object.keys(surfaceNames) as SurfaceStyle[]).find((surface) => surface === requested) ?? null;
}

export type RequestedTheme = { settings: ThemeSettings | null; follow: string | null } | { error: string };
export function requestedTheme(params: URLSearchParams): RequestedTheme {
  const text = params.get("theme");
  if (text === null) return { settings: null, follow: null };
  const result = parseThemeSettings(text);
  return "error" in result ? result : { settings: result.settings, follow: params.get("follow") };
}

export const projectName = (id: TemplateId, settings: ThemeSettings | null, surface?: SurfaceStyle | null, enhanced = false) =>
  `idenflu-template-${id}${settings ? `-${settings.name}` : ""}${surface ? `-${surface}` : ""}${enhanced ? "-enhanced" : ""}`;

const cssFile = "src/theme/theme.css";
const jsonFile = "src/theme/theme.json";

// The package handles data-motion and Card presets. Match them on template panels, too.
export function templateThemeCss(settings: ThemeSettings) {
  const css = themeCssFile(settings);
  const { surfaceStyle, shadowStrength = "medium" } = settings;
  if (!surfaceStyle || surfaceStyle === "outline") return css;
  const shadow = surfaceStyle === "shadow" && tokens.elevation[`--ids-shadow-card-${shadowStrength}`];
  const root = `[data-surface-style="${surfaceStyle}"]`;
  const panels = ":is(.dash-chart, .app-panel)";
  return css + `
@media screen and (forced-colors: none) {
  ${root} ${panels} {
    border-color: transparent;
    background: var(${shadow ? "--ids-surface-raised" : "--ids-surface"});${shadow ? `\n    box-shadow: ${shadow.light.css};` : ""}
  }
  ${root}[data-theme="dark"] ${panels} {
    ${shadow ? `box-shadow: ${shadow.dark.css};` : "background: var(--ids-surface-raised);"}
  }
}
`;
}

function readme(settings: ThemeSettings) {
  const chart = modes.flatMap((mode) => chartVariables.flatMap((variable) => {
    const color = settings.chart?.[mode]?.[variable];
    return color ? [`| ${modeNames[mode]} 차트 ${chartNumber(variable)}번째 계열 | \`${color}\` |`] : [];
  }));
  return `## 적용한 테마

Theme editor에서 만든 \`${settings.name}\` 테마를 적용했습니다. \`npm run dev\`와 \`npm run build\`에 바로 반영되며 따로 설정할 것은 없습니다.

| 항목 | 값 |
| --- | --- |
${modes.map((mode) => `| ${modeNames[mode]} 브랜드 색 | \`${settings[mode]}\` |`).join("\n")}
| 모서리 | ${settings.radius}px |
| 화면 밀도 | ${densityNames[settings.density]} |
| 모션 | ${motionNames[settings.motion ?? "smooth"]} |
| 표면 스타일 | ${surfaceText(settings)} |
${chart.map((line) => `${line}\n`).join("")}
| 파일 | 내용 |
| --- | --- |
| \`${cssFile}\` | 만들어 둔 테마 CSS입니다. \`src/main.tsx\`가 패키지 스타일 다음에 불러옵니다. |
| \`${jsonFile}\` | 같은 테마의 설정입니다. 앱은 읽지 않으며 Theme editor의 **설정 불러오기**로 열어 이어서 고칩니다. |
| \`index.html\` | \`<html>\`의 \`${attributeText(settings)}\` 속성이 테마를 켭니다. |

테마를 수정할 때는 편집한 테마로 템플릿을 다시 내려받아 \`src/theme\`의 두 파일과 \`index.html\`의 테마 속성을 함께 교체합니다. 템플릿의 CSS에는 카드와 업무 패널의 표면 스타일도 들어 있습니다.
이미 있는 앱에 넣을 때는 \`src/theme\`도 복사하고 최상위 요소에 테마 속성을 지정합니다. 기본 테마로 되돌리려면 \`src/main.tsx\`에서 \`theme.css\`를 불러오는 줄과 테마 속성을 지웁니다.

`;
}

/** Replaces one place in a generated file. A file that changed shape stops the download instead of losing the theme. */
function place(files: ProjectFiles, path: string, target: string, text: string): string {
  const parts = (files[path] ?? "").split(target);
  if (parts.length !== 2) throw new Error(`${path}에서 테마를 넣을 위치를 찾지 못했습니다.`);
  return parts.join(text);
}

/** 화면 구성은 테마와 독립적입니다. 편집한 테마에는 이미 모서리 값이 있습니다. */
export function enhancedProject(files: ProjectFiles, radius: number | null): ProjectFiles {
  const corners = radius === null ? "" : ` style="--ids-control-radius: ${radius}px"`;
  return { ...files, "index.html": place(files, "index.html", '<html lang="ko"', `<html lang="ko" data-layout="enhanced"${corners}`) };
}

const htmlTag = '<html lang="ko">';

/** The project of a template with the chosen surface style. Its CSS already has every style; the attribute picks one. */
export const surfaceProject = (files: ProjectFiles, surface: SurfaceStyle): ProjectFiles => ({
  ...files,
  "index.html": place(files, "index.html", htmlTag, `<html lang="ko" data-surface-style="${surface}">`),
});

/** The project of a template with the theme in it. The screen sources are left as they are. */
export function themedProject(files: ProjectFiles, settings: ThemeSettings): ProjectFiles {
  const packageStyles = "import '@idenflu/idf-ui-react/styles.css';\n";
  const changed: ProjectFiles = {
    "README.md": place(files, "README.md", "## 앱에 맞게 바꾸기\n", `${readme(settings)}## 앱에 맞게 바꾸기\n`),
    "src/main.tsx": place(files, "src/main.tsx", packageStyles, `${packageStyles}import './theme/theme.css';\n`),
    "index.html": place(files, "index.html", htmlTag, `<html lang="ko" ${attributeText(settings)}>`),
  };
  return Object.fromEntries(Object.entries(files).flatMap(([path, text]) => [
    ...(path === "src/main.tsx" ? [[cssFile, templateThemeCss(settings)], [jsonFile, themeJsonFile(settings)]] : []),
    [path, changed[path] ?? text],
  ]));
}
