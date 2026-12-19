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
export type ScopedVariant = {
  selector: string;
  component: string | null;
  state: Record<string, string>;
  light: ThemedValue;
  dark: ThemedValue;
};
export type ScopedToken = { type: TokenType | null; variants: ScopedVariant[] };

/** The published tokens.json document (schemaVersion 1). */
export type TokenDocument = {
  schemaVersion: number;
  source: string;
  themes: Record<ThemeName, string>;
  units: { dimension: string; duration?: string; rootFontSize: number };
  scoped?: Record<string, ScopedToken>;
  [category: string]: unknown;
};

/** Fields of tokens.json that are not token categories. */
const documentFields = new Set(["schemaVersion", "source", "themes", "units"]);
export const scopedCategory = "scoped";

/** Implementation-independent description of one token, keyed without the leading --. */
export type TokenDescription = {
  key: string;
  label: string;
  description: string;
  topic: string;
  role: string;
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
  | { kind: "scoped"; variants: readonly ScopedVariant[] };

export type TokenCatalogEntry = {
  /** Shareable section ID, such as token-web-react-space-06. */
  id: string;
  key: string;
  /** The CSS custom property, such as --space-06. */
  name: string;
  implementation: TokenImplementation;
  support: TokenSupport;
  description: TokenDescription;
  /** The tokens.json category, or null when the implementation has no values. */
  category: string | null;
  type: TokenType | null;
  root: RootToken | null;
  scoped: ScopedToken | null;
  scope: TokenScope | null;
  /** True when an app can read the value from the implementation's public JSON. */
  publicJson: boolean;
  searchText: string;
};

export const tokenKey = (name: string) => name.replace(/^--/, "");
export const tokenSectionId = (implementationId: string, key: string) => `token-${implementationId}-${key}`;
export const isTokenSectionId = (id: string | undefined) => Boolean(id && id.startsWith("token-"));

/** Lower case without spaces, hyphens and underscores, like the document search. */
export const normalizeTokenSearch = (text: string) => text.toLocaleLowerCase().replace(/[\s_-]+/g, "");

/** Root categories of a token document in document order, without the scoped values. */
export function rootCategories(document: TokenDocument) {
  return Object.keys(document).filter(key => !documentFields.has(key) && key !== scopedCategory);
}

/** Every root token by CSS name. */
export function rootTokenMap(document: TokenDocument) {
  const tokens = new Map<string, RootToken & { category: string }>();
  for (const category of rootCategories(document)) {
    for (const [name, token] of Object.entries(document[category] as Record<string, RootToken>)) {
      if (tokens.has(name)) throw new Error(`토큰이 두 분류에 있습니다: ${name} (${tokens.get(name)!.category}, ${category})`);
      tokens.set(name, { ...token, category });
    }
  }
  return tokens;
}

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
    if (!description) throw new Error(`토큰 설명이 없습니다: --${key}`);
    return description;
  };

  if (!document || implementation.support !== "supported") {
    for (const key of keys) {
      add({
        id: tokenSectionId(implementation.id, key), key, name: `--${key}`, implementation, support: "unsupported",
        description: described(key), category: null, type: null, root: null, scoped: null, scope: null, publicJson: false,
      });
    }
    return entries;
  }
  if (document.schemaVersion !== 1) throw new Error(`지원하지 않는 tokens.json 형식입니다: ${document.schemaVersion}`);
  for (const category of rootCategories(document)) {
    for (const [name, token] of Object.entries(document[category] as Record<string, RootToken>)) {
      const key = tokenKey(name);
      add({
        id: tokenSectionId(implementation.id, key), key, name, implementation, support: "supported",
        description: described(key), category, type: token.type, root: token, scoped: null,
        scope: { kind: "root", themes: document.themes }, publicJson: implementation.publicPath !== null,
      });
    }
  }
  for (const [name, token] of Object.entries(document.scoped ?? {})) {
    const key = tokenKey(name);
    add({
      id: tokenSectionId(implementation.id, key), key, name, implementation, support: "supported",
      description: described(key), category: scopedCategory, type: token.type, root: null, scoped: token,
      scope: { kind: "scoped", variants: token.variants }, publicJson: implementation.publicPath !== null,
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
    const name = normalizeTokenSearch(entry.name);
    if (name === needle || normalizeTokenSearch(entry.description.label) === needle) return 0;
    if (name.startsWith(needle)) return 1;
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
 * The alias chain of a token in one theme, such as --primary → --color-brand-500 →
 * --color-blue-500, and the CSS of its last step. Expressions that combine tokens end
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
  if (entry.root && entry.category) {
    const value = entry.root.light.value;
    return `${header}const theme = element.closest('[data-theme="dark"]') ? 'dark' : 'light';\nconst value = tokens.${entry.category}['${entry.name}'][theme].value; // 라이트 기본값 ${comment(value)}`;
  }
  if (entry.scoped) {
    const variant = entry.scoped.variants.find(item => Object.keys(item.state).length) ?? entry.scoped.variants[0];
    if (!variant) return null;
    const [stateKey, stateValue] = Object.entries(variant.state)[0] ?? [];
    const match = stateKey ? `variant => variant.state.${stateKey} === '${stateValue}'` : "() => true";
    return `${header}// ${entry.name}은 루트가 아니라 컴포넌트 선택자에서 계산됩니다.\nconst variant = tokens.scoped['${entry.name}'].variants.find(${match});\nconst value = variant?.light.value; // ${variant.selector} 라이트 기본값 ${comment(variant.light.value)}`;
  }
  return null;
}
