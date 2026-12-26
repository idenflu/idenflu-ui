import { contrastCriteria, contrastRatio, parseColor, type Rgba } from "../pages/foundations/states/contrast";
import { chartColor, chartNumber, chartVariables, type ChartVariable } from "./chart-palette";
import type { ThemeMode, ThemeSettings } from "./settings";
import { paintedColor, themeValues, toward } from "./states";

/**
 * Checks of the chart colors, apart from the brand states in states.ts: a bar or a line needs 3:1
 * against what it lies on, and two series of one color cannot be told apart by color.
 */
export type ChartCheck = {
  variable: ChartVariable;
  /** 1 to 4, as the page names the series. */
  number: number;
  color: string;
  edited: boolean;
  /** Contrast with a card (surface-raised) and with the page (canvas). */
  card: number;
  canvas: number;
  passed: boolean;
  /** Numbers of the other series with the same color. */
  same: number[];
};
export const chartCriterion = contrastCriteria.boundary;

const surfaces = (settings: ThemeSettings, mode: ThemeMode) => {
  const values = themeValues(settings, mode);
  return { card: paintedColor(values, "--ids-surface-raised"), canvas: paintedColor(values, "--ids-canvas") };
};
const ratios = (color: string, under: { card: Rgba; canvas: Rgba }) => {
  const painted = parseColor(color)!;
  return { card: contrastRatio(painted, under.card), canvas: contrastRatio(painted, under.canvas) };
};
const passes = ({ card, canvas }: { card: number; canvas: number }) => Math.min(card, canvas) >= chartCriterion;

export function checkChartColors(settings: ThemeSettings, mode: ThemeMode): ChartCheck[] {
  const under = surfaces(settings, mode);
  const colors = chartVariables.map((variable) => chartColor(settings, mode, variable));
  return chartVariables.map((variable, index) => {
    const color = colors[index], measured = ratios(color, under);
    return {
      variable, color, ...measured,
      number: chartNumber(variable),
      edited: settings.chart?.[mode]?.[variable] !== undefined,
      passed: passes(measured),
      same: colors.flatMap((other, at) => (at !== index && other === color ? [at + 1] : [])),
    };
  });
}

/** How many of the four colors need a look. */
export const chartWarningCount = (checks: readonly ChartCheck[]) =>
  checks.filter((check) => !check.passed || check.same.length > 0).length;

/** The nearest shade that reaches 3:1 on both surfaces, found in 1% steps like the brand color. */
export function suggestChartColor(settings: ThemeSettings, mode: ThemeMode, color: string): string {
  const under = surfaces(settings, mode);
  for (const end of mode === "light" ? [0, 255] : [255, 0]) {
    for (let step = 0; step <= 100; step++) {
      const next = toward(color, end, step / 100);
      if (passes(ratios(next, under))) return next;
    }
  }
  return color;
}
