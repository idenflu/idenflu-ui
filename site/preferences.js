(() => {
  "use strict";
  if (window.IdenfluPreferences) return;

  const storageKey = "idenflu-ui-preferences-v1";
  const defaultsVersion = 3;
  const root = document.documentElement;
  const defaults = Object.freeze({ fontSize: 14, lineHeight: 22, spacing: 100, controlHeight: 36, radius: 0, fontFamily: "pretendard", codeHighlight: "default" });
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
    fontSize: "--font-size-base",
    lineHeight: "--line-height-base",
    badgeFontSize: "--badge-base-font-size",
    badgeLineHeight: "--badge-base-line-height",
    spacing: "--space-unit",
    controlHeight: "--control-base-height",
    // Every package control reads the single public radius token.
    radius: "--control-radius",
    fontFamily: "--font-family-body",
  };
  const keys = Object.keys(ranges);
  const colorTokens = Object.freeze(["--primary", "--text", "--text-secondary", "--surface", "--border", "--primary-control", "--canvas", "--danger", "--success", "--warning", "--info"]);
  const themes = ["light", "dark"];
  const appliedColors = new Set();
  const forcedColors = window.matchMedia?.("(forced-colors: active)");
  const color = (value) => typeof value === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);
  const expandColor = (value) => (value.length === 4 ? "#" + [...value.slice(1)].map(char => char + char).join("") : value).toLowerCase();
  const numeric = (value) => typeof value === "number" && Number.isFinite(value);
  const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  let values = { ...defaults };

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
    next.controlHeight = Math.max(next.controlHeight, Math.ceil((next.fontSize + 18) / 2) * 2);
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
  // Matches the package --canvas so derived status text is measured against the rendered page.
  const themeCanvas = (theme, overrides) => overrides["--canvas"] || (theme === "dark" ? "#1d1d1d" : "#ffffff");
  // A custom Primary tints the selected surfaces in both themes; the hover is one step stronger.
  // Accent text (Segmented, Tree, the range preview end) stays at 4.5:1 on the page and both tints.
  function primarySelection(theme, overrides) {
    const canvas = themeCanvas(theme, overrides), primary = overrides["--primary"];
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
  // default canvas. Fields fill with --surface-raised, which follows a custom Canvas here.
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
    if (!overrides["--canvas"]) return {};
    // A light Canvas in a dark theme (or vice versa) can pass at rest but fail on hover.
    if (ratio(border) >= 3 && ratio(index(steps.hover)) >= 3) return {};
    // Darker on a light canvas, lighter on a dark one.
    const direction = contrastRatio("#000000", canvas) >= contrastRatio("#ffffff", canvas) ? 1 : -1;
    const last = direction > 0 ? neutralSteps.length - 1 : 0;
    while (border !== last && ratio(border) < 3) border += direction;
    const hover = Math.min(neutralSteps.length - 1, Math.max(0, border + direction * hoverDistance));
    return { border: neutralSteps[border][0], hover: neutralSteps[hover][0] };
  }
  function colorValues(theme) {
    const overrides = values.colors?.[theme] || {};
    const defaultCanvas = themeCanvas(theme, {});
    const result = new Map(Object.entries(overrides));
    const mix = (token, amount, target) => `color-mix(in srgb, var(${token}) ${amount}%, ${target})`;
    const put = (token, value) => result.set(token, value);
    if (overrides["--primary"]) {
      put("--primary-hover", mix("--primary", 85, "var(--text)"));
      put("--primary-pressed", mix("--primary", 70, "var(--text)"));
      // Every package control draws keyboard focus with --focus, so it follows a custom Primary in each theme.
      put("--focus", "var(--primary)");
      put("--selection-background", mix("--primary", 20, "var(--canvas)"));
      const selection = primarySelection(theme, overrides);
      put("--surface-selected", selection.selected);
      put("--surface-selected-hover", selection.selectedHover);
      put("--text-accent", selection.accent);
    }
    const buttonColors = (token, background, foregroundToken, focusToken) => {
      const foreground = contrastRatio("#ffffff", background) >= contrastRatio("#000000", background) ? "#ffffff" : "#000000";
      // Move interaction backgrounds away from their text color to retain contrast in every state.
      const target = foreground === "#ffffff" ? "#000000" : "#ffffff";
      put(`${token}-hover`, blendColor(background, target, 0.12));
      put(`${token}-pressed`, blendColor(background, target, 0.24));
      put(foregroundToken, foreground);
      put(focusToken, foreground);
      return foreground;
    };
    // Filled primary Buttons use Control Primary, or Primary while Control Primary follows it.
    const controlBackground = overrides["--primary-control"] || overrides["--primary"];
    if (controlBackground) {
      const foreground = buttonColors("--primary-control", controlBackground, "--text-on-primary", "--focus-on-primary");
      put("--icon-on-primary-filter", foreground === "#ffffff" ? "brightness(0) invert(1)" : "brightness(0)");
    }
    if (overrides["--text-secondary"]) put("--text-muted", "var(--text-secondary)");
    if (overrides["--canvas"]) put("--surface-raised", "var(--canvas)");
    // The boundary is set on the package's internal field steps, so an app's --field-border(-hover),
    // the DataGrid filter row on --surface and the cell editor keep their own boundaries.
    const boundary = fieldBoundary(theme, overrides);
    if (boundary.border && boundary.border !== fieldBoundarySteps[theme].border) {
      put("--_field-border", `var(--color-neutral-${boundary.border})`);
    }
    if (boundary.hover && boundary.hover !== fieldBoundarySteps[theme].hover) {
      put("--_field-border-hover", `var(--color-neutral-${boundary.hover})`);
    }
    if (overrides["--surface"]) {
      put("--surface-hover", mix("--surface", 92, "var(--text)"));
      put("--surface-pressed", mix("--surface", 84, "var(--text)"));
    }
    if (overrides["--border"]) {
      put("--border-hover", mix("--border", 75, "var(--text)"));
      put("--border-subtle", "var(--border)");
    }
    ["danger", "success", "warning", "info"].forEach((role) => {
      if (!overrides[`--${role}`]) return;
      put(`--${role}-surface`, mix(`--${role}`, 12, "var(--canvas)"));
      put(`--toast-on-${role}`, readableColor(theme === "dark" ? "#141414" : "#ffffff", [overrides[`--${role}`]]));
      if (role === "danger") {
        const canvas = overrides["--canvas"] || defaultCanvas;
        const surface = blendColor(canvas, overrides["--danger"], 0.12);
        put("--danger-text", readableColor(overrides["--danger"], [canvas, surface]));
        // A filled danger button has its own background and text contract, independent of status text.
        const background = readableColor(overrides["--danger"], ["#ffffff"]);
        put("--danger-control", background);
        buttonColors("--danger-control", background, "--text-on-danger", "--focus-on-danger-control");
        put("--focus-on-danger", "var(--danger-text)");
      }
    });
    if (Object.keys(overrides).length) {
      const palette = theme === "dark"
        ? { primary: "#7fb3fd", success: "#9acba6", warning: "#e2c27f", danger: "#f2a3a7", text: "#ededed", infoSurface: "#22334b", secondarySurface: "#383838" }
        : { primary: "#1062d3", success: "#2a783c", warning: "#955e02", danger: "#aa2724", text: "#1c1c1c", infoSurface: "#eaf1fc", secondarySurface: "#e4e4e4" };
      const canvas = overrides["--canvas"] || defaultCanvas;
      const text = overrides["--text"] || palette.text;
      // Selected chips use status/link accents, independently of filled button colors.
      ["primary", "success", "warning", "danger"].forEach(role => {
        const background = role === "danger" ? result.get("--danger-text") || palette.danger : overrides[`--${role}`] || palette[role];
        put(`--chip-${role}-selected-text`, readableColor(canvas, [background]));
      });
      const infoSurface = overrides["--info"] ? blendColor(canvas, overrides["--info"], 0.12) : palette.infoSurface;
      put("--chip-neutral-selected-text", readableColor(overrides["--primary"] || palette.primary, [infoSurface]));
      const secondarySurface = overrides["--surface"] ? blendColor(overrides["--surface"], text, 0.16) : palette.secondarySurface;
      put("--chip-secondary-selected-text", readableColor(text, [secondarySurface]));
    }
    return [...result];
  }
  // Package Buttons read the public --button-bg* and --button-text tokens.
  // Scope them to the public Button classes so badges, chips and toasts keep the shared foreground.
  // A customized Danger also routes its readable --danger-text to the danger Badge and field errors,
  // and gives the filled danger Badge an on-color readable on that Danger. A customized Primary tints
  // the primary Badge with the selected surface its accent text is readable on, and a customized Info
  // does the same for the info Badge, so each Badge keeps its own role. Read-only status Chips
  // (span.idsChip-soft, .idsChip-fill) get the same surfaces through their public --chip-* hooks.
  function componentRules(theme) {
    const overrides = values.colors?.[theme] || {};
    const derived = new Map(colorValues(theme));
    // The package --text-on-color of each theme; filled badges move it only as far as they must.
    const onColor = theme === "dark" ? "#1d1d1d" : "#ffffff";
    const rule = (color, background, token, foreground) => [`.idsButton-default.idsButton-${color}`, [
      ["--button-bg", background],
      ["--button-bg-hover", derived.get(`${token}-hover`)],
      ["--button-bg-pressed", derived.get(`${token}-pressed`)],
      ["--button-text", derived.get(foreground)],
    ]];
    const rules = [];
    // Read-only Chips are spans; selectable and closable chips keep the package states.
    const displayChip = "span.idsChip-root:not(.idsChip-closable)";
    const primary = overrides["--primary-control"] || overrides["--primary"];
    if (primary) rules.push(rule("primary", primary, "--primary-control", "--text-on-primary"));
    if (overrides["--primary"]) {
      // Checkbox, Radio and Switch draw their checked state with Primary, not Control Primary.
      const fill = onFill(overrides["--primary"]);
      rules.push([".idsSelection-input:checked + .idsSelection-indicator", [["--text-on-color", fill.foreground]]]);
      rules.push([".idsSelection-input:indeterminate + .idsSelection-indicator", [["--text-on-color", fill.foreground]]]);
      rules.push(['.idsDatePicker-day[aria-pressed="true"]', [["--text-on-color", fill.foreground], ["--primary-hover", fill.hover]]]);
      // The default primary Badge keeps the accent --text-accent already resolves to.
      rules.push([".idsBadge-default.idsBadge-primary", [["--badge-bg", primarySelection(theme, overrides).selected]]]);
      rules.push([".idsBadge-fill.idsBadge-primary", [["--text-on-color", readableColor(onColor, [overrides["--primary"]])]]]);
      rules.push([`${displayChip}.idsChip-soft.idsChip-primary`, [["--chip-background", primarySelection(theme, overrides).selected], ["--chip-text", "var(--text-accent)"]]]);
      rules.push([`${displayChip}.idsChip-fill.idsChip-primary`, [["--text-on-color", readableColor(onColor, [overrides["--primary"]])]]]);
    }
    if (overrides["--info"]) {
      const canvas = themeCanvas(theme, overrides);
      const surface = blendColor(canvas, overrides["--info"], 0.12);
      rules.push([".idsBadge-default.idsBadge-info", [["--badge-bg", surface], ["--badge-text", readableColor(overrides["--info"], [canvas, surface])]]]);
      rules.push([".idsBadge-fill.idsBadge-info", [["--text-on-color", readableColor(onColor, [overrides["--info"]])]]]);
      rules.push([`${displayChip}.idsChip-soft.idsChip-info`, [["--chip-background", surface], ["--chip-text", readableColor(overrides["--info"], [canvas, surface])]]]);
      rules.push([`${displayChip}.idsChip-fill.idsChip-info`, [["--text-on-color", readableColor(onColor, [overrides["--info"]])]]]);
    }
    if (derived.has("--danger-control")) rules.push(rule("danger", derived.get("--danger-control"), "--danger-control", "--text-on-danger"));
    if (derived.has("--danger-text")) {
      // --danger-text is readable on the canvas and on this tint, so the Badge uses that tint as its surface.
      const surface = blendColor(themeCanvas(theme, overrides), overrides["--danger"], 0.12);
      rules.push([".idsBadge-default.idsBadge-danger", [["--badge-bg", surface], ["--badge-text", derived.get("--danger-text")]]]);
      rules.push([".idsField-error", [["--text-danger", derived.get("--danger-text")]]]);
      // The filled danger Badge keeps the chosen Danger fill and moves the package on-color only as far as it must.
      rules.push([".idsBadge-fill.idsBadge-danger", [["--text-on-color", readableColor(onColor, [overrides["--danger"]])]]]);
      rules.push([`${displayChip}.idsChip-soft.idsChip-danger`, [["--chip-background", surface], ["--chip-text", derived.get("--danger-text")]]]);
      rules.push([`${displayChip}.idsChip-fill.idsChip-danger`, [["--text-on-color", readableColor(onColor, [overrides["--danger"]])]]]);
    }
    return rules;
  }
  const themeSelectors = Object.freeze({ light: [":root:not([data-theme])", ':root[data-theme="light"]'], dark: [':root[data-theme="dark"]'] });
  const block = (selector, entries) => `${selector} {\n${entries.map(([property, value]) => `  ${property}: ${value};`).join("\n")}\n}`;
  function ruleText() {
    return themes.flatMap(theme => componentRules(theme).map(([selector, entries]) =>
      block(themeSelectors[theme].map(scope => `${scope} ${selector}`).join(",\n"), entries))).join("\n\n");
  }
  let ruleSheet = null;
  function applyRules(text) {
    if (!ruleSheet) {
      if (!text) return;
      ruleSheet = document.createElement("style");
      ruleSheet.id = "idenflu-preferences-rules";
      (document.head || root).append(ruleSheet);
    }
    ruleSheet.textContent = text;
  }
  function applyColors() {
    appliedColors.forEach(property => root.style.removeProperty(property));
    appliedColors.clear();
    if (forcedColors?.matches) {
      applyRules("");
      return;
    }
    colorValues(root.dataset.theme === "dark" ? "dark" : "light").forEach(([property, value]) => {
      root.style.setProperty(property, value);
      appliedColors.add(property);
    });
    applyRules(ruleText());
  }
  function apply() {
    cssValues().forEach(([property, value]) => root.style.setProperty(property, value));
    applyColors();
  }
  function clear() {
    Object.values(properties).forEach((property) => root.style.removeProperty(property));
    applyColors();
  }
  function get() { return normalize({}, values); }
  function valid(partial) {
    if (!object(partial)) return false;
    if (own(partial, "fontFamily") && font(partial.fontFamily)) return true;
    if (own(partial, "codeHighlight") && validHighlight(partial.codeHighlight)) return true;
    if (keys.some(key => own(partial, key) && numeric(partial[key]))) return true;
    return own(partial, "colors") && object(partial.colors) && themes.some(theme => own(partial.colors, theme) && object(partial.colors[theme]) && colorTokens.some(token => own(partial.colors[theme], token) && (color(partial.colors[theme][token]) || partial.colors[theme][token] === null)));
  }
  function announce(reason, saved) {
    document.dispatchEvent(new CustomEvent("preferenceschange", { detail: { values: get(), saved, reason } }));
  }
  function parse(raw) {
    try {
      const parsed = JSON.parse(raw);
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
    values = normalize(partial, values);
    apply();
    let saved = false;
    try { localStorage.setItem(storageKey, JSON.stringify({ ...values, defaultsVersion })); saved = true; } catch { /* Keep this page usable without persistent storage. */ }
    announce("set", saved);
    return get();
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
    return [block(":root", cssValues()), ...themes.map(theme => {
      const entries = colorValues(theme);
      return entries.length ? block(themeSelectors[theme].join(",\n"), entries) : "";
    }), ruleText()].filter(Boolean).join("\n\n");
  }

  window.IdenfluPreferences = Object.freeze({ get, set, reset, cssText, defaults, ranges, fonts, contrastRatio });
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
