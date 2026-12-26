import * as React from "react";
import { Button } from "@idenflu/idf-ui-react";
import { formatRatio } from "../pages/foundations/states/contrast";
import { chartWarningCount, checkChartColors, suggestChartColor, type ChartCheck } from "./chart-checks";
import { changeChart, chartVariables, type ChartSettings } from "./chart-palette";
import { ChartPreview, chartSeries } from "./chart-preview";
import { ColorField, focusColorField } from "./color-field";
import { modeNames, modes } from "./labels";
import type { ThemeMode, ThemeSettings } from "./settings";
import { setThemeSettings } from "./store";

/** One line for the settings column. Unchanged colors are named so, apart from the brand checks. */
export function chartSummary(settings: ThemeSettings, mode: ThemeMode) {
  const checks = checkChartColors(settings, mode);
  const edited = checks.filter((check) => check.edited).length, warnings = chartWarningCount(checks);
  return `${modeNames[mode]}: ${edited ? `${edited}개 변경` : "패키지 기본색"}${warnings ? ` · 확인할 색 ${warnings}개` : ""}`;
}

const numbers = (list: readonly number[]) => list.map((number) => `${number}번`).join(", ");

function resultText(checks: readonly ChartCheck[]) {
  const low = checks.filter((check) => !check.passed);
  // Each group of equal colors once, under its first number.
  const equal = checks.filter((check) => check.same.length && check.number < Math.min(...check.same));
  return [
    low.length ? `${numbers(low.map((check) => check.number))} 색의 대비가 3:1보다 낮습니다.` : "네 색 모두 카드와 페이지 배경에서 3:1 이상입니다.",
    ...equal.map((check) => `${numbers([check.number, ...check.same])} 색이 같아 색으로 구분할 수 없습니다.`),
  ].join(" ");
}

function SeriesColor({ settings, mode, check }: { settings: ThemeSettings; mode: ThemeMode; check: ChartCheck }) {
  const caption = `${check.number} · ${chartSeries[check.number - 1].label}`;
  const set = (color?: string) => setThemeSettings({ chart: changeChart(settings, mode, { [check.variable]: color }) });
  const suggested = check.passed ? check.color : suggestChartColor(settings, mode, check.color);
  // Both buttons go away once pressed, so the field they belong to takes the focus.
  const apply = (color?: string) => (event: React.MouseEvent) => {
    set(color);
    focusColorField(event.currentTarget);
  };
  return (
    <li data-chart-color={check.number} data-passed={check.passed}>
      <ColorField
        label={`${modeNames[mode]} 차트 ${caption}`}
        caption={caption}
        value={check.color}
        onChange={set}
        action={
          <div className="theme-editor-chart-result">
            <p>
              {check.passed ? "대비" : <strong>대비 미달</strong>} 카드 {formatRatio(check.card)} · 배경 {formatRatio(check.canvas)}
            </p>
            {check.same.length > 0 && <p><strong>{numbers(check.same)} 색과 같음</strong></p>}
            {!check.passed && (
              <Button variant="outline" color="secondary" size="sm" aria-label={`${modeNames[mode]} 차트 ${caption} ${suggested} 적용`} onClick={apply(suggested)}>
                {suggested} 적용
              </Button>
            )}
            {check.edited && (
              <Button variant="outline" color="secondary" size="sm" aria-label={`${modeNames[mode]} 차트 ${caption} 기본색으로`} onClick={apply()}>
                기본색으로
              </Button>
            )}
          </div>
        }
      />
    </li>
  );
}

function ModeColors({ settings, mode, compared }: { settings: ThemeSettings; mode: ThemeMode; compared: ComparedChart | null }) {
  const checks = checkChartColors(settings, mode);
  const colors = settings.chart?.[mode];
  // The colors the last reset removed, offered until this theme has a new edit.
  const [removed, setRemoved] = React.useState<NonNullable<ChartSettings[ThemeMode]>>();
  React.useEffect(() => {
    if (colors) setRemoved(undefined);
  }, [colors]);
  const [round, setRound] = React.useState(0);
  const restore = !colors && removed;
  const name = modeNames[mode];
  return (
    <section className="theme-editor-chart" aria-label={`${name} 차트 색상`}>
      <div className="theme-editor-chart-heading">
        <h3>{name}</h3>
        {(colors || removed) && (
          <Button
            variant="outline"
            color="secondary"
            size="sm"
            onClick={() => {
              if (!restore) setRemoved(colors);
              const changes = Object.fromEntries(chartVariables.map((variable) => [variable, restore ? restore[variable] : undefined]));
              setThemeSettings({ chart: changeChart(settings, mode, changes) });
              setRound(round + 1);
            }}
          >
            {restore ? `${name} 차트 색 되살리기` : `${name} 모두 기본색으로`}
          </Button>
        )}
      </div>
      <p role="status">{resultText(checks)}</p>
      {/* A reset also clears text that never became a color. */}
      <ol key={round} className="theme-editor-chart-colors">
        {checks.map((check) => <SeriesColor key={check.variable} settings={settings} mode={mode} check={check} />)}
      </ol>
      <ChartPreview settings={settings} mode={mode} title={compared ? "편집 중" : undefined} />
      {compared && <ChartPreview settings={compared.settings} mode={mode} title={compared.title} compared />}
    </section>
  );
}

type ComparedChart = { title: string; settings: ThemeSettings };

/** The four series colors of each theme beside charts that use them. Apart from the brand checks. */
export function ChartPanel({ settings, compared, headingRef, headingId }: {
  settings: ThemeSettings;
  compared: ComparedChart | null;
  headingRef: React.Ref<HTMLHeadingElement>;
  headingId: string;
}) {
  return (
    <section className="theme-editor-charts" aria-labelledby={headingId}>
      <h2 id={headingId} ref={headingRef} tabIndex={-1}>차트 색상</h2>
      <p className="site-caption">
        라이트와 다크에서 계열 색을 따로 정합니다. 기본색에서 바꾼 값만 저장하고 내보냅니다.
      </p>
      <p className="site-caption">
        카드와 페이지 배경에 대한 대비가 3:1보다 낮거나 같은 색을 두 번 쓰면 알려드립니다. 비슷한 색은 미리보기에서 직접 구분해 보세요.
      </p>
      <p className="site-caption">
        범례를 가리키거나 Tab 키로 이동하면 해당 계열이 강조됩니다. 누르면 숨기거나 다시 표시합니다.
      </p>
      <div className="theme-editor-state-modes">
        {modes.map((mode) => <ModeColors key={mode} settings={settings} mode={mode} compared={compared} />)}
      </div>
    </section>
  );
}
