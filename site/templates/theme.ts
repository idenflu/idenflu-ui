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

/** The settings travel in the address, so a reload or a shared link shows the same theme. */
export function templateAddress(id: TemplateId, settings: ThemeSettings | null, followed?: string) {
  if (!settings) return `?template=${id}`;
  const params = new URLSearchParams({ template: id, theme: themeAddressText(settings) });
  if (followed) params.set("follow", followed);
  return `?${params}`;
}

export type RequestedTheme = { settings: ThemeSettings | null; follow: string | null } | { error: string };
export function requestedTheme(params: URLSearchParams): RequestedTheme {
  const text = params.get("theme");
  if (text === null) return { settings: null, follow: null };
  const result = parseThemeSettings(text);
  return "error" in result ? result : { settings: result.settings, follow: params.get("follow") };
}

export const projectName = (id: TemplateId, settings: ThemeSettings | null) =>
  `idenflu-template-${id}${settings ? `-${settings.name}` : ""}`;

const cssFile = "src/theme/theme.css";
const jsonFile = "src/theme/theme.json";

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
${chart.map((line) => `${line}\n`).join("")}
| 파일 | 내용 |
| --- | --- |
| \`${cssFile}\` | 만들어 둔 테마 CSS입니다. \`src/main.tsx\`가 패키지 스타일 다음에 불러옵니다. |
| \`${jsonFile}\` | 같은 테마의 설정입니다. 앱은 읽지 않으며 Theme editor의 **설정 불러오기**로 열어 이어서 고칩니다. |
| \`index.html\` | \`<html>\`의 \`data-brand\`와 \`data-screen-density\`가 테마를 켭니다. |

테마를 고치면 Theme editor의 **내보내기**에서 CSS와 설정 JSON을 내려받아 위 두 파일의 내용을 바꿉니다. 테마 이름이나 화면 밀도를 바꿨다면 \`index.html\`의 두 속성도 같은 값으로 고칩니다.
이미 있는 앱에 넣을 때는 \`src/theme\`도 복사하고 최상위 요소에 두 속성을 지정합니다. 기본 테마로 되돌리려면 \`src/main.tsx\`에서 \`theme.css\`를 불러오는 줄과 두 속성을 지웁니다.

`;
}

/** Replaces one place in a generated file. A file that changed shape stops the download instead of losing the theme. */
function place(files: ProjectFiles, path: string, target: string, text: string): string {
  const parts = (files[path] ?? "").split(target);
  if (parts.length !== 2) throw new Error(`${path}에서 테마를 넣을 위치를 찾지 못했습니다.`);
  return parts.join(text);
}

/** The project of a template with the theme in it. The screen sources are left as they are. */
export function themedProject(files: ProjectFiles, settings: ThemeSettings): ProjectFiles {
  const packageStyles = "import '@idenflu/idf-ui-react/styles.css';\n";
  const changed: ProjectFiles = {
    "README.md": place(files, "README.md", "## 앱에 맞게 바꾸기\n", `${readme(settings)}## 앱에 맞게 바꾸기\n`),
    "src/main.tsx": place(files, "src/main.tsx", packageStyles, `${packageStyles}import './theme/theme.css';\n`),
    "index.html": place(files, "index.html", '<html lang="ko">', `<html lang="ko" ${attributeText(settings)}>`),
  };
  return Object.fromEntries(Object.entries(files).flatMap(([path, text]) => [
    ...(path === "src/main.tsx" ? [[cssFile, themeCssFile(settings)], [jsonFile, themeJsonFile(settings)]] : []),
    [path, changed[path] ?? text],
  ]));
}
