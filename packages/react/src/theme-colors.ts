// The preference editor runs before the site loads. Its copy output and this build-only
// calculation are compared in the browser so the package never depends on the site.
type Colors = Record<string, string>;
const white = "#ffffff", black = "#000000";
const channels = (color: string) => {
  const rgb = color.length === 4 ? [...color.slice(1)].map(c => c + c) : color.slice(1).match(/../g)!;
  return rgb.map(c => parseInt(c, 16));
};
function blend(from: string, to: string, amount: number) {
  const end = channels(to);
  return "#" + channels(from).map((start, i) =>
    Math.round(start + (end[i] - start) * amount).toString(16).padStart(2, "0")).join("");
}

function luminance(hex: string) {
  return channels(hex).reduce((sum, n, i) => {
    const c = n / 255;
    const linear = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126, 0.7152, 0.0722][i];
  }, 0);
}

export function contrast(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function readable(preferred: string, ...surfaces: string[]) {
  const worst = (color: string) => Math.min(...surfaces.map(surface => contrast(color, surface)));
  const end = worst(black) >= worst(white) ? black : white;
  for (let step = 0; step < 100; step++) {
    const color = blend(preferred, end, step / 100);
    if (worst(color) >= 4.5) return color;
  }
  return end;
}

// Mirror the package's dark Button fallbacks for brand exports and contrast checks.
export const darkPrimaryButton = {
  "--ids-primary-control": "#1f6feb",
  "--ids-primary-control-hover": "#175fce",
  "--ids-primary-control-pressed": "#154fa9",
  "--ids-text-on-primary": white,
};

export function deriveColors(mode: "light" | "dark", input: Colors, defaults: Colors): Colors {
  const out: Colors = {};
  const canvas = input["--ids-canvas"] ?? defaults["--ids-canvas"];
  const primary = input["--ids-primary"];
  const solid = (role: string, background: string) => {
    const light = contrast(white, background) >= contrast(black, background);
    const token = "--ids-" + role + "-control";
    out[token] = background;
    out[token + "-hover"] = blend(background, light ? black : white, 0.12);
    out[token + "-pressed"] = blend(background, light ? black : white, 0.24);
    out["--ids-text-on-" + role] = light ? white : black;
  };
  if (primary) {
    // The editor exports Primary even when only the density or radius has changed.
    // Preserve the dark palette's two selection fills in that case.
    const darkDefault = mode === "dark" && primary.toLowerCase() === defaults["--ids-primary"].toLowerCase()
      && canvas.toLowerCase() === defaults["--ids-canvas"].toLowerCase();
    const selected = input["--ids-surface-selected"] ??
      (darkDefault ? defaults["--ids-surface-selected"] : blend(canvas, primary, 0.14));
    const hover = input["--ids-surface-selected-hover"] ??
      (darkDefault ? defaults["--ids-surface-selected-hover"] : blend(canvas, primary, 0.22));
    out["--ids-surface-selected"] = selected;
    out["--ids-surface-selected-hover"] = hover;
    out["--ids-text-accent"] = readable(primary, canvas, selected, hover);
    out["--ids-focus"] = primary;
    out["--ids-border-accent"] = primary;
    out["--ids-primary-hover"] = "color-mix(in srgb, var(--ids-primary) 85%, var(--ids-text))";
    out["--ids-primary-pressed"] = "color-mix(in srgb, var(--ids-primary) 70%, var(--ids-text))";
    out["--ids-primary-tint"] = selected;
    out["--ids-primary-tint-text"] = "var(--ids-text-accent)";
    const light = contrast(white, primary) >= contrast(black, primary);
    out["--ids-selection-checked-mark"] = out["--ids-date-picker-selected-text"] = light ? white : black;
    out["--ids-date-picker-selected-bg-hover"] = blend(primary, light ? black : white, 0.12);
  }
  const control = input["--ids-primary-control"] ?? primary;
  if (mode === "dark" && !input["--ids-primary-control"] && primary?.toLowerCase() === defaults["--ids-primary"].toLowerCase()) {
    Object.assign(out, darkPrimaryButton);
  } else if (control) solid("primary", control);
  if (input["--ids-text-secondary"]) out["--ids-text-muted"] = "var(--ids-text-secondary)";
  if (input["--ids-surface"]) {
    out["--ids-surface-hover"] = "color-mix(in srgb, var(--ids-surface) 92%, var(--ids-text))";
    out["--ids-surface-pressed"] = "color-mix(in srgb, var(--ids-surface) 84%, var(--ids-text))";
  }
  if (input["--ids-border"]) {
    out["--ids-border-hover"] = "color-mix(in srgb, var(--ids-border) 75%, var(--ids-text))";
    out["--ids-border-subtle"] = "var(--ids-border)";
  }
  if (input["--ids-canvas"]) {
    out["--ids-surface-raised"] = canvas;
    const neutral = (step: number) => defaults["--ids-color-neutral-" + step];
    const border = mode === "light" ? 450 : 550;
    const hover = mode === "light" ? 600 : 400;
    if (contrast(neutral(border), canvas) < 3 || contrast(neutral(hover), canvas) < 3) {
      const delta = contrast(black, canvas) >= contrast(white, canvas) ? 50 : -50;
      let step = border;
      while (contrast(neutral(step), canvas) < 3 && neutral(step + delta)) step += delta;
      out["--ids-border-field"] = neutral(step);
      out["--ids-border-field-hover"] = neutral(Math.max(50, Math.min(950, step + delta * 3)));
    }
  }
  for (const role of ["primary", "success", "warning", "info", "danger"]) {
    const token = "--ids-" + role;
    const color = input[token];
    if (!color) continue;
    out[token + "-fill-text"] = readable(mode === "dark" ? "#1d1d1d" : white, color);
    if (role !== "primary") {
      out["--ids-toast-on-" + role] = readable(mode === "dark" ? "#141414" : white, color);
      if (role !== "info") out[token + "-graphic"] = color;
      if (mode === "light") out[token + "-dark"] = readable(color, canvas, input[token + "-lightest"] ?? defaults[token + "-lightest"]);
    }
    if (role === "info" || role === "danger") {
      const tint = blend(canvas, color, 0.12);
      out[token + "-tint"] = tint;
      out[token + "-tint-text"] = readable(color, canvas, tint);
    }
    if (role === "danger") {
      out["--ids-field-error-text"] = out["--ids-focus-on-danger"] = out[token + "-tint-text"];
      solid("danger", input["--ids-danger-control"] ?? readable(color, white));
    }
  }
  if (input["--ids-danger-control"] && !input["--ids-danger"]) solid("danger", input["--ids-danger-control"]);
  return out;
}
