/*
 * Current token values measured in the browser. Each token is read through a CSS
 * property of its type on a hidden probe, so the result follows app overrides, the
 * document settings, the theme and the root font size. A value that the property cannot
 * use is reported with a reason instead of the property's fallback.
 *
 * Only types are imported, so other documents and Node tests can reuse the helpers.
 */
import type { ThemeName, TokenCatalogEntry, TokenType } from "./model";

export type MeasureRequest = {
  /** Entry ID, or the entry ID and size for the values of each control size. */
  id: string;
  type: TokenType | null;
  /** The CSS value to compute in each theme: var() of a token, or the expression of a size. */
  css: Record<ThemeName, string>;
};

export type Measurement = {
  /** The value with its unit, as an app would write it in CSS; null when it cannot be computed. */
  text: string | null;
  location: string;
  reason?: string;
};

export const variantMeasureId = (entryId: string, size: string) => `${entryId}:${size}`;

/**
 * Requests for every supported entry and each control size. A size has no public variable, so
 * its tokens.json expression is computed, which follows the same tokens as the control.
 */
export function measureRequests(entries: readonly TokenCatalogEntry[]): MeasureRequest[] {
  return entries.filter(entry => entry.support === "supported").flatMap(entry => entry.sized
    ? entry.sized.variants.map(variant => ({
      id: variantMeasureId(entry.id, variant.size), type: entry.type,
      css: { light: variant.light.css, dark: variant.dark.css },
    }))
    : [{ id: entry.id, type: entry.type, css: { light: `var(${entry.name})`, dark: `var(${entry.name})` } }]);
}

const round = (value: number) => Number(value.toFixed(6));
const hex = (channel: number) => Math.round(Math.min(255, Math.max(0, channel))).toString(16).padStart(2, "0").toUpperCase();

/** A computed color as #RRGGBB, or rgba(r, g, b, a) when it is transparent, like tokens.json. */
export function colorText(computed: string) {
  const srgb = computed.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)(?: \/ ([\d.e+-]+))?\)$/);
  const rgb = computed.match(/^rgba?\((\d+(?:\.\d+)?),? (\d+(?:\.\d+)?),? (\d+(?:\.\d+)?)(?:(?:,| \/) ([\d.]+%?))?\)$/);
  let channels: number[], alpha = 1;
  if (srgb) {
    channels = srgb.slice(1, 4).map(value => Number(value) * 255);
    if (srgb[4] !== undefined) alpha = Number(srgb[4]);
  } else if (rgb) {
    channels = rgb.slice(1, 4).map(Number);
    if (rgb[4] !== undefined) alpha = rgb[4].endsWith("%") ? parseFloat(rgb[4]) / 100 : Number(rgb[4]);
  } else return null;
  if (alpha >= 1) return `#${channels.map(hex).join("")}`;
  return `rgba(${channels.map(channel => Math.round(channel)).join(", ")}, ${round(Number(alpha.toFixed(3)))})`;
}

/** The first computed time of a list such as 0.12s, in milliseconds. */
export function durationMs(computed: string) {
  const [first = ""] = computed.split(",");
  const match = first.trim().match(/^(-?[\d.]+(?:e[+-]?\d+)?)(ms|s)$/);
  if (!match) return null;
  return round(Number(match[1]) * (match[2] === "s" ? 1000 : 1));
}

const pixels = (computed: string) => {
  const match = computed.trim().match(/^(-?[\d.]+(?:e[+-]?\d+)?)px$/);
  return match ? Number(match[1]) : null;
};

/** Holds the value on its probe, so the substituted text can be checked before it is used. */
const probeVariable = "--design-token-value";

/** The property a type is read through, and the value that reads the probe variable. */
export function probeDeclaration(type: TokenType | null): [property: string, value: string] | null {
  const value = `var(${probeVariable})`;
  switch (type) {
    case "color": return ["color", value];
    case "dimension": return ["margin-left", value];
    // Unitless numbers scale a length; 1000 keeps six decimals of a line-height ratio.
    case "number": return ["margin-left", `calc(${value} * 1000px)`];
    case "fontFamily": return ["font-family", value];
    case "duration": return ["transition-duration", value];
    case "easing": return ["transition-timing-function", value];
    case "shadow": return ["box-shadow", value];
    default: return null;
  }
}

/** The computed value of a probe property as text with its unit. */
export function measuredText(type: TokenType | null, computed: string) {
  const value = computed.trim();
  if (!value) return null;
  switch (type) {
    case "color": return colorText(value);
    case "dimension": {
      const px = pixels(value);
      return px === null ? null : `${round(px)}px`;
    }
    case "number": {
      const px = pixels(value);
      return px === null ? null : String(round(px / 1000));
    }
    case "duration": {
      const ms = durationMs(value);
      return ms === null ? null : `${ms}ms`;
    }
    default: return value;
  }
}

const colorChannels = (text: string) => {
  const hexMatch = text.match(/^#([\dA-F]{2})([\dA-F]{2})([\dA-F]{2})$/i);
  if (hexMatch) return [...hexMatch.slice(1).map(pair => parseInt(pair, 16)), 1];
  const rgba = text.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
  return rgba ? rgba.slice(1).map(Number) : null;
};

/**
 * Whether a measured value equals a default, allowing for the rounding of each format.
 * Returns null for lists the browser rewrites, such as font families and shadows.
 */
export function sameAsDefault(type: TokenType | null, defaultValue: unknown, text: string | null) {
  if (text === null || defaultValue === null || defaultValue === undefined) return null;
  if (type === "color" && typeof defaultValue === "string") {
    const [expected, actual] = [colorChannels(defaultValue), colorChannels(text)];
    if (!expected || !actual) return null;
    return expected.every((channel, index) => Math.abs(channel - actual[index]) <= (index === 3 ? 0.01 : 1));
  }
  if ((type === "dimension" || type === "number" || type === "duration") && typeof defaultValue === "number") {
    return Math.abs(parseFloat(text) - defaultValue) <= (type === "number" ? 1e-3 : 0.01);
  }
  if (type === "easing" && typeof defaultValue === "string") return defaultValue === text;
  return null;
}

/** Where a value was read, shown next to the current value. */
const measureLocation = (theme: ThemeName) => theme === "dark" ? '문서 루트 :root[data-theme="dark"]' : "문서 루트 :root";

/**
 * Measure the requests on hidden probes under the document body. All probes are styled
 * before any is read, so the browser computes styles once.
 */
export function measureTokens(doc: Document, requests: readonly MeasureRequest[]) {
  const view = doc.defaultView!;
  const theme: ThemeName = doc.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const location = measureLocation(theme);
  const container = doc.createElement("div");
  container.hidden = true;
  container.setAttribute("aria-hidden", "true");
  container.setAttribute("data-design-token-probes", "");
  const probes = requests.map(request => {
    const probe = doc.createElement("span");
    probe.style.setProperty(probeVariable, request.css[theme]);
    const declaration = probeDeclaration(request.type);
    if (declaration) probe.style.setProperty(declaration[0], declaration[1]);
    container.append(probe);
    return { request, probe, declaration };
  });
  doc.body.append(container);
  const results = new Map<string, Measurement>();
  for (const { request, probe, declaration } of probes) {
    const style = view.getComputedStyle(probe);
    const substituted = style.getPropertyValue(probeVariable).trim();
    if (!substituted) {
      results.set(request.id, { text: null, location, reason: "이 위치에 선언되지 않은 변수입니다." });
      continue;
    }
    if (!declaration) {
      results.set(request.id, { text: null, location, reason: "값의 종류를 알 수 없어 계산하지 않았습니다." });
      continue;
    }
    // An invalid value would compute to the property's fallback, so check the substituted text first.
    const checked = request.type === "number" ? `calc(${substituted} * 1000px)` : substituted;
    if (!view.CSS.supports(declaration[0], checked)) {
      results.set(request.id, { text: null, location, reason: `계산한 값 ${substituted}을(를) ${declaration[0]}에 쓸 수 없습니다.` });
      continue;
    }
    const text = measuredText(request.type, style.getPropertyValue(declaration[0]));
    results.set(request.id, text === null
      ? { text: null, location, reason: "브라우저가 계산한 값을 읽을 수 없습니다." }
      : { text, location });
  }
  container.remove();
  return results;
}
