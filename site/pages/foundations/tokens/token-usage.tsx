import * as React from "react";
import { documentHref } from "../../../document-routes";
import { documentationRevision } from "../../../published-version";
import { designTokenCatalog, designTokensByName } from "../../../design-tokens/catalog";
import {
  tokenUsage, tokenDependents, type ResolvedRead, type TokenUsageIndex,
} from "../../../design-tokens/usage";
import data from "../../../dist/token-usages.json";

const index = data as TokenUsageIndex;
const labels = { direct: "직접 참조", alias: "별칭", fallback: "대체값" };
const values = designTokenCatalog.map(({ name, root, sized }) => ({
  name,
  values: root ? [root.light, root.dark] : (sized?.variants ?? []).flatMap(v => [v.light, v.dark]),
}));

const publicName = (name: string) => !name.startsWith("--") || name.startsWith("--ids-");
const statesOf = (selector: string) => [...new Set(selector.replace(/:not\([^)]*\)/g, "").match(/:(?:hover|active|focus-visible|focus-within|focus|checked|disabled)\b/g))].join(" · ");

function UsagePath({ name, read }: { name: string; read: ResolvedRead }) {
  const locations = [...read.from, ...read.through, ...read.at];
  const sources = [...new Map(locations.map(site => [site.href, site])).values()];
  const overrides = read.overrides.filter(item => publicName(item.name));
  return (
    <li>
      <span>{labels[read.kind]} · </span>
      <code>{[name, ...read.via, read.property].filter(publicName).join(" → ")}</code>
      {overrides.length > 0 && (
        <p>우선 적용값 {overrides.map(item => item.name).join(", ")}이 없을 때 사용합니다.</p>
      )}
      {read.tokenOverride && <p>해당 컴포넌트 안에서만 토큰 값을 바꿉니다.</p>}
      <ul className="token-source-lines">
        {sources.map(site => (
          <li key={site.href}>
            <a href={site.href} target="_blank" rel="noreferrer">{site.label}</a>{" "}
            <code>{statesOf(site.selector)}</code>
          </li>
        ))}
      </ul>
    </li>
  );
}

export function TokenUsageDetails({ name }: { name: string }) {
  const usage = React.useMemo(() => tokenUsage(index, name, documentationRevision), [name]);
  const dependents = React.useMemo(() => tokenDependents(values, name), [name]);
  // Control sizes compute on the control; other tokens compute on the root and theme areas.
  const fixedInAreas = designTokensByName.get(name)?.description.override === "area"
    && [...dependents.direct, ...dependents.indirect].some(item => item.startsWith("--"));
  return (
    <div className="token-source">
      <h3 className="design-tokens-subtitle">패키지 CSS 사용처</h3>
      {usage.status === "unindexed" && <p>이 빌드에 사용처 정보가 없습니다.</p>}
      {usage.status === "unused" && <p>패키지 CSS에서 정적으로 확인한 사용처가 없습니다.</p>}
      {usage.status === "used" && <>
        <p>컴포넌트 이름을 누르면 예제가 열립니다. 참조 경로를 펼치면 적용 조건과 소스 위치를 확인할 수 있습니다.</p>
        <ul className="token-source-groups">
          {usage.components.map(group => (
            <li key={group.component} data-usage={group.component}>
              {group.route ? <a href={documentHref(group.route)}>{group.label}</a> : <strong>{group.label}</strong>}
              <details>
                <summary>{group.reads.length}개 참조 경로 · {[...new Set(group.reads.map(row => row.property).filter(publicName))].join(", ")}</summary>
                <ul>{group.reads.map((read, i) => <UsagePath name={name} read={read} key={i} />)}</ul>
              </details>
            </li>
          ))}
        </ul>
      </>}
      {usage.status !== "unindexed" && usage.cycles.length > 0 && (
        <p>순환 참조가 있어 일부 경로를 확정할 수 없습니다.</p>
      )}
      {(["direct", "indirect"] as const).map(kind => dependents[kind].length > 0 &&
        <div key={kind} className="design-tokens-links">
          {kind === "direct" ? "직접" : "간접"} 참조하는 토큰
          {dependents[kind].map(item => <a key={item} href={documentHref("foundations/tokens", designTokensByName.get(item)?.id)}>{item}</a>)}
        </div>
      )}
      {fixedInAreas && (
        <p>data-theme이 없는 영역에서 이 토큰만 바꾸면 이를 참조하는 CSS 변수는 바깥에서 계산한 값을 유지합니다. 함께 바꿀 변수는 같은 영역에 지정합니다.</p>
      )}
      <p>실행 중에 정해지는 값과 앱에서 추가한 스타일에 따라 실제 결과가 달라질 수 있습니다.</p>
      <a href={documentHref("foundations/states", "states-compare")}>컴포넌트 상태 비교</a>
    </div>
  );
}
