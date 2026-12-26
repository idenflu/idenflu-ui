import type { ThemeMode, ThemeSettings } from "./settings";

/**
 * The four series colors of the charts in each theme. Settings keep only the colors a reader
 * changed, so an unedited theme exports nothing for charts and follows the package's defaults.
 */
export const chartVariables = [
  "--ids-chart-series-1", "--ids-chart-series-2", "--ids-chart-series-3", "--ids-chart-series-4",
] as const;
export type ChartVariable = (typeof chartVariables)[number];
export type ChartSettings = Readonly<Partial<Record<ThemeMode, Readonly<Partial<Record<ChartVariable, string>>>>>>;

const palette = (...colors: [string, string, string, string]) =>
  Object.fromEntries(chartVariables.map((variable, index) => [variable, colors[index]])) as Record<ChartVariable, string>;
/** What chart.css falls back to. The variables have no value of their own, so tokens.json does not list them; theme-editor-chart.test.mjs compares these with chart.css. */
export const chartDefaults: Readonly<Record<ThemeMode, Readonly<Record<ChartVariable, string>>>> = {
  light: palette("#438af5", "#008466", "#e46920", "#9551bd"),
  dark: palette("#7fabee", "#10c37b", "#f4750b", "#b95ef2"),
};

export const chartNumber = (variable: ChartVariable) => chartVariables.indexOf(variable) + 1;
export const chartColor = (settings: ThemeSettings, mode: ThemeMode, variable: ChartVariable) =>
  settings.chart?.[mode]?.[variable] ?? chartDefaults[mode][variable];

/** Settings in one order and without the defaults, so equal themes export equal files. */
export function chartSettings(colorOf: (mode: ThemeMode, variable: ChartVariable) => string | undefined): ChartSettings | undefined {
  const modes = (["light", "dark"] as const).flatMap((mode) => {
    const changed = chartVariables.flatMap((variable) => {
      const color = colorOf(mode, variable);
      return color === undefined || color === chartDefaults[mode][variable] ? [] : [[variable, color] as const];
    });
    return changed.length ? [[mode, Object.fromEntries(changed)] as const] : [];
  });
  return modes.length ? Object.fromEntries(modes) : undefined;
}

/** The chart settings after a change in one theme. A color left undefined goes back to the default. */
export const changeChart = (
  settings: ThemeSettings, mode: ThemeMode, changes: Partial<Record<ChartVariable, string | undefined>>,
): ChartSettings | undefined =>
  chartSettings((at, variable) => (at === mode && variable in changes ? changes[variable] : settings.chart?.[at]?.[variable]));
