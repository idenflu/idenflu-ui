/*
 * Pages writes the registry version `npm install` gives and the documentation commit into the
 * page head at build time. When it read that version's release tag, it also lists the public
 * import paths and named exports the documentation source has and the release lacks.
 * A development build has no version and therefore no comparison.
 */
type Comparison = { paths: readonly string[]; names: ReadonlyMap<string, readonly string[]> };

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === "string");

function readComparison(value: unknown): Comparison | undefined {
  if (!value || typeof value !== "object") return undefined;
  const { paths, names } = value as { paths?: unknown; names?: unknown };
  if (!isStrings(paths) || !names || typeof names !== "object") return undefined;
  const entries = Object.entries(names);
  return entries.every(([, list]) => isStrings(list))
    ? { paths, names: new Map(entries as [string, string[]][]) }
    : undefined;
}

function readHead(): { version?: string; source?: string; comparison?: Comparison } {
  if (typeof document === "undefined") return {};
  const version = document.querySelector<HTMLMetaElement>('meta[name="idenflu-ui-published-version"]')?.content || undefined;
  let record: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(document.getElementById("idenflu-ui-publication")?.textContent || "{}");
    if (parsed && typeof parsed === "object") record = parsed as Record<string, unknown>;
  } catch {
    // A malformed record leaves the examples uncompared instead of breaking the documentation.
  }
  const source = typeof record.source === "string" && /^[0-9a-f]{40}$/.test(record.source) ? record.source : undefined;
  return { version, source, comparison: version ? readComparison(record.unpublished) : undefined };
}

const head = readHead();

/** The registry version `npm install` gives; undefined in a development build. */
export const publishedVersion = head.version;
export const packageVersionLabel = publishedVersion ? `v${publishedVersion}` : "개발 빌드";
/** The commit the documentation and its examples were built from, shortened, when the build recorded it. */
export const documentationRevision = head.source;
export const documentationCommit = documentationRevision?.slice(0, 7);
/** Whether this build compared the documented imports with what the published release has. */
export const releaseCompared = head.comparison !== undefined;

/**
 * What one import needs that the published release lacks: the import path itself, or else the
 * named exports it lacks. Uncompared builds report nothing because they cannot tell.
 */
export function unpublished(specifier: string, names: readonly string[] = []): string[] {
  const comparison = head.comparison;
  if (!comparison) return [];
  if (comparison.paths.includes(specifier)) return [specifier];
  const missing = comparison.names.get(specifier) ?? [];
  return names.filter(name => missing.includes(name));
}

// `import … from 'x'` and `import 'x'` statements in copyable example code.
const importStatement = /\bimport\s+(?:([^'";]*?)\s*from\s*)?['"]([^'"]+)['"]/g;
const namedImports = (clause: string) =>
  (clause.match(/\{([^}]*)\}/)?.[1] ?? "")
    .split(",")
    .map(part => part.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0])
    .filter(Boolean);

/** Import paths and named exports used by example code that the published release lacks. */
export function unpublishedImports(code: string | readonly string[]): string[] {
  const examples = typeof code === "string" ? [code] : code;
  const missing = examples.flatMap(example =>
    [...example.matchAll(importStatement)].flatMap(([, clause = "", specifier]) => unpublished(specifier, namedImports(clause))),
  );
  return [...new Set(missing)];
}
