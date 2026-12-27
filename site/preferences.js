(() => {
  "use strict";
  if (window.IdenfluPreferences) return;

  const storageKey = "idenflu-ui-preferences-v1";
  const defaultsVersion = 3;
  const root = document.documentElement;
  const defaults = Object.freeze({ fontSize: 14, lineHeight: 22, spacing: 100, controlHeight: 36, radius: 0, fontFamily: "pretendard", codeHighlight: "default" });
  const displayOptions = { motion: ["none", "quick", "smooth"], surfaceStyle: ["flat", "outline", "shadow"], shadowStrength: ["weak", "medium", "strong"] };
  const validDisplay = (partial, key) => own(partial, key) && displayOptions[key].includes(partial[key]);
  const validHighlight = value => ["default", "subtle", "vivid", false].includes(value);
  const fonts = Object.freeze([
    Object.freeze({ value: "pretendard", label: "Pretendard", family: '"Pretendard Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }),
    Object.freeze({ value: "wanted-sans", label: "Wanted Sans", family: '"Wanted Sans Variable", "Pretendard Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }),
  ]);
  const font = (value) => fonts.find(item => item.value === value);
  const ranges = Object.freeze({
    fontSize: Object.freeze({ min: 12, max: 18, step: 1 }),
    lineHeight: Object.freeze({ min: 18, max: 32, step: 1 }),
    spacing: Object.freeze({ min: 75, max: 150, step: 5 }),
    controlHeight: Object.freeze({ min: 32, max: 48, step: 2 }),
    radius: Object.freeze({ min: 0, max: 12, step: 1 }),
  });
  const properties = {
    fontSize: "--ids-font-size-base",
    lineHeight: "--ids-line-height-base",
    badgeFontSize: "--ids-badge-base-font-size",
    badgeLineHeight: "--ids-badge-base-line-height",
    spacing: "--ids-space-unit",
    controlHeight: "--ids-control-base-height",
    // Every package control reads the single public radius token.
    radius: "--ids-control-radius",
    fontFamily: "--ids-font-family-body",
  };
  const keys = Object.keys(ranges);
  // The package densityPresets in the units of this engine; tests/preferences.test.mjs compares them.
  // A density is these two values and nothing else, so it needs no record of its own.
  const densities = Object.freeze({
    compact: Object.freeze({ controlHeight: 32, spacing: 75 }),
    default: Object.freeze({ controlHeight: 36, spacing: 100 }),
    comfortable: Object.freeze({ controlHeight: 40, spacing: 125 }),
  });
  const colorTokens = Object.freeze(["primary", "text", "text-secondary", "surface", "border", "primary-control", "canvas", "danger", "success", "warning", "info"].map(name => `--ids-${name}`));
  const themes = ["light", "dark"];
  const appliedColors = new Set();
  const forcedColors = window.matchMedia?.("(forced-colors: active)");
  const color = (value) => typeof value === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);
  const expandColor = (value) => (value.length === 4 ? "#" + [...value.slice(1)].map(char => char + char).join("") : value).toLowerCase();
  const numeric = (value) => typeof value === "number" && Number.isFinite(value);
  const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  let values = { ...defaults };

  const minControlHeight = (fontSize) => Math.ceil((fontSize + 18) / 2) * 2;
  function normalize(partial, base = defaults) {
    const next = { ...base };
    const colors = {};
    themes.forEach((theme) => {
      const overrides = { ...base.colors?.[theme] };
      const incoming = object(partial) && own(partial, "colors") && object(partial.colors) && own(partial.colors, theme) ? partial.colors[theme] : null;
      if (object(incoming)) colorTokens.forEach((token) => {
        if (!own(incoming, token)) return;
        if (color(incoming[token])) overrides[token] = expandColor(incoming[token]);
        else if (incoming[token] === null) delete overrides[token];
      });
      if (Object.keys(overrides).length) colors[theme] = overrides;
    });
    if (Object.keys(colors).length) next.colors = colors;
    else delete next.colors;
    if (object(partial)) {
      for (const key of Object.keys(displayOptions)) if (validDisplay(partial, key)) next[key] = partial[key];
      if (own(partial, "fontFamily") && font(partial.fontFamily)) next.fontFamily = partial.fontFamily;
      if (own(partial, "codeHighlight") && validHighlight(partial.codeHighlight)) next.codeHighlight = partial.codeHighlight;
      keys.forEach((key) => {
        if (!own(partial, key) || !numeric(partial[key])) return;
        const { min, max, step } = ranges[key];
        const bounded = Math.max(min, Math.min(max, partial[key]));
        next[key] = min + Math.round((bounded - min) / step) * step;
      });
    }
    next.lineHeight = Math.max(next.lineHeight, next.fontSize + 4);
    next.controlHeight = Math.max(next.controlHeight, minControlHeight(next.fontSize));
    return next;
  }

  function cssValues() {
    return [
      ...keys.map((key) => [properties[key], `${key === "spacing" ? Number((4 * values.spacing / 100).toFixed(2)) : values[key]}px`]),
      [properties.badgeFontSize, `${values.fontSize}px`],
      [properties.badgeLineHeight, `${values.lineHeight}px`],
      [properties.fontFamily, font(values.fontFamily).family],
    ];
  }
  const channels = (hex) => expandColor(hex).slice(1).match(/../g).map(value => parseInt(value, 16));
  function contrastRatio(foreground, background) {
    if (!color(foreground) || !color(background)) return null;
    const luminance = (hex) => channels(hex).map(channel => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    const first = luminance(foreground), second = luminance(background);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  }
  function blendColor(from, to, amount) {
    const target = channels(to);
    return "#" + channels(from).map((channel, index) => Math.round(channel + (target[index] - channel) * amount).toString(16).padStart(2, "0")).join("");
  }
  function readableColor(preferred, backgrounds) {
    if (backgrounds.every(background => contrastRatio(preferred, background) >= 4.5)) return preferred;
    const target = ["#000000", "#ffffff"].sort((a, b) => Math.min(...backgrounds.map(background => contrastRatio(b, background))) - Math.min(...backgrounds.map(background => contrastRatio(a, background))))[0];
    for (let step = 1; step <= 100; step++) {
      const candidate = blendColor(preferred, target, step / 100);
      if (backgrounds.every(background => contrastRatio(candidate, background) >= 4.5)) return candidate;
    }
    return target;
  }
  // Matches the package --ids-canvas so derived status text is measured against the rendered page.
  const themeCanvas = (theme, overrides) => overrides["--ids-canvas"] || (theme === "dark" ? "#1d1d1d" : "#ffffff");
  // A custom Primary tints the selected surfaces in both themes; the hover is one step stronger.
  // Accent text (Segmented, Tree, the range preview end) stays at 4.5:1 on the page and both tints.
  function primarySelection(theme, overrides) {
    const canvas = themeCanvas(theme, overrides), primary = overrides["--ids-primary"];
    const selected = blendColor(canvas, primary, 0.14), selectedHover = blendColor(canvas, primary, 0.22);
    return { selected, selectedHover, accent: readableColor(primary, [canvas, selected, selectedHover]) };
  }
  // Check and minus marks, switch thumbs and selected date numbers sit on the Primary fill.
  // The hover fill moves away from that foreground, as the Button fills do.
  function onFill(background) {
    const foreground = contrastRatio("#ffffff", background) >= contrastRatio("#000000", background) ? "#ffffff" : "#000000";
    return { foreground, hover: blendColor(background, foreground === "#ffffff" ? "#000000" : "#ffffff", 0.12) };
  }
  // The package Neutral steps (colors.css) and the field boundary steps shared.css uses on the
  // default canvas. Fields fill with --ids-surface-raised, which follows a custom Canvas here.
  const neutralSteps = Object.freeze([
    [50, "#f5f5f5"], [100, "#e8e8e8"], [150, "#dcdcdc"], [200, "#cfcfcf"], [250, "#c3c3c3"],
    [300, "#b7b7b7"], [350, "#ababab"], [400, "#9f9f9f"], [450, "#939393"], [500, "#888888"],
    [550, "#797979"], [600, "#6b6b6b"], [650, "#5d5d5d"], [700, "#4f4f4f"], [750, "#424242"],
    [800, "#353535"], [850, "#292929"], [900, "#1d1d1d"], [950, "#121212"],
  ]);
  const fieldBoundarySteps = Object.freeze({ light: { border: 450, hover: 600 }, dark: { border: 550, hover: 400 } });
  // A custom Canvas can leave the default field boundary under 3:1. Only then the boundary moves
  // along the Neutral steps, away from the canvas, to the first step that reaches 3:1 before rounding,
  // and hover keeps its distance one group further. The default canvas keeps the package steps.
  function fieldBoundary(theme, overrides) {
    const canvas = themeCanvas(theme, overrides);
    const steps = fieldBoundarySteps[theme];
    const index = step => neutralSteps.findIndex(([value]) => value === step);
    const ratio = position => contrastRatio(neutralSteps[position][1], canvas);
    let border = index(steps.border);
    const hoverDistance = Math.abs(index(steps.hover) - border);
    if (!overrides["--ids-canvas"]) return {};
    // A light Canvas in a dark theme (or vice versa) can pass at rest but fail on hover.
    if (ratio(border) >= 3 && ratio(index(steps.hover)) >= 3) return {};
    // Darker on a light canvas, lighter on a dark one.
    const direction = contrastRatio("#000000", canvas) >= contrastRatio("#ffffff", canvas) ? 1 : -1;
    const last = direction > 0 ? neutralSteps.length - 1 : 0;
    while (border !== last && ratio(border) < 3) border += direction;
    const hover = Math.min(neutralSteps.length - 1, Math.max(0, border + direction * hoverDistance));
    return { border: neutralSteps[border][0], hover: neutralSteps[hover][0] };
  }
  // Only public --ids-* variables leave this function, so the screen and the copied CSS need no
  // component selectors. The package reads each one with its own default.
  function colorValues(theme) {
    const overrides = values.colors?.[theme] || {};
    const canvas = themeCanvas(theme, overrides);
    const result = new Map(Object.entries(overrides));
    const chosen = role => overrides[`--ids-${role}`];
    const mix = (token, amount, target) => `color-mix(in srgb, var(${token}) ${amount}%, ${target})`;
    const put = (token, value) => result.set(token, value);
    // A solid control fill with its hover and pressed steps; returns the readable label color.
    const filled = (token, background) => {
      const foreground = contrastRatio("#ffffff", background) >= contrastRatio("#000000", background) ? "#ffffff" : "#000000";
      // Move interaction backgrounds away from their text color to retain contrast in every state.
      const target = foreground === "#ffffff" ? "#000000" : "#ffffff";
      put(token, background);
      put(`${token}-hover`, blendColor(background, target, 0.12));
      put(`${token}-pressed`, blendColor(background, target, 0.24));
      return foreground;
    };
    // The pale surface of a status Badge or read-only Chip, with text readable on it and on the page.
    const statusTint = role => {
      const surface = blendColor(canvas, chosen(role), 0.12);
      const text = readableColor(chosen(role), [canvas, surface]);
      put(`--ids-${role}-tint`, surface);
      put(`--ids-${role}-tint-text`, text);
      return text;
    };
    if (chosen("primary")) {
      put("--ids-primary-hover", mix("--ids-primary", 85, "var(--ids-text)"));
      put("--ids-primary-pressed", mix("--ids-primary", 70, "var(--ids-text)"));
      // Every package control draws keyboard focus with --ids-focus, so it follows a custom Primary in each theme.
      put("--ids-focus", "var(--ids-primary)");
      const selection = primarySelection(theme, overrides);
      put("--ids-surface-selected", selection.selected);
      put("--ids-surface-selected-hover", selection.selectedHover);
      put("--ids-text-accent", selection.accent);
      put("--ids-primary-tint", selection.selected);
      put("--ids-primary-tint-text", "var(--ids-text-accent)");
      // Checkbox, Switch and selected dates draw on the Primary fill, not Control Primary.
      const fill = onFill(chosen("primary"));
      put("--ids-selection-checked-mark", fill.foreground);
      put("--ids-date-picker-selected-text", fill.foreground);
      put("--ids-date-picker-selected-bg-hover", fill.hover);
    }
    // Filled primary Buttons use Control Primary, or Primary while Control Primary follows it.
    const controlBackground = chosen("primary-control") || chosen("primary");
    if (controlBackground) put("--ids-text-on-primary", filled("--ids-primary-control", controlBackground));
    if (chosen("text-secondary")) put("--ids-text-muted", "var(--ids-text-secondary)");
    if (chosen("canvas")) put("--ids-surface-raised", "var(--ids-canvas)");
    // These are the package's default field boundaries, so an app's --ids-field-border(-hover),
    // the DataGrid filter row on --ids-surface and the cell editor keep their own boundaries.
    const boundary = fieldBoundary(theme, overrides);
    if (boundary.border && boundary.border !== fieldBoundarySteps[theme].border) {
      put("--ids-border-field", `var(--ids-color-neutral-${boundary.border})`);
    }
    if (boundary.hover && boundary.hover !== fieldBoundarySteps[theme].hover) {
      put("--ids-border-field-hover", `var(--ids-color-neutral-${boundary.hover})`);
    }
    if (chosen("surface")) {
      put("--ids-surface-hover", mix("--ids-surface", 92, "var(--ids-text)"));
      put("--ids-surface-pressed", mix("--ids-surface", 84, "var(--ids-text)"));
    }
    if (chosen("border")) {
      put("--ids-border-hover", mix("--ids-border", 75, "var(--ids-text)"));
      put("--ids-border-subtle", "var(--ids-border)");
    }
    // Text on solid Badges and Chips: the package on-color of the theme, moved only as far as it must.
    const onColor = theme === "dark" ? "#1d1d1d" : "#ffffff";
    ["primary", "success", "warning", "danger", "info"].forEach((role) => {
      if (chosen(role)) put(`--ids-${role}-fill-text`, readableColor(onColor, [chosen(role)]));
    });
    ["danger", "success", "warning", "info"].forEach((role) => {
      if (chosen(role)) put(`--ids-toast-on-${role}`, readableColor(theme === "dark" ? "#141414" : "#ffffff", [chosen(role)]));
    });
    if (chosen("info")) statusTint("info");
    if (chosen("danger")) {
      const text = statusTint("danger");
      put("--ids-field-error-text", text);
      put("--ids-focus-on-danger", text);
      // A filled danger button has its own background and text contract, independent of status text.
      put("--ids-text-on-danger", filled("--ids-danger-control", readableColor(chosen("danger"), ["#ffffff"])));
    }
    return [...result];
  }
  const themeSelectors = Object.freeze({ light: [":root:not([data-theme])", ':root[data-theme="light"]'], dark: [':root[data-theme="dark"]'] });
  const block = (selector, entries) => `${selector} {\n${entries.map(([property, value]) => `  ${property}: ${value};`).join("\n")}\n}`;
  function applyColors() {
    appliedColors.forEach(property => root.style.removeProperty(property));
    appliedColors.clear();
    if (forcedColors?.matches) return;
    colorValues(root.dataset.theme === "dark" ? "dark" : "light").forEach(([property, value]) => {
      root.style.setProperty(property, value);
      appliedColors.add(property);
    });
  }
  function applyDisplay(settings) {
    // Standalone templates own their root attributes, including during storage events.
    if (window.location && new URLSearchParams(window.location.search).has("template")) return;
    for (const key of Object.keys(displayOptions)) {
      if (settings[key]) root.dataset[key] = settings[key];
      else delete root.dataset[key];
    }
  }
  function apply() {
    applyDisplay(values);
    cssValues().forEach(([property, value]) => root.style.setProperty(property, value));
    applyColors();
  }
  function clear() {
    applyDisplay(defaults);
    Object.values(properties).forEach((property) => root.style.removeProperty(property));
    applyColors();
  }
  function get() { return normalize({}, values); }
  // null once the spacing or control height was adjusted on its own. Large type can hold compact
  // controls above 32px, which is still the compact choice.
  function density() {
    return Object.keys(densities).find(name => values.spacing === densities[name].spacing
      && values.controlHeight === Math.max(densities[name].controlHeight, minControlHeight(values.fontSize))) ?? null;
  }
  function valid(partial) {
    if (!object(partial)) return false;
    if (Object.keys(displayOptions).some(key => validDisplay(partial, key))) return true;
    if (own(partial, "fontFamily") && font(partial.fontFamily)) return true;
    if (own(partial, "codeHighlight") && validHighlight(partial.codeHighlight)) return true;
    if (keys.some(key => own(partial, key) && numeric(partial[key]))) return true;
    return own(partial, "colors") && object(partial.colors) && themes.some(theme => own(partial.colors, theme) && object(partial.colors[theme]) && colorTokens.some(token => own(partial.colors[theme], token) && (color(partial.colors[theme][token]) || partial.colors[theme][token] === null)));
  }
  function announce(reason, saved) {
    document.dispatchEvent(new CustomEvent("preferenceschange", { detail: { values: get(), saved, reason } }));
  }
  // Migrate unprefixed color keys on read without rewriting storage or exposing aliases.
  // A valid value under the new key wins; an unusable one falls back to the old key.
  function migrateColors(record) {
    if (!object(record) || !own(record, "colors") || !object(record.colors)) return record;
    const colors = { ...record.colors };
    themes.forEach((theme) => {
      if (!own(colors, theme) || !object(colors[theme])) return;
      const saved = { ...colors[theme] };
      colorTokens.forEach((token) => {
        const previous = token.replace("--ids-", "--");
        if (own(saved, token) && color(saved[token])) return;
        if (own(saved, previous) && color(saved[previous])) saved[token] = saved[previous];
      });
      colors[theme] = saved;
    });
    return { ...record, colors };
  }
  function parse(raw) {
    try {
      const parsed = migrateColors(JSON.parse(raw));
      if (!valid(parsed)) return null;
      // Older snapshots stored the complete default size even when only colors changed.
      const previousDefaults = keys.every(key => !own(parsed, key) || parsed[key] === (key === 'controlHeight' ? 38 : defaults[key]));
      if (parsed.defaultsVersion === undefined && parsed.controlHeight === 38 && previousDefaults) parsed.controlHeight = defaults.controlHeight;
      // Subtle was the code highlight default before version 3 and was saved with every change.
      if (!(parsed.defaultsVersion >= 3) && parsed.codeHighlight === "subtle") parsed.codeHighlight = defaults.codeHighlight;
      return normalize(parsed);
    } catch { return null; }
  }
  function set(partial) {
    if (!valid(partial)) return get();
    const chosen = density();
    values = normalize(partial, values);
    // Smaller type gives a density back the height that larger type had raised.
    if (chosen && !own(partial, "controlHeight") && !own(partial, "spacing")) values = normalize(densities[chosen], values);
    apply();
    let saved = false;
    try { localStorage.setItem(storageKey, JSON.stringify({ ...values, defaultsVersion })); saved = true; } catch { /* Keep this page usable without persistent storage. */ }
    announce("set", saved);
    return get();
  }
  function setDensity(name) {
    return own(densities, name) ? set(densities[name]) : get();
  }
  function reset() {
    values = { ...defaults };
    clear();
    let saved = false;
    try { localStorage.removeItem(storageKey); saved = true; } catch { /* The current page still returns to the defaults. */ }
    announce("reset", saved);
    return get();
  }
  function cssText() {
    const attrs = [
      values.motion && `data-motion="${values.motion}"`,
      values.surfaceStyle && `data-surface-style="${values.surfaceStyle}"`,
      values.shadowStrength && `data-shadow-strength="${values.shadowStrength}"`,
    ].filter(Boolean);
    return [attrs.length && `/* <html ${attrs.join(" ")}> */`, block(":root", cssValues()), ...themes.map(theme => {
      const entries = colorValues(theme);
      return entries.length ? block(themeSelectors[theme].join(",\n"), entries) : "";
    })].filter(Boolean).join("\n\n");
  }

  window.IdenfluPreferences = Object.freeze({ get, set, reset, density, setDensity, cssText, defaults, densities, ranges, fonts, contrastRatio });
  let stored = null;
  try { stored = parse(localStorage.getItem(storageKey)); } catch { /* Use defaults when reading storage is blocked. */ }
  if (stored) { values = stored; apply(); }
  announce("load", Boolean(stored));
  new MutationObserver(applyColors).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  forcedColors?.addEventListener("change", applyColors);

  window.addEventListener("storage", (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    const storedValues = event.key === storageKey ? parse(event.newValue) : null;
    values = storedValues || { ...defaults };
    if (storedValues) apply(); else clear();
    announce("storage", Boolean(storedValues));
  });
})();
