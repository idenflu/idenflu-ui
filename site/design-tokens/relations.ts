import type { ThemeName } from "./model";
import { componentLabel, sharedParts, type TokenUsageIndex, type UsageKind } from "./usage";

/*
 * How tokens and components depend on each other, in both directions. Two sources are joined and
 * kept apart: tokens.json says which tokens a token's own value names, and the usage index says
 * which tokens the package CSS of a component reads. Nothing here is guessed; a name neither
 * source knows is reported as unknown. This module has no DOM or data imports, so Node tests
 * load it with small samples.
 */

/** alias: only var(--name). expression: inside a calculation. fallback: used when the name before it has no value. */
export type ReferenceKind = "alias" | "expression" | "fallback";
export type TokenReference = { name: string; kind: ReferenceKind; themes: ThemeName[] };
/** The CSS a token is defined with in each theme. A control size lists one per size. */
export type TokenDefinition = { name: string; light: readonly string[]; dark: readonly string[] };

const themes: readonly ThemeName[] = ["light", "dark"];
const kindOrder: readonly ReferenceKind[] = ["alias", "expression", "fallback"];

/** Whether a value is one var() and nothing else, so the token takes the other's value as it is. */
function isOneVariable(value: string) {
  if (!value.startsWith("var(")) return false;
  let depth = 0;
  const end = [...value].findIndex((char) => {
    if (char === "(") depth++;
    else if (char === ")") depth--;
    return char === ")" && !depth;
  });
  return end === value.length - 1;
}

/** The names a value reads, with the strongest way it reads each. */
export function cssReferences(css: string): { name: string; kind: ReferenceKind }[] {
  const found = new Map<string, ReferenceKind>();
  const visit = (text: string, kind: ReferenceKind) => {
    const pattern = /var\(\s*(--[\w-]+)/g;
    for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
      let depth = 1, end = pattern.lastIndex;
      for (; end < text.length && depth; end++) depth += text[end] === "(" ? 1 : text[end] === ")" ? -1 : 0;
      const rest = text.slice(pattern.lastIndex, depth ? end : end - 1).trim();
      const known = found.get(match[1]);
      if (!known || kindOrder.indexOf(kind) < kindOrder.indexOf(known)) found.set(match[1], kind);
      if (rest.startsWith(",")) visit(rest.slice(1), "fallback");
      pattern.lastIndex = end;
    }
  };
  const value = css.trim();
  visit(value, isOneVariable(value) ? "alias" : "expression");
  return [...found].map(([name, kind]) => ({ name, kind }));
}

export type TokenGraph = {
  names: ReadonlySet<string>;
  /** Tokens a token's value names, in the order of its CSS. */
  references: ReadonlyMap<string, readonly TokenReference[]>;
  /** Tokens whose value names a token. */
  dependents: ReadonlyMap<string, readonly TokenReference[]>;
  /** Names a value reads that tokens.json does not list, by the token that reads them. */
  unknown: ReadonlyMap<string, readonly string[]>;
  /** Tokens that reach themselves. Their paths stop where they repeat. */
  cycles: readonly (readonly string[])[];
};

export function buildTokenGraph(definitions: readonly TokenDefinition[]): TokenGraph {
  const names = new Set(definitions.map(({ name }) => name));
  const references = new Map<string, TokenReference[]>(), dependents = new Map<string, TokenReference[]>();
  const unknown = new Map<string, string[]>();
  for (const definition of definitions) {
    const list: TokenReference[] = [];
    for (const theme of themes) {
      for (const { name, kind } of definition[theme].flatMap(cssReferences)) {
        const known = list.find((reference) => reference.name === name);
        if (!known) list.push({ name, kind, themes: [theme] });
        else {
          if (!known.themes.includes(theme)) known.themes.push(theme);
          if (kindOrder.indexOf(kind) < kindOrder.indexOf(known.kind)) known.kind = kind;
        }
      }
    }
    references.set(definition.name, list);
    for (const reference of list) {
      if (!names.has(reference.name)) unknown.set(definition.name, [...(unknown.get(definition.name) ?? []), reference.name]);
      dependents.set(reference.name, [...(dependents.get(reference.name) ?? []), { ...reference, name: definition.name }]);
    }
  }
  return { names, references, dependents, unknown, cycles: findCycles(references) };
}

/** Groups of tokens that reach each other, each listed once in the order it was found. */
function findCycles(references: ReadonlyMap<string, readonly TokenReference[]>): string[][] {
  const cycles = new Map<string, string[]>(), finished = new Set<string>();
  const visit = (name: string, path: string[]) => {
    const start = path.indexOf(name);
    if (start >= 0) {
      const members = path.slice(start);
      const key = [...members].sort().join("\n");
      if (!cycles.has(key)) cycles.set(key, members);
      return;
    }
    if (finished.has(name)) return;
    for (const reference of references.get(name) ?? []) visit(reference.name, [...path, name]);
    finished.add(name);
  };
  for (const name of references.keys()) visit(name, []);
  return [...cycles.values()];
}

/** The way from one token to another in the themes it exists in, first and last token included. */
export type TokenPath = { names: string[]; themes: ThemeName[] };
export type RelatedToken = { name: string; paths: TokenPath[] };

/**
 * Every token reached from a token, nearest first, with the shortest path in each theme. Paths are
 * the same object when both themes share them. A token already on the way is not entered again, so
 * a cycle ends the search.
 */
export function relatedTokens(graph: TokenGraph, start: string, direction: "references" | "dependents"): RelatedToken[] {
  const found = new Map<string, TokenPath[]>();
  for (const theme of themes) {
    const seen = new Set([start]);
    let paths = [[start]];
    while (paths.length) {
      const next: string[][] = [];
      for (const path of paths) {
        for (const { name, themes: used } of graph[direction].get(path[path.length - 1]) ?? []) {
          if (!used.includes(theme) || seen.has(name)) continue;
          seen.add(name);
          const names = [...path, name];
          next.push(names);
          const known = found.get(name) ?? [];
          const same = known.find((item) => item.names.join() === names.join());
          if (same) same.themes.push(theme);
          else known.push({ names, themes: [theme] });
          found.set(name, known);
        }
      }
      paths = next;
    }
  }
  const steps = (token: RelatedToken) => Math.min(...token.paths.map(({ names }) => names.length));
  return [...found].map(([name, paths]) => ({ name, paths })).sort((a, b) => steps(a) - steps(b));
}

/** How a component's CSS reads a token at best: in the property itself, through its own variables, or as a fallback. */
export type ComponentToken = { name: string; kind: UsageKind; properties: string[]; reads: number };
const usageOrder: readonly UsageKind[] = ["direct", "alias", "fallback"];

/** Names an app can use. Private custom properties of the package start with --_. */
export const isPublicName = (name: string) => !name.startsWith("--_");

/** Reads that differ only in private variables look the same to an app, so they count as one path. */
export const publicReadKey = (read: { kind: UsageKind; via: readonly string[]; property: string; overrides: readonly string[] }) =>
  [read.kind, ...read.via.filter(isPublicName), read.property, "|", ...read.overrides.filter(isPublicName)].join(" ");

/** The tokens a component's own CSS reads, each once, in the order of tokens.json. */
export function componentTokens(index: TokenUsageIndex, component: string): ComponentToken[] {
  return Object.entries(index.tokens).flatMap(([name, usage]) => {
    const reads = usage.reads.filter((read) => read.component === component);
    if (!reads.length) return [];
    return [{
      name,
      kind: usageOrder.find((kind) => reads.some((read) => read.kind === kind))!,
      properties: [...new Set(reads.map((read) => read.property).filter(isPublicName))],
      reads: new Set(reads.map(publicReadKey)).size,
    }];
  });
}

/**
 * Tokens the component does not read itself, but whose value decides one it reads. Each path runs
 * from the token to the one the component reads.
 */
export function componentSources(graph: TokenGraph, read: readonly ComponentToken[]): RelatedToken[] {
  const direct = new Set(read.map(({ name }) => name));
  const found = new Map<string, RelatedToken>();
  for (const { name } of read) {
    for (const source of relatedTokens(graph, name, "references")) {
      if (direct.has(source.name)) continue;
      const known = found.get(source.name) ?? { name: source.name, paths: [] };
      known.paths.push(...source.paths.map((path) => ({ ...path, names: [...path.names].reverse() })));
      found.set(source.name, known);
    }
  }
  return [...found.values()];
}

export type ComponentSummary = { component: string; label: string; tokens: number; direct: number };

/** Components by name, then the styles several of them share. */
const byLabel = (a: { component: string; label: string }, b: { component: string; label: string }) =>
  Number(a.component in sharedParts) - Number(b.component in sharedParts) || a.label.localeCompare(b.label, "en");

/** Every component in the index with the number of distinct tokens it reads. */
export function componentSummaries(index: TokenUsageIndex): ComponentSummary[] {
  const names = new Set(Object.values(index.tokens).flatMap(({ reads }) => reads.map(({ component }) => component)));
  return [...names].map((component) => {
    const tokens = componentTokens(index, component);
    return { component, label: componentLabel(component), tokens: tokens.length, direct: tokens.filter(({ kind }) => kind === "direct").length };
  }).sort(byLabel);
}

/** A component a token changes. own: its CSS reads the token itself. Otherwise the path ends with the token it reads. */
export type ComponentImpact = { component: string; label: string; own: boolean; path: TokenPath; others: number };

/** Components a token reaches, by itself or through the tokens that depend on it, each once. */
export function tokenImpact(index: TokenUsageIndex, graph: TokenGraph, name: string): ComponentImpact[] {
  const found = new Map<string, ComponentImpact>();
  const add = (token: string, path: TokenPath, own: boolean) => {
    for (const component of new Set((index.tokens[token]?.reads ?? []).map((read) => read.component))) {
      const known = found.get(component);
      if (known) known.others += 1;
      else found.set(component, { component, label: componentLabel(component), own, path, others: 0 });
    }
  };
  add(name, { names: [name], themes: [...themes] }, true);
  // Nearest first, so the kept path is the shortest one. A token with a path per theme counts once.
  for (const dependent of relatedTokens(graph, name, "dependents")) add(dependent.name, dependent.paths[0], false);
  return [...found.values()].sort((a, b) => Number(b.own) - Number(a.own) || byLabel(a, b));
}

/** Section IDs of the component views. They never start with token-, which opens a token. */
export const componentListId = "tokens-by-component";
const componentPrefix = "component-tokens-";
const kebab = (name: string) => name.replace(/([a-z\d])([A-Z])/g, "$1-$2").toLowerCase();
export const componentSectionId = (component: string) => `${componentPrefix}${kebab(component)}`;
export const isComponentSectionId = (section: string) => section.startsWith(componentPrefix);
/** The component of a section ID among the known ones, so an address never names one that does not exist. */
export const componentOfSection = (section: string, components: readonly string[]) =>
  components.find((component) => componentSectionId(component) === section) ?? null;
