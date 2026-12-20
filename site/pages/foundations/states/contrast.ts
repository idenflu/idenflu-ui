/**
 * Contrast verdicts for component states. The docs site settings read painted colors from real
 * package components and judge them here; site/tests/component-contrast.test.mjs loads this
 * module without a browser, so it has no imports.
 */

/** Text roles need 4.5:1 and boundaries that identify a state need 3:1 (WCAG 1.4.3 and 1.4.11). */
export type ContrastRole = "text" | "boundary";
/** forced and exempt are reported apart, so neither is ever counted as a pass. */
export type ContrastStatus = "pass" | "fail" | "unmeasured" | "exempt" | "forced";
/** sRGB channels in 0–255 and alpha in 0–1. */
export type Rgba = readonly [number, number, number, number];

export const contrastCriteria: Readonly<Record<ContrastRole, number>> = { text: 4.5, boundary: 3 };
export const contrastRoleNames: Readonly<Record<ContrastRole, string>> = { text: "일반 글자", boundary: "의미 있는 경계" };
export const contrastStatusNames: Readonly<Record<ContrastStatus, string>> = {
  pass: "통과",
  fail: "미달",
  unmeasured: "측정 불가",
  exempt: "예외",
  forced: "판정 안 함",
};

const number = String.raw`([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)`;
const alpha = String.raw`(?:\s*[,/]\s*${number}(%?))?`;
const formats: readonly [RegExp, number][] = [
  // Computed rgb() and rgba() use 0–255 channels.
  [new RegExp(String.raw`^rgba?\(\s*${number}\s*[,\s]\s*${number}\s*[,\s]\s*${number}${alpha}\s*\)$`, "i"), 1],
  // color-mix() in srgb computes to color(srgb r g b) with 0–1 channels.
  [new RegExp(String.raw`^color\(\s*srgb\s+${number}\s+${number}\s+${number}${alpha}\s*\)$`, "i"), 255],
];

/**
 * Reads #rgb, #rrggbb, rgb(), rgba() and color(srgb …). Other formats, such as oklch() or
 * system colors, return null and make the pair unmeasurable instead of guessing.
 */
export function parseColor(value: string | null | undefined): Rgba | null {
  const text = (value ?? "").trim();
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(text);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((digit) => digit + digit) : hex[1].match(/../g) ?? [];
    const [r, g, b] = digits.map((pair) => parseInt(pair, 16));
    return [r, g, b, 1];
  }
  for (const [pattern, scale] of formats) {
    const match = pattern.exec(text);
    if (!match) continue;
    const [r, g, b] = match.slice(1, 4).map((channel) => Math.min(255, Math.max(0, Number(channel) * scale)));
    const opacity = match[4] === undefined ? 1 : Number(match[4]) / (match[5] ? 100 : 1);
    return [r, g, b, Math.min(1, Math.max(0, opacity))];
  }
  return null;
}

/** The first color of a computed box-shadow, such as a focus ring. */
export function shadowColor(value: string | null | undefined): Rgba | null {
  const match = /^(rgba?\([^)]*\)|color\([^)]*\))/i.exec((value ?? "").trim());
  return match ? parseColor(match[1]) : null;
}

/**
 * Paints layers listed from the front (the element) to the back (its ancestors). Fully transparent
 * layers are skipped and the first opaque layer ends the stack. An unreadable layer in front of it,
 * or a stack without an opaque layer, returns null.
 */
export function composite(frontToBack: readonly (Rgba | null)[]): Rgba | null {
  const layers: Rgba[] = [];
  for (const layer of frontToBack) {
    if (!layer) return null;
    if (layer[3] <= 0) continue;
    layers.push(layer);
    if (layer[3] >= 1) break;
  }
  const base = layers.pop();
  if (!base || base[3] < 1) return null;
  return layers.reduceRight<Rgba>(
    (under, [r, g, b, a]) => [r * a + under[0] * (1 - a), g * a + under[1] * (1 - a), b * a + under[2] * (1 - a), 1],
    base,
  );
}

const luminance = ([r, g, b]: Rgba) =>
  [r, g, b]
    .map((channel) => channel / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);

/** WCAG contrast of two opaque colors, unrounded. */
export function contrastRatio(first: Rgba, second: Rgba) {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** Two decimals rounded down, so a ratio just under its criterion never reads as reaching it. */
export const formatRatio = (ratio: number) => `${(Math.floor(ratio * 100 + 1e-9) / 100).toFixed(2)}:1`;

export const toHex = ([r, g, b]: Rgba) =>
  `#${[r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("").toUpperCase()}`;

export type ContrastCheck = {
  id: string;
  component: string;
  state: string;
  role: ContrastRole;
  /** What the foreground and background are, such as 글자 and 배경 or 채움 and 트랙. */
  foregroundName: string;
  backgroundName: string;
  foreground: Rgba | null;
  background: Rgba | null;
  /** Why the pair is excluded from the criterion, such as a disabled control. */
  exempt?: string;
};

export type ContrastResult = Omit<ContrastCheck, "foreground" | "background"> & {
  status: ContrastStatus;
  criterion: number;
  ratio: number | null;
  foreground: string | null;
  background: string | null;
  /** An existing settings warning with the same colors that already reports this failure. */
  coveredBy?: string;
};

/**
 * Judges a pair before rounding. A translucent foreground is painted over its background first.
 * Forced colors replace the painted colors with system colors, so nothing is judged there.
 */
export function evaluateContrast(check: ContrastCheck, { forcedColors = false }: { forcedColors?: boolean } = {}): ContrastResult {
  const criterion = contrastCriteria[check.role];
  const background = check.background && check.background[3] >= 1 ? check.background : null;
  const foreground = check.foreground && background ? composite([check.foreground, background]) : null;
  const ratio = foreground && background ? contrastRatio(foreground, background) : null;
  const status: ContrastStatus = forcedColors
    ? "forced"
    : check.exempt
      ? "exempt"
      : ratio === null
        ? "unmeasured"
        : ratio >= criterion
          ? "pass"
          : "fail";
  return {
    ...check,
    status,
    criterion,
    ratio,
    foreground: foreground ? toHex(foreground) : null,
    background: background ? toHex(background) : null,
  };
}

export type ContrastSummary = Record<ContrastStatus, number>;

export function summarizeContrast(results: readonly Pick<ContrastResult, "status">[]): ContrastSummary {
  const summary: ContrastSummary = { pass: 0, fail: 0, unmeasured: 0, exempt: 0, forced: 0 };
  for (const { status } of results) summary[status] += 1;
  return summary;
}

/** A warning the settings already show for a token pair, with its painted colors. */
export type ExistingContrastWarning = { label: string; foreground: string; background: string; criterion: number };

export type ComponentContrastWarning = {
  labels: string[];
  ratio: number;
  criterion: number;
  foreground: string;
  background: string;
};

const pairKey = (foreground: string, background: string) => `${foreground.toLowerCase()}|${background.toLowerCase()}`;

/**
 * Keeps the settings from announcing one color pair twice. A failure whose colors an existing warning
 * already reports at the same or a stricter criterion is marked coveredBy and not announced again,
 * and failures that share colors and criterion are announced as one item.
 */
export function reviewComponentContrast(results: readonly ContrastResult[], existing: readonly ExistingContrastWarning[]) {
  // The strictest warning for a pair decides what it covers.
  const reported = new Map<string, ExistingContrastWarning>();
  for (const warning of existing) {
    const key = pairKey(warning.foreground, warning.background);
    const current = reported.get(key);
    if (!current || warning.criterion > current.criterion) reported.set(key, warning);
  }
  const warnings = new Map<string, ComponentContrastWarning>();
  const reviewed = results.map((result) => {
    if (result.status !== "fail" || !result.foreground || !result.background || result.ratio === null) return result;
    const key = pairKey(result.foreground, result.background);
    const covering = reported.get(key);
    if (covering && covering.criterion >= result.criterion) return { ...result, coveredBy: covering.label };
    const label = `${result.component} ${result.state}`;
    const shared = warnings.get(`${key}|${result.criterion}`);
    if (shared) shared.labels.push(label);
    else warnings.set(`${key}|${result.criterion}`, { labels: [label], ratio: result.ratio, criterion: result.criterion, foreground: result.foreground, background: result.background });
    return result;
  });
  return { results: reviewed, warnings: [...warnings.values()] };
}
