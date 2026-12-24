import { access, readFile, readdir } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { componentStyles, documentStyleFiles } from "./styles.mjs";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const assetRoot = packageRoot;

/**
 * Custom properties the package CSS reads without declaring them. Every other
 * var() reference, with or without a fallback, must name a property that the
 * checked stylesheets declare. Each entry states why the package leaves it
 * undeclared; `public` hooks must also be described in the documentation.
 */
export const undeclaredTokens = [
  {
    kind: "public",
    reason: "Optional theme colors for control states and readable text on customized fills.",
    names: [
      "--ids-border-field",
      "--ids-border-field-hover",
      "--ids-danger-control",
      "--ids-danger-control-hover",
      "--ids-danger-control-pressed",
      "--ids-danger-fill-text",
      "--ids-danger-tint",
      "--ids-danger-tint-text",
      "--ids-date-picker-selected-bg-hover",
      "--ids-date-picker-selected-text",
      "--ids-field-error-text",
      "--ids-info-fill-text",
      "--ids-info-tint",
      "--ids-info-tint-text",
      "--ids-primary-control",
      "--ids-primary-control-hover",
      "--ids-primary-control-pressed",
      "--ids-primary-fill-text",
      "--ids-primary-tint",
      "--ids-primary-tint-text",
      "--ids-selection-checked-mark",
      "--ids-success-fill-text",
      "--ids-text-on-danger",
      "--ids-text-on-primary",
      "--ids-warning-fill-text",
    ],
  },
  {
    kind: "public",
    reason: "Spinner indicator, track and duration overrides can come from an ancestor.",
    names: ["--ids-spinner-color", "--ids-spinner-track", "--ids-spinner-duration"],
  },
  {
    kind: "public",
    reason: "Button override hooks. Declaring them would hide app values.",
    names: [
      "--ids-button-bg",
      "--ids-button-bg-hover",
      "--ids-button-bg-pressed",
      "--ids-button-border",
      "--ids-button-text",
      "--ids-button-text-pressed",
      "--ids-button-tint-hover",
      "--ids-button-tint-pressed",
    ],
  },
  {
    kind: "public",
    reason: "Link text colors that apps set on a colored area or one link.",
    names: ["--ids-link-color", "--ids-link-color-hover"],
  },
  {
    kind: "public",
    reason: "Field override hooks. Declaring them would hide app values.",
    names: [
      "--ids-field-bg",
      "--ids-field-fill-bg",
      "--ids-field-border",
      "--ids-field-border-hover",
      "--ids-field-text",
      "--ids-field-label-width",
    ],
  },
  {
    kind: "public",
    reason: "Badge type inputs that apps set on the root.",
    names: ["--ids-badge-base-font-size", "--ids-badge-base-line-height"],
  },
  {
    kind: "public",
    reason: "Badge, Chip and Dialog override hooks. Declaring them would hide app values.",
    names: [
      "--ids-badge-bg",
      "--ids-badge-text",
      "--ids-badge-fill-bg",
      "--ids-chip-background",
      "--ids-chip-border",
      "--ids-chip-border-hover",
      "--ids-chip-text",
      "--ids-chip-pressed-background",
      "--ids-chip-padding-inline",
      "--ids-chip-font-size",
      "--ids-dialog-shadow",
      "--ids-dialog-size",
    ],
  },
  {
    kind: "public",
    reason: "Filled Toast text colors for apps that change status colors.",
    names: [
      "--ids-toast-on-info",
      "--ids-toast-on-success",
      "--ids-toast-on-warning",
      "--ids-toast-on-danger",
    ],
  },
  {
    kind: "public",
    reason: "Grid container widths are configurable on the app root or any subtree.",
    names: [
      "--ids-grid-breakpoint-sm",
      "--ids-grid-breakpoint-md",
      "--ids-grid-breakpoint-lg",
      "--ids-grid-breakpoint-xl",
    ],
  },
  {
    kind: "public",
    reason: "Chart colors and sizes that apps set on the root, an area or one chart.",
    names: [
      "--ids-chart-surface",
      "--ids-chart-grid",
      "--ids-chart-baseline",
      "--ids-chart-selection",
      "--ids-chart-reference",
      "--ids-chart-area",
      "--ids-chart-line-width",
      "--ids-chart-series-1",
      "--ids-chart-series-2",
      "--ids-chart-series-3",
      "--ids-chart-series-4",
      "--ids-chart-bar-emphasis",
      "--ids-chart-bar-muted",
      "--ids-chart-bar-border",
      "--ids-chart-bar-radius",
    ],
  },
  {
    kind: "runtime",
    reason: "Charts write the color of one series given by the app.",
    names: ["--_ids-chart-color"],
  },
  {
    kind: "runtime",
    reason: "Charts write the colors given by the app for each theme.",
    pattern: /^--_ids-chart-(light|dark)-[1-4]$/,
  },
  {
    kind: "runtime",
    reason: "PieChart writes the largest width that the app gives it.",
    names: ["--_ids-pie-size", "--_ids-pie-room"],
  },
  {
    kind: "public",
    reason: "Select icon size that apps set on a field or an area.",
    names: ["--ids-icon-size"],
  },
  {
    kind: "runtime",
    reason: "Slider writes the filled track position as an inline style.",
    names: ["--_ids-slider-fill", "--_ids-slider-fill-position"],
  },
  {
    kind: "runtime",
    reason: "TextArea writes its rows and maxRows while the text sets the height.",
    names: ["--_ids-textarea-rows", "--_ids-textarea-max-rows"],
  },
  {
    kind: "runtime",
    reason: "Progress writes the indeterminate bar position.",
    names: ["--_ids-progress-position"],
  },
  {
    kind: "runtime",
    reason: "PopupLayer writes the viewport width available to a popup.",
    names: ["--_ids-popup-available-width"],
  },
  {
    kind: "runtime",
    reason: "Inline MultiSelect tags write the width of the overflow count.",
    names: ["--_ids-select-more-width"],
  },
  {
    kind: "runtime",
    reason: "DataGrid writes the measured width of its sticky start columns.",
    names: ["--_ids-data-grid-pinned-width"],
  },
  {
    kind: "runtime",
    reason: "DescriptionList writes the largest number of columns.",
    names: ["--_ids-description-list-columns"],
  },
];

const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, " "));
const covers = (entry, name) =>
  entry.names ? entry.names.includes(name) : entry.pattern.test(name);

/**
 * Throw on a var() reference to a property that the sheets do not declare and
 * that neither undeclaredTokens nor `allow` (same shape) explains.
 */
export function checkStyleTokens(sheets, { allow = [] } = {}) {
  const entries = [...undeclaredTokens, ...allow];
  for (const entry of entries) {
    if (!entry.reason || !(entry.names || entry.pattern))
      throw new Error("Each undeclared token needs a reason and names or a pattern");
  }
  const css = sheets.map((sheet) => stripComments(sheet.text)).join("\n");
  const declared = new Set(
    [...css.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1])
  );
  for (const sheet of sheets) {
    for (const match of stripComments(sheet.text).matchAll(/var\(\s*(--[\w-]+)/g)) {
      const name = match[1];
      if (declared.has(name) || entries.some((entry) => covers(entry, name)))
        continue;
      const line = sheet.text.slice(0, match.index).split("\n").length;
      throw new Error(`Undefined token in ${sheet.file}: ${name} (line ${line})`);
    }
  }
}

/** Fail when an undeclaredTokens entry no longer matches a package reference. */
export function checkUndeclaredTokenUse(sheets) {
  const css = sheets.map((sheet) => stripComments(sheet.text)).join("\n");
  const declared = new Set(
    [...css.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1])
  );
  const read = new Set(
    [...css.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1])
  );
  for (const entry of undeclaredTokens) {
    const names = entry.names ?? [...read].filter((name) => entry.pattern.test(name));
    if (!names.length) throw new Error(`Unused undeclared token pattern: ${entry.pattern}`);
    for (const name of names) {
      if (!read.has(name)) throw new Error(`Unused undeclared token: ${name}`);
      if (declared.has(name))
        throw new Error(`Undeclared token is declared by the package: ${name}`);
    }
  }
}

export async function checkStyleAssets(sheets, baseDirectory) {
  for (const { file, text } of sheets) {
    for (const match of text.matchAll(/url\(\s*(['"]?)([^'"\)]+)\1\s*\)/g)) {
      const url = match[2].trim();
      if (!url || /^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(url)) continue;
      // Package styles use URLs relative to the published dist directory.
      await access(
        resolve(baseDirectory, decodeURIComponent(url.split(/[?#]/)[0]))
      ).catch(() => {
        throw new Error(`Missing CSS asset in ${file}: ${url}`);
      });
    }
  }
}

export async function checkPackageStyles({
  root = packageRoot,
  assets = assetRoot,
  inputs = componentStyles,
} = {}) {
  const publishedInputs = [...inputs, ...Object.values(documentStyleFiles)];
  const expected = new Set(publishedInputs);
  if (expected.size !== publishedInputs.length)
    throw new Error(
      "Duplicate style input or standalone CSS in the default stylesheet"
    );
  const actual = new Set();
  async function walk(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const path = resolve(folder, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (entry.name.endsWith(".css"))
        actual.add(relative(root, path).replaceAll("\\", "/"));
    }
  }
  await walk(resolve(root, "src"));
  for (const path of actual)
    if (!expected.has(path))
      throw new Error(`CSS source missing from bundle inputs: ${path}:1`);
  for (const path of expected)
    if (!actual.has(path)) throw new Error(`Missing CSS source: ${path}`);
  const sheets = await Promise.all(
    [...expected].map(async (path) => ({
      file: resolve(root, path),
      text: await readFile(resolve(root, path), "utf8"),
    }))
  );
  checkStyleTokens(sheets.slice(0, inputs.length));
  // Only the published inputs read every allowance, so a stale entry fails here.
  if (inputs === componentStyles)
    checkUndeclaredTokenUse(sheets.slice(0, inputs.length));
  await checkStyleAssets(sheets, assets);
  return sheets;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const sheets = await checkPackageStyles();
  const { checkStylePolicy } = await import("./style-policy.mjs");
  const { coverage, findings } = await checkStylePolicy(undeclaredTokens, {
    prune: process.argv.includes("--prune"),
  });
  console.log(
    `${sheets.length} package CSS sources, standalone tokens and assets checked, ` +
    `${Object.keys(coverage).length} component folders, ${findings.length} tracked exceptions`
  );
}
