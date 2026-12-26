import * as React from "react";
import { Button } from "@idenflu/idf-ui-react";
import { documentHref } from "../../../document-routes";
import { documentationRevision } from "../../../published-version";
import { designTokensByName } from "../../../design-tokens/catalog";
import { componentSectionId, isPublicName, relatedTokens, tokenImpact, type RelatedToken, type TokenPath } from "../../../design-tokens/relations";
import { tokenUsage } from "../../../design-tokens/usage";
import { themeLabels, TokenName, tokensRoute, type OpenSection } from "./token-parts";
import { componentDocument, tokenGraph, usageIndex } from "./usage-data";
import { SourceLinks, UsagePath, visibleReads } from "./usage-path";

const shownAtFirst = 8;

/** A list that starts short. The button keeps its place, and the rest follows the first items. */
export function LimitedList<T>({ items, itemKey, label, limit = shownAtFirst, children }: {
  items: readonly T[];
  itemKey: (item: T) => string;
  label: string;
  limit?: number;
  children: (item: T) => React.ReactNode;
}) {
  const [all, setAll] = React.useState(false);
  const id = React.useId();
  // One hidden item would take as much room as the button.
  const short = items.length > limit + 1;
  return (
    <>
      <ul id={id} aria-label={label}>
        {(all || !short ? items : items.slice(0, limit)).map((item) => <li key={itemKey(item)}>{children(item)}</li>)}
      </ul>
      {short && (
        <Button variant="ghost" color="secondary" size="sm" aria-expanded={all} aria-controls={id} aria-label={all ? `${label} 줄이기` : `${label} ${items.length - limit}개 더 보기`} onClick={() => setAll(!all)}>
          {all ? "줄이기" : `${items.length - limit}개 더 보기`}
        </Button>
      )}
    </>
  );
}

/** Variable names of a path as plain text. A line may break at an arrow, not after a name's hyphen. */
const PathNames = ({ names }: { names: readonly string[] }) => (
  <>
    {names.map((name, index) => (
      <React.Fragment key={name}>{index > 0 && " → "}<span className="token-path-name">{name}</span></React.Fragment>
    ))}
  </>
);

/** A path that only one theme has says so. */
export const pathTheme = ({ themes }: TokenPath) => (themes.length === 1 ? `${themeLabels[themes[0]]}만` : "");

function RelatedTokenItem({ token, current, onOpen }: { token: RelatedToken; current: string; onOpen: OpenSection }) {
  return (
    <>
      <TokenName name={token.name} current={current} onOpen={onOpen} />
      {!designTokensByName.has(token.name) && <span>토큰 목록에 없는 이름</span>}
      {token.paths.map((path) => {
        const between = path.names.slice(1, -1);
        return (
          <span key={path.names.join()}>
            {between.length ? <>간접 · <PathNames names={between} /> 경유</> : "직접"}
            {pathTheme(path) && ` · ${pathTheme(path)}`}
          </span>
        );
      })}
    </>
  );
}

/** From the tokens that decide the value, through this token, to the tokens and components it changes. */
function TokenConnections({ name, onOpen }: { name: string; onOpen: OpenSection }) {
  const [sources, dependents, impact, cycles] = React.useMemo(() => [
    relatedTokens(tokenGraph, name, "references"),
    relatedTokens(tokenGraph, name, "dependents"),
    tokenImpact(usageIndex, tokenGraph, name),
    tokenGraph.cycles.filter((cycle) => cycle.includes(name)),
  ], [name]);
  const own = impact.filter((item) => item.own).length;
  return (
    <>
      <h3 className="design-tokens-subtitle">연결 관계와 영향 범위</h3>
      <p>
        이 토큰을 바꾸면 토큰 {dependents.length}개와 컴포넌트 CSS {impact.length}곳이 영향을 받습니다. 컴포넌트 중 {own}곳은 이 토큰을 읽고, {impact.length - own}곳은 다른 토큰을 거칩니다.
      </p>
      <ol className="token-flow">
        <li>
          <h4>값을 정하는 토큰 {sources.length}</h4>
          {sources.length
            ? <LimitedList items={sources} itemKey={(item) => item.name} label="값을 정하는 토큰">{(item) => <RelatedTokenItem token={item} current={name} onOpen={onOpen} />}</LimitedList>
            : <p>다른 토큰을 참조하지 않고 값을 직접 정합니다.</p>}
        </li>
        <li>
          <h4>지금 보는 토큰</h4>
          <p><code>{name}</code></p>
        </li>
        <li>
          <h4>이 값을 쓰는 토큰 {dependents.length}</h4>
          {dependents.length
            ? <LimitedList items={dependents} itemKey={(item) => item.name} label="이 값을 쓰는 토큰">{(item) => <RelatedTokenItem token={item} current={name} onOpen={onOpen} />}</LimitedList>
            : <p>이 토큰을 참조하는 토큰이 없습니다.</p>}
        </li>
        <li>
          <h4>영향받는 컴포넌트 {impact.length}</h4>
          {impact.length ? (
            <LimitedList items={impact} itemKey={(item) => item.component} label="영향받는 컴포넌트">
              {(item) => {
                const document = componentDocument(item.component);
                const id = componentSectionId(item.component);
                return (
                  <>
                    <div>
                      <a href={documentHref(tokensRoute, id)} onClick={(event) => onOpen(event, id)}>{item.label}의 토큰</a>
                      {document && <a href={documentHref(document.route)} aria-label={`${item.label} 문서`}>문서</a>}
                    </div>
                    <span>
                      {item.own ? "이 토큰을 읽음" : <><PathNames names={item.path.names.slice(1)} /> 경유</>}
                      {!item.own && pathTheme(item.path) && ` · ${pathTheme(item.path)}`}
                      {item.others > 0 && ` · 다른 경로 ${item.others}개`}
                    </span>
                  </>
                );
              }}
            </LimitedList>
          ) : <p>패키지 CSS에서 확인한 컴포넌트가 없습니다.</p>}
        </li>
      </ol>
      {cycles.map((cycle) => (
        <p key={cycle.join()}>순환 참조: {[...cycle, cycle[0]].join(" → ")}. 같은 토큰으로 돌아온 곳에서 경로를 끝냅니다.</p>
      ))}
    </>
  );
}

export function TokenUsageDetails({ name, onOpen }: { name: string; onOpen: OpenSection }) {
  const usage = React.useMemo(() => tokenUsage(usageIndex, name, documentationRevision), [name]);
  // Control sizes compute on the control; other tokens compute on the root and theme areas.
  const fixedInAreas = designTokensByName.get(name)?.description.override === "area"
    && (tokenGraph.dependents.get(name) ?? []).some((item) => item.name.startsWith("--"));
  return (
    <div className="token-source">
      <TokenConnections name={name} onOpen={onOpen} />
      <h3 className="design-tokens-subtitle">패키지 CSS 사용처</h3>
      {usage.status === "unindexed" && <p>이 빌드에 사용처 정보가 없습니다.</p>}
      {usage.status === "unused" && <p>패키지 CSS에서 정적으로 확인한 사용처가 없습니다.</p>}
      {usage.status === "used" && <>
        <p>이 토큰을 CSS에서 읽는 곳입니다. 컴포넌트 이름을 누르면 예제가 열립니다. 참조 경로를 펼치면 적용 조건과 소스 위치를 확인할 수 있습니다.</p>
        <ul className="token-source-groups">
          {usage.components.map((group) => ({ ...group, reads: visibleReads(group.reads) })).map((group) => (
            <li key={group.component} data-usage={group.component}>
              {group.route ? <a href={documentHref(group.route)}>{group.label}</a> : <strong>{group.label}</strong>}
              <details>
                <summary>{group.reads.length}개 참조 경로 · {[...new Set(group.reads.map((row) => row.property).filter(isPublicName))].join(", ")}</summary>
                <ul>{group.reads.map((read, i) => <UsagePath name={name} read={read} key={i} />)}</ul>
              </details>
            </li>
          ))}
        </ul>
      </>}
      {usage.status !== "unindexed" && usage.cycles.length > 0 && (
        <details>
          <summary>컴포넌트 변수에 순환 참조가 있어 일부 경로를 확정할 수 없습니다.</summary>
          {usage.cycles.map((cycle) => <SourceLinks key={cycle.names.join()} sites={cycle.sites} />)}
        </details>
      )}
      {fixedInAreas && (
        <p>data-theme이 없는 영역에서 이 토큰만 바꾸면 이를 참조하는 CSS 변수는 바깥에서 계산한 값을 유지합니다. 함께 바꿀 변수는 같은 영역에 지정합니다.</p>
      )}
      <p>실행 중에 정해지는 값과 앱에서 추가한 스타일에 따라 실제 결과가 달라질 수 있습니다. 컴포넌트 안에서 함께 쓰는 다른 컴포넌트의 토큰은 그 컴포넌트에 따로 표시합니다.</p>
      <a href={documentHref("foundations/states", "states-compare")}>컴포넌트 상태 비교</a>
    </div>
  );
}
