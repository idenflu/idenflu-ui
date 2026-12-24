/*
 * Pages writes the registry version `npm install` gives and the documentation commit into the
 * page head at build time. When it compared the package source with that version's release tag,
 * it also records whether they differ. A development build has no version and no comparison.
 */
function readHead(): { version?: string; source?: string; changed?: boolean } {
  if (typeof document === "undefined") return {};
  const version = document.querySelector<HTMLMetaElement>('meta[name="idenflu-ui-published-version"]')?.content || undefined;
  let record: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(document.getElementById("idenflu-ui-publication")?.textContent || "{}");
    if (parsed && typeof parsed === "object") record = parsed as Record<string, unknown>;
  } catch {
    // A malformed record leaves out the notice instead of breaking the documentation.
  }
  const source = typeof record.source === "string" && /^[0-9a-f]{40}$/.test(record.source) ? record.source : undefined;
  return { version, source, changed: version ? record.changed === true : undefined };
}

const head = readHead();

/** The registry version `npm install` gives; undefined in a development build. */
export const publishedVersion = head.version;
export const packageVersionLabel = publishedVersion ? `v${publishedVersion}` : "개발 빌드";
/** The same version named as what an install gives, for places that do not say so themselves. */
export const installedVersionLabel = publishedVersion ? `설치 버전 ${packageVersionLabel}` : packageVersionLabel;
/** The commit the documentation and its examples were built from, shortened, when the build recorded it. */
export const documentationRevision = head.source;
export const documentationCommit = documentationRevision?.slice(0, 7);
/** Whether the documented package source has changes the published version does not have. */
export const packageDiffers = head.changed === true;
/** Release notes of every published version. The release branch keeps them, not main. */
export const changelogUrl = "https://github.com/idenflu/idenflu-ui/blob/release/CHANGELOG.md";
