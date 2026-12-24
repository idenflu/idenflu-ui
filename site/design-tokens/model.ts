/*
 * Design token catalog model. The common description of a token (stable key, Korean
 * text, search terms, examples) is kept apart from how one implementation provides it
 * (platform, framework, package, source data, public path, support) and from the values
 * that implementation generates. Values measured in the browser are never stored here.
 *
 * This module only imports types, so documentation pages and Node tests share it.
 */

export type TokenType = "color" | "dimension" | "number" | "fontFamily" | "duration" | "easing" | "shadow";
export type ThemeName = "light" | "dark";
export const themeNames: readonly ThemeName[] = ["light", "dark"];

export type ShadowLayer = { inset: boolean; offsetX: number; offsetY: number; blur: number; spread: number; color: string };
export type TokenValue = number | string | ShadowLayer[] | null;
export type ThemedValue = { value: TokenValue; css: string; references: string[]; reason?: string };
export type RootToken = { type: TokenType | null; light: ThemedValue; dark: ThemedValue };
/** One size of a control value, read from tokens.json by path instead of a CSS variable. */
export type SizeVariant = { size: string; path: string; light: ThemedValue; dark: ThemedValue };
export type SizedToken = { type: TokenType | null; variants: readonly SizeVariant[] };

/** The published tokens.json document (schemaVersion 2). */
export type TokenDocument = {
  schemaVersion: number;
  source: string;
  themes: Record<ThemeName, string>;
  units: { dimension: string; duration?: string; rootFontSize: number };
  /** Root tokens by CSS name, and the computed values of each control size under sizes. */
  control?: { sizes?: Record<string, Record<string, RootToken>>; [name: string]: unknown };
  [category: string]: unknown;
};

/** Fields of tokens.json that are not token categories. */
const documentFields = new Set(["schemaVersion", "source", "themes", "units"]);

/** primitive: palette steps and units. semantic: values named for their use, which components read. */
export type TokenTier = "primitive" | "semantic";
/** Where an app override takes effect: on :root only, or also on an area or one element. */
export type OverrideScope = "root" | "area";

/** Implementation-independent description of one token, keyed without the leading --ids-. */
export type TokenDescription = {
  key: string;
  label: string;
  description: string;
  topic: string;
  role: string;
  tier: TokenTier;
  override: OverrideScope;
  terms: string;
  examples: readonly { label: string; route: string }[];
  components?: readonly string[];
};

export type TokenSupport = "supported" | "unsupported";

/** How one platform and framework provide the tokens. */
export type TokenImplementation = {
  id: string;
  platform: string;
  framework: string;
  label: string;
  packageName: string;
  /** What the values are generated from. */
  source: string;
  /** Where an app reads the generated values; null when nothing is published. */
  publicPath: string | null;
  support: TokenSupport;
  /** Why the implementation has no values, shown instead of them. */
  reason?: string;
};

export type TokenScope =
  | { kind: "root"; themes: Record<ThemeName, string> }
  | { kind: "sizes" };

export type TokenCatalogEntry = {
  /** Shareable section ID, such as token-web-react-space-06. */
  id: string;
  key: string;
  /** The CSS custom property, such as --ids-space-06, or the JSON path of a value without one. */
  name: string;
  implementation: TokenImplementation;
  support: TokenSupport;
  description: TokenDescription;
  /** The tokens.json category, or null when the implementation has no values. */
  category: string | null;
  type: TokenType | null;
  root: RootToken | null;
  sized: SizedToken | null;
  scope: TokenScope | null;
  /** True when an app can read the value from the implementation's public JSON. */
  publicJson: boolean;
  searchText: string;
};

/** The part of a name every implementation shares, so section IDs do not carry the CSS prefix. */
export const tokenKey = (name: string) => name.replace(/^--ids-/, "");
const cssName = (key: string) => `--ids-${key}`;
export const tokenSectionId = (implementationId: string, key: string) => `token-${implementationId}-${key}`;
export const isTokenSectionId = (id: string | undefined) => Boolean(id && id.startsWith("token-"));

/** Lower case without spaces, hyphens and underscores, like the document search. */
export const normalizeTokenSearch = (text: string) => text.toLocaleLowerCase().replace(/[\s_-]+/g, "");

/** Root categories of a token document in document order. */
export function rootCategories(document: TokenDocument) {
  return Object.keys(document).filter(key => !documentFields.has(key));
}

/** The tokens of a category by CSS name, without the control sizes grouped next to them. */
function categoryTokens(document: TokenDocument, category: string) {
  return Object.entries(document[category] as Record<string, RootToken>).filter(([name]) => name.startsWith("--"));
}

/** Every root token by CSS name. */
export function rootTokenMap(document: TokenDocument) {
  const tokens = new Map<string, RootToken & { category: string }>();
  for (const category of rootCategories(document)) {
    for (const [name, token] of categoryTokens(document, category)) {
      if (tokens.has(name)) throw new Error(`토큰이 두 분류에 있습니다: ${name} (${tokens.get(name)!.category}, ${category})`);
      tokens.set(name, { ...token, category });
    }
  }
  return tokens;
}

/** control.sizes by field, such as height, with one variant per size. */
export function sizedTokens(document: TokenDocument) {
  const fields = new Map<string, SizedToken & { variants: SizeVariant[] }>();
  for (const [size, values] of Object.entries(document.control?.sizes ?? {})) {
    for (const [field, { type, light, dark }] of Object.entries(values)) {
      const token = fields.get(field) ?? { type, variants: [] };
      if (token.type !== type) throw new Error(`크기마다 값의 종류가 다릅니다: ${field} (${token.type}, ${type})`);
      token.variants.push({ size, path: `control.sizes.${size}.${field}`, light, dark });
      fields.set(field, token);
    }
  }
  return fields;
}
const sizedKey = (field: string) => `control-${field.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;

type Describe = (key: string) => TokenDescription | null;
type LabelLookup = (value: string) => string;

function searchText(entry: Omit<TokenCatalogEntry, "searchText">, topicLabel: LabelLookup, roleLabel: LabelLookup) {
  const { description } = entry;
  return normalizeTokenSearch([
    entry.name, entry.key, description.label, description.description, description.terms,
    topicLabel(description.topic), roleLabel(description.role), ...(description.components ?? []),
  ].join(" "));
}

/**
 * Catalog entries for one implementation. A supported implementation lists every token
 * of its document; one without values lists the described keys as unsupported and never
 * borrows another implementation's values.
 */
export function buildTokenCatalog({
  implementation, document, describe, keys = [], topicLabel = value => value, roleLabel = value => value,
}: {
  implementation: TokenImplementation;
  document: TokenDocument | null;
  describe: Describe;
  /** Keys listed for an implementation that has no document. */
  keys?: readonly string[];
  topicLabel?: LabelLookup;
  roleLabel?: LabelLookup;
}): TokenCatalogEntry[] {
  const entries: TokenCatalogEntry[] = [];
  const seen = new Set<string>();
  const add = (entry: Omit<TokenCatalogEntry, "searchText">) => {
    if (seen.has(entry.id)) throw new Error(`토큰 ID가 중복됩니다: ${entry.id}`);
    seen.add(entry.id);
    entries.push({ ...entry, searchText: searchText(entry, topicLabel, roleLabel) });
  };
  const described = (key: string) => {
    const description = describe(key);
    if (!description) throw new Error(`토큰 설명이 없습니다: ${key}`);
    return description;
  };

  if (!document || implementation.support !== "supported") {
    for (const key of keys) {
      add({
        id: tokenSectionId(implementation.id, key), key, name: cssName(key), implementation, support: "unsupported",
        description: described(key), category: null, type: null, root: null, sized: null, scope: null, publicJson: false,
      });
    }
    return entries;
  }
  if (document.schemaVersion !== 2) throw new Error(`지원하지 않는 tokens.json 형식입니다: ${document.schemaVersion}`);
  for (const category of rootCategories(document)) {
    for (const [name, token] of categoryTokens(document, category)) {
      const key = tokenKey(name);
      add({
        id: tokenSectionId(implementation.id, key), key, name, implementation, support: "supported",
        description: described(key), category, type: token.type, root: token, sized: null,
        scope: { kind: "root", themes: document.themes }, publicJson: implementation.publicPath !== null,
      });
    }
  }
  for (const [field, token] of sizedTokens(document)) {
    const key = sizedKey(field);
    add({
      id: tokenSectionId(implementation.id, key), key, name: `control.sizes.*.${field}`, implementation, support: "supported",
      description: described(key), category: "control", type: token.type, root: null, sized: token,
      scope: { kind: "sizes" }, publicJson: implementation.publicPath !== null,
    });
  }
  return entries;
}

export type TokenFilters = { query: string; topic: string; role: string };
export const allFilter = "all";

/**
 * Entries that match the query and the topic and role filters. An exact name or label
 * comes first, then names that start with the query, then the catalog order.
 */
export function searchTokenCatalog(entries: readonly TokenCatalogEntry[], { query, topic, role }: TokenFilters) {
  const needle = normalizeTokenSearch(query.trim());
  const filtered = entries.filter(entry =>
    (topic === allFilter || entry.description.topic === topic)
    && (role === allFilter || entry.description.role === role)
    && (!needle || entry.searchText.includes(needle)));
  if (!needle) return filtered;
  const rank = (entry: TokenCatalogEntry) => {
    // Names are typed with or without the --ids- prefix.
    const names = [entry.name, entry.key].map(normalizeTokenSearch);
    if ([...names, normalizeTokenSearch(entry.description.label)].includes(needle)) return 0;
    if (names.some(name => name.startsWith(needle))) return 1;
    return 2;
  };
  return filtered.map((entry, index) => ({ entry, index, rank: rank(entry) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(item => item.entry);
}

const sameValue = (a: TokenValue, b: TokenValue) => JSON.stringify(a) === JSON.stringify(b);

/** True when both themes have the same default, so it is shown once. */
export const sameAcrossThemes = (token: { light: ThemedValue; dark: ThemedValue }) => sameValue(token.light.value, token.dark.value);

const round = (value: number) => Number(value.toFixed(6));

/** A shadow list as CSS text, or none. */
export const shadowText = (layers: readonly ShadowLayer[]) => layers.length
  ? layers.map(layer => `${layer.inset ? "inset " : ""}${layer.offsetX}px ${layer.offsetY}px ${layer.blur}px ${layer.spread}px ${layer.color}`).join(", ")
  : "none";

/** Unit of a type in the document, such as px for dimensions and ms for durations. */
export function tokenUnit(type: TokenType | null, units: TokenDocument["units"]) {
  if (type === "dimension") return units.dimension;
  if (type === "duration") return units.duration ?? "ms";
  return "";
}

/** A default value as text with its unit; null values return null so callers show the reason. */
export function formatTokenValue(value: TokenValue, type: TokenType | null, units: TokenDocument["units"]) {
  if (value === null) return null;
  if (Array.isArray(value)) return shadowText(value);
  if (typeof value === "number") return `${round(value)}${tokenUnit(type, units)}`;
  return value;
}

export const typeLabels: Record<TokenType, string> = {
  color: "색상",
  dimension: "길이",
  number: "단위 없는 수",
  fontFamily: "글꼴 목록",
  duration: "시간",
  easing: "전환 곡선",
  shadow: "그림자 목록",
};

/** The type and its unit, such as 길이 (px). */
export function formatTokenType(type: TokenType | null, units: TokenDocument["units"]) {
  if (!type) return "알 수 없음";
  const unit = tokenUnit(type, units);
  return unit ? `${typeLabels[type]} (${unit})` : typeLabels[type];
}

const aliasPattern = /^var\(\s*(--[\w-]+)\s*(?:,[^()]*)?\)$/;

/** The token a CSS value names when it is only var(--name), with or without a fallback. */
export const aliasOf = (css: string) => css.trim().match(aliasPattern)?.[1] ?? null;

/**
 * The alias chain of a token in one theme, such as --ids-primary → --ids-color-brand-500 →
 * --ids-color-blue-500, and the CSS of its last step. Expressions that combine tokens end
 * the chain; their tokens are in the value's references.
 */
export function aliasChain(tokens: ReadonlyMap<string, RootToken>, name: string, value: ThemedValue, theme: ThemeName) {
  const names = [name];
  let css = value.css;
  for (let next = aliasOf(css); next && tokens.has(next) && !names.includes(next); next = aliasOf(css)) {
    names.push(next);
    css = tokens.get(next)![theme].css;
  }
  return { names, css };
}

/** How an app reads the default from the public JSON; null for values it cannot read there. */
export function tokenAccessExample(entry: TokenCatalogEntry, units: TokenDocument["units"]) {
  if (!entry.publicJson || !entry.implementation.publicPath) return null;
  const header = `import tokens from '${entry.implementation.publicPath}' with { type: 'json' };\n\n`;
  const comment = (value: TokenValue) => {
    const text = formatTokenValue(value, entry.type, units);
    return text === null ? "null: reason에 이유가 있습니다" : text;
  };
  const theme = "const theme = element.closest('[data-theme]')?.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';\n";
  if (entry.root && entry.category) {
    const value = entry.root.light.value;
    return `${header}${theme}const value = tokens.${entry.category}['${entry.name}'][theme].value; // 라이트 기본값 ${comment(value)}`;
  }
  const variant = entry.sized?.variants[0];
  if (variant) {
    return `${header}${theme}const value = tokens.${variant.path}[theme].value; // ${variant.size} 라이트 기본값 ${comment(variant.light.value)}`;
  }
  return null;
}
