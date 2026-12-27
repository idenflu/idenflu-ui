import { motionNames } from "../motion";
import { surfaceText } from "../surface";
import * as React from "react";
import {
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";
import { chartColor, chartVariables } from "./chart-palette";
import { chartWarningCount, checkChartColors } from "./chart-checks";
import { failing } from "./contrast-panel";
import { densityNames, densityText, modeNames, modes, Swatch, TokenLink } from "./labels";
import type { SavedTheme } from "./library";
import { themePresets } from "./presets";
import type { ThemeMode, ThemeSettings } from "./settings";
import { checkThemeStates, compareThemeColors, stateRuleCount } from "./states";

export type ComparedTheme = { title: string; settings: ThemeSettings };
const none = "none";

/** Values the select keeps: a preset id or the title of a saved theme. */
export function comparedTheme(value: string, saved: readonly SavedTheme[]): ComparedTheme | null {
  if (value.startsWith("preset:")) return themePresets.find((preset) => `preset:${preset.id}` === value) ?? null;
  // A theme deleted here or in another tab ends the comparison.
  return saved.find((theme) => `saved:${theme.title}` === value) ?? null;
}

/** The compared area needs its own data-brand, because both themes may have the same name. */
export const comparedSettings = (settings: ThemeSettings, edited: ThemeSettings): ThemeSettings =>
  ({ ...settings, name: edited.name === "compared-theme" ? "compared-theme-2" : "compared-theme" });

export function CompareSelect({ value, saved, onChange }: { value: string; saved: readonly SavedTheme[]; onChange: (value: string) => void }) {
  return (
    <Select
      className="theme-editor-compare-select"
      label="비교할 테마"
      labelPosition="left"
      size="sm"
      checkbox={false}
      value={value || none}
      options={[
        { value: none, label: "비교 안 함" },
        ...saved.map((theme) => ({ value: `saved:${theme.title}`, label: theme.title, description: "저장된 테마" })),
        ...themePresets.map((preset) => ({ value: `preset:${preset.id}`, label: preset.title, description: "프리셋" })),
      ]}
      onValueChange={(next) => onChange(next === none ? "" : next)}
    />
  );
}

const Color = ({ color }: { color: string | null }) => (color ? <><Swatch color={color} />{color}</> : <>기본 규칙</>);

const chartColors = (settings: ThemeSettings, mode: ThemeMode) => chartVariables.map((variable) => chartColor(settings, mode, variable));
const ChartColorList = ({ colors }: { colors: readonly string[] }) => (
  <span className="theme-editor-chart-list">{colors.map((color, index) => <span key={index}><Color color={color} /></span>)}</span>
);
const chartWarnings = (settings: ThemeSettings, mode: ThemeMode) => `4개 중 ${chartWarningCount(checkChartColors(settings, mode))}개`;

/** What differs between the edited theme and another one, under the same checks. */
export function ComparisonTable({ settings, compared }: { settings: ThemeSettings; compared: ComparedTheme }) {
  const other = compared.settings;
  const [checks, otherChecks] = React.useMemo(() => [checkThemeStates(settings), checkThemeStates(other)], [settings, other]);
  const differences = React.useMemo(() => compareThemeColors(other, settings), [settings, other]);
  const result = (list: typeof checks, mode: (typeof modes)[number]) => `${stateRuleCount}개 중 ${failing(list, mode).length}개`;
  const rows: { label: string; edited: React.ReactNode; other: React.ReactNode; same: boolean }[] = [
    { label: "테마 이름", edited: <code>{settings.name}</code>, other: <code>{other.name}</code>, same: settings.name === other.name },
    ...modes.map((mode) => ({
      label: `${modeNames[mode]} 브랜드 색`, edited: <Color color={settings[mode]} />, other: <Color color={other[mode]} />, same: settings[mode] === other[mode],
    })),
    { label: "모서리", edited: `${settings.radius}px`, other: `${other.radius}px`, same: settings.radius === other.radius },
    {
      label: "화면 밀도",
      edited: `${densityNames[settings.density]} · ${densityText(settings.density)}`,
      other: `${densityNames[other.density]} · ${densityText(other.density)}`,
      same: settings.density === other.density,
    },
    {
      label: "모션",
      edited: motionNames[settings.motion ?? "smooth"],
      other: motionNames[other.motion ?? "smooth"],
      same: (settings.motion ?? "smooth") === (other.motion ?? "smooth"),
    },
    {
      label: "표면 스타일",
      edited: surfaceText(settings),
      other: surfaceText(other),
      same: surfaceText(settings) === surfaceText(other),
    },
    ...modes.map((mode) => ({
      label: `${modeNames[mode]} 대비 미달`, edited: result(checks, mode), other: result(otherChecks, mode),
      same: failing(checks, mode).length === failing(otherChecks, mode).length,
    })),
    ...modes.flatMap((mode) => {
      const [edited, compared] = [chartColors(settings, mode), chartColors(other, mode)];
      const [warnings, otherWarnings] = [chartWarnings(settings, mode), chartWarnings(other, mode)];
      return [
        {
          label: `${modeNames[mode]} 차트 색상`, edited: <ChartColorList colors={edited} />, other: <ChartColorList colors={compared} />,
          same: edited.join() === compared.join(),
        },
        { label: `${modeNames[mode]} 차트 색 경고`, edited: warnings, other: otherWarnings, same: warnings === otherWarnings },
      ];
    }),
  ];
  const changed = rows.filter((row) => !row.same).length;
  return (
    <div className="theme-editor-comparison">
      <p role="status">{changed ? `편집 중인 테마와 ‘${compared.title}’의 ${rows.length}개 항목 중 ${changed}개가 다릅니다.` : `편집 중인 테마와 ‘${compared.title}’의 설정이 같습니다.`}</p>
      <TableContainer label="테마 설정 비교">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">항목</TableHeaderCell>
              <TableHeaderCell scope="col">편집 중</TableHeaderCell>
              <TableHeaderCell scope="col">{compared.title}</TableHeaderCell>
              <TableHeaderCell scope="col">비교</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.label} data-same={row.same}>
                <TableHeaderCell scope="row">{row.label}</TableHeaderCell>
                <TableCell>{row.edited}</TableCell>
                <TableCell>{row.other}</TableCell>
                <TableCell>{row.same ? "같음" : <strong>다름</strong>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {differences.length > 0 && (
        <details>
          <summary>내보낸 CSS에서 달라지는 색 변수 {differences.length}개</summary>
          <TableContainer label="색 변수 비교">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell scope="col">변수</TableHeaderCell>
                  <TableHeaderCell scope="col">테마</TableHeaderCell>
                  <TableHeaderCell scope="col">편집 중</TableHeaderCell>
                  <TableHeaderCell scope="col">{compared.title}</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {differences.map(({ name, mode, from, to }) => (
                  <TableRow key={mode + name}>
                    <TableCell><TokenLink name={name} /></TableCell>
                    <TableCell>{modeNames[mode]}</TableCell>
                    <TableCell><Color color={to} /></TableCell>
                    <TableCell><Color color={from} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </details>
      )}
    </div>
  );
}
