import type { HookKind, ResolvedRead, ResolvedSite } from "../../../design-tokens/usage";
import { isPublicName, publicReadKey } from "../../../design-tokens/relations";

const labels = { direct: "직접 참조", alias: "컴포넌트 변수 경유", fallback: "대체값" };
const statesOf = (selector: string) => [...new Set(selector.replace(/:not\([^)]*\)/g, "").match(/:(?:hover|active|focus-visible|focus-within|focus|checked|disabled)\b/g))].join(" · ");
const hookText: Partial<Record<HookKind, string>> = {
  undeclared: " (패키지에 선언이 없어 출처를 확인할 수 없음)",
  compatibility: " (이전 버전과의 호환용)",
};

export function SourceLinks({ sites }: { sites: readonly ResolvedSite[] }) {
  const sources = [...new Map(sites.map((site) => [site.href, site])).values()];
  if (!sources.length) return <p>소스 위치를 확인할 수 없습니다.</p>;
  return (
    <ul className="token-source-lines">
      {sources.map((site) => (
        <li key={site.href}>
          <a href={site.href} target="_blank" rel="noreferrer">{site.label}</a>
          {statesOf(site.selector) && <code>{statesOf(site.selector)}</code>}
        </li>
      ))}
    </ul>
  );
}

/** Joins the paths that read the same once private variables are left out, with all their sources. */
export function visibleReads(reads: readonly ResolvedRead[]): ResolvedRead[] {
  const merged = new Map<string, ResolvedRead>();
  for (const read of reads) {
    const key = publicReadKey({ ...read, overrides: read.overrides.map((item) => item.name) });
    const known = merged.get(key);
    merged.set(key, known
      ? { ...known, runtime: known.runtime || read.runtime, from: [...known.from, ...read.from], through: [...known.through, ...read.through], at: [...known.at, ...read.at] }
      : read);
  }
  return [...merged.values()];
}

/** One way a component's CSS reads a token, the values that come first and the source lines. */
export function UsagePath({ name, read }: { name: string; read: ResolvedRead }) {
  const overrides = read.overrides.filter((item) => isPublicName(item.name));
  return (
    <li>
      <span>{labels[read.kind]} · </span>
      <code>{[name, ...read.via, read.property].filter(isPublicName).join(" → ")}</code>
      {overrides.length > 0 && (
        <p>우선 적용값 {overrides.map((item) => `${item.name}${hookText[item.kind] ?? ""}`).join(", ")}이 없을 때 사용합니다.</p>
      )}
      {read.runtime && <p>컴포넌트가 실행 중에 정하는 값이 있으면 그 값을 먼저 씁니다.</p>}
      {read.tokenOverride && <p>해당 컴포넌트 안에서만 토큰 값을 바꿉니다.</p>}
      <SourceLinks sites={[...read.from, ...read.through, ...read.at]} />
    </li>
  );
}
