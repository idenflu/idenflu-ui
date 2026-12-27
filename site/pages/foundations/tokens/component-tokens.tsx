import * as React from "react";
import { Button, EmptyState, Segmented, TextField } from "@idenflu/idf-ui-react";
import { documentHref } from "../../../document-routes";
import { documentationRevision } from "../../../published-version";
import { designTokensByName } from "../../../design-tokens/catalog";
import { tokenRoleLabel, tokenTopicLabel, tokenTopics } from "../../../design-tokens/metadata";
import { normalizeTokenSearch, type ThemeName, type TokenCatalogEntry } from "../../../design-tokens/model";
import {
  componentSectionId, componentSources, componentTokens, tokenImpact, type ComponentToken, type RelatedToken,
} from "../../../design-tokens/relations";
import { tokenUsage } from "../../../design-tokens/usage";
import { CurrentText, TokenName, TokenPreview, tokensRoute, type OpenSection, type Values } from "./token-parts";
import { LimitedList, pathTheme } from "./token-usage";
import { componentDocument, summaries, tokenGraph, usageIndex } from "./usage-data";
import { UsagePath, visibleReads } from "./usage-path";

export const componentLinkId = (component: string) => `${componentSectionId(component)}-link`;
export const componentTokenLinkId = (tokenId: string) => `component-${tokenId}-link`;

const listText = summaries.map((summary) => {
  const document = componentDocument(summary.component);
  return { ...summary, document, text: normalizeTokenSearch([summary.label, summary.component, document?.title, document?.searchTerms].join(" ")) };
});

/** Every component whose CSS reads a token, found by its name or the words of its document. */
export function ComponentList({ query, onQuery, onOpen }: { query: string; onQuery: (query: string) => void; onOpen: OpenSection }) {
  const needle = normalizeTokenSearch(query.trim());
  const shown = listText.filter((item) => item.text.includes(needle));
  const field = React.useRef<HTMLInputElement>(null);
  // The button goes away with the empty result, so the field takes its focus.
  const clear = () => {
    onQuery("");
    field.current?.focus();
  };
  return (
    <>
      <TextField
        ref={field}
        label="컴포넌트 검색"
        type="search"
        placeholder="예: Button, 날짜, 표"
        autoComplete="off"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
      />
      <p role="status">{shown.length ? `${shown.length}개 컴포넌트` : "검색 결과가 없습니다."}</p>
      {shown.length ? (
        <ul className="component-tokens-list" aria-label="컴포넌트별 토큰">
          {shown.map((item) => {
            const id = componentSectionId(item.component);
            return (
              <li key={item.component} data-component={item.component}>
                <a id={componentLinkId(item.component)} href={documentHref(tokensRoute, id)} onClick={(event) => onOpen(event, id)}>{item.label}</a>
                <span>토큰 {item.tokens}개 · 직접 참조 {item.direct}개</span>
                {item.document && <a href={documentHref(item.document.route)} aria-label={`${item.label} 문서`}>문서</a>}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          size="sm"
          titleAs="p"
          title="조건에 맞는 컴포넌트가 없습니다"
          description="패키지 CSS에서 토큰을 읽는 컴포넌트만 찾습니다."
          actions={<Button variant="outline" color="secondary" size="sm" onClick={clear}>검색어 지우기</Button>}
        />
      )}
    </>
  );
}

export const relations = ["all", "direct", "indirect", "source"] as const;
export type Relation = (typeof relations)[number];
export type ComponentFilter = { query: string; relation: Relation };
const kindText = { direct: "직접 참조", alias: "컴포넌트 변수 경유", fallback: "대체값" };

type Row = { entry: TokenCatalogEntry; read: ComponentToken } | { entry: TokenCatalogEntry; source: RelatedToken };

function RowHeading({ entry, values, theme, onOpen }: { entry: TokenCatalogEntry; values: Values; theme: ThemeName; onOpen: OpenSection }) {
  return (
    <>
      <TokenPreview entry={entry} />
      <div className="design-tokens-heading">
        <a id={componentTokenLinkId(entry.id)} className="design-tokens-link" href={documentHref(tokensRoute, entry.id)} onClick={(event) => onOpen(event, entry.id)}>
          <code>{entry.name}</code>
        </a>
        <span className="design-tokens-label">{entry.description.label} · {tokenRoleLabel(entry.description.role)}</span>
        <span><CurrentText entry={entry} values={values} theme={theme} /></span>
      </div>
    </>
  );
}

function ReadDetails({ component, read, onOpen }: { component: string; read: ComponentToken; onOpen: OpenSection }) {
  const [open, setOpen] = React.useState(false);
  // Paths and other components are worked out for the opened rows only.
  const detail = React.useMemo(() => {
    if (!open) return null;
    const usage = tokenUsage(usageIndex, read.name, documentationRevision);
    return {
      reads: visibleReads(usage.status === "used" ? usage.components.find((group) => group.component === component)?.reads ?? [] : []),
      others: tokenImpact(usageIndex, tokenGraph, read.name).filter((item) => item.component !== component),
    };
  }, [open, component, read.name]);
  return (
    <details className="component-tokens-paths" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>참조 경로 {read.reads}개와 다른 컴포넌트</summary>
      {detail && (
        <div className="token-source">
          <ul className="component-tokens-reads">{detail.reads.map((item, index) => <UsagePath key={index} name={read.name} read={item} />)}</ul>
          {detail.others.length > 0 ? (
            <div className="component-tokens-others">
              <p>이 토큰을 바꾸면 함께 바뀌는 컴포넌트 {detail.others.length}곳</p>
              <LimitedList items={detail.others} itemKey={(item) => item.component} label={`${read.name}의 영향을 받는 다른 컴포넌트`} limit={12}>
                {(item) => {
                  const id = componentSectionId(item.component);
                  return <a href={documentHref(tokensRoute, id)} onClick={(event) => onOpen(event, id)}>{item.label}</a>;
                }}
              </LimitedList>
            </div>
          ) : <p>이 토큰의 영향을 받는 다른 컴포넌트가 없습니다.</p>}
        </div>
      )}
    </details>
  );
}

function SourcePaths({ source, onOpen }: { source: RelatedToken; onOpen: OpenSection }) {
  return (
    <LimitedList items={source.paths} itemKey={(path) => path.names.join()} label={`${source.name}에서 이어지는 경로`} limit={3}>
      {(path) => (
        <>
          {path.names.map((name, index) => (
            <React.Fragment key={name}>
              {index > 0 && " → "}
              <TokenName name={name} current={source.name} onOpen={onOpen} />
            </React.Fragment>
          ))}
          {pathTheme(path) && ` · ${pathTheme(path)}`}
        </>
      )}
    </LimitedList>
  );
}

/** The tokens behind one component: those its CSS reads and those that decide their values. */
export function ComponentTokens({ component, label, filter, onFilter, values, theme, onOpen }: {
  component: string;
  label: string;
  filter: ComponentFilter;
  onFilter: (filter: ComponentFilter) => void;
  values: Values;
  theme: ThemeName;
  onOpen: OpenSection;
}) {
  const [read, sources] = React.useMemo(() => {
    const tokens = componentTokens(usageIndex, component);
    return [tokens, componentSources(tokenGraph, tokens)];
  }, [component]);
  const field = React.useRef<HTMLInputElement>(null);
  const document = componentDocument(component);
  const direct = read.filter((token) => token.kind === "direct").length;
  const entryOf = (name: string) => designTokensByName.get(name);
  const rows: Row[] = [
    ...read.flatMap((token) => { const entry = entryOf(token.name); return entry ? [{ entry, read: token }] : []; }),
    ...sources.flatMap((source) => { const entry = entryOf(source.name); return entry ? [{ entry, source }] : []; }),
  ];
  // A value can read a name tokens.json does not list. It is reported instead of being left out.
  const unknown = [...new Set([...read, ...sources].flatMap(({ name }) => tokenGraph.unknown.get(name) ?? []))];
  const needle = normalizeTokenSearch(filter.query.trim());
  const relationOf = (row: Row): Relation => ("source" in row ? "source" : row.read.kind === "direct" ? "direct" : "indirect");
  const shown = rows.filter((row) =>
    (filter.relation === "all" || relationOf(row) === filter.relation)
    && (!needle || row.entry.searchText.includes(needle)
      || ("read" in row && row.read.properties.some((property) => normalizeTokenSearch(property).includes(needle)))));
  const groups = tokenTopics
    .map((topic) => ({ topic: topic.value, rows: shown.filter((row) => row.entry.description.topic === topic.value) }))
    .filter((group) => group.rows.length);
  const options: { value: Relation; label: string }[] = [
    { value: "all", label: `전체 ${rows.length}` },
    { value: "direct", label: `직접 ${direct}` },
    { value: "indirect", label: `경유 ${read.length - direct}` },
    { value: "source", label: `상위 ${sources.length}` },
  ];
  if (!read.length) {
    return <p>{label}의 CSS에서 정적으로 확인한 토큰이 없습니다. {document && <a href={documentHref(document.route)}>{document.title} 문서</a>}에서 함께 쓰는 컴포넌트를 확인해주세요.</p>;
  }
  return (
    <>
      <p>
        {label}의 CSS가 읽는 토큰은 {read.length}개입니다. {direct}개는 속성에서 직접 읽고, {read.length - direct}개는 컴포넌트 변수나 대체값을 거칩니다. 이 토큰들의 값을 정하는 상위 토큰은 {sources.length}개입니다.
      </p>
      <p className="site-caption">
        이 컴포넌트의 CSS만 셉니다. 안에서 함께 쓰는 다른 컴포넌트의 토큰과 앱에서 추가한 스타일은 포함하지 않습니다.
      </p>
      {document && (
        <p className="design-tokens-back"><a href={documentHref(document.route)}>{document.title} 문서</a></p>
      )}
      <div className="component-tokens-filters">
        <TextField
          ref={field}
          label="토큰이나 CSS 속성 검색"
          type="search"
          placeholder="예: 색상, background, radius"
          autoComplete="off"
          value={filter.query}
          onChange={(event) => onFilter({ ...filter, query: event.target.value })}
        />
        <Segmented
          label="참조 방식"
          options={options}
          value={filter.relation}
          onValueChange={(relation) => onFilter({ ...filter, relation: relation as Relation })}
        />
      </div>
      <p role="status">{shown.length ? `${shown.length}개 토큰` : "검색 결과가 없습니다."}</p>
      {unknown.length > 0 && <p>토큰 목록에 없는 이름을 참조합니다: {unknown.join(", ")}</p>}
      {groups.map((group) => (
        <section key={group.topic} className="component-tokens-group" aria-label={`${tokenTopicLabel(group.topic)} 토큰`}>
          <h3 className="design-tokens-subtitle">{tokenTopicLabel(group.topic)} {group.rows.length}</h3>
          <ul className="component-tokens-rows">
            {group.rows.map((row) => (
              <li key={row.entry.id} data-token={row.entry.name} data-relation={relationOf(row)}>
                <RowHeading entry={row.entry} values={values} theme={theme} onOpen={onOpen} />
                {"read" in row ? (
                  <div className="component-tokens-relation">
                    <p><strong>{kindText[row.read.kind]}</strong> <code>{row.read.properties.join(", ")}</code></p>
                    <ReadDetails component={component} read={row.read} onOpen={onOpen} />
                  </div>
                ) : (
                  <div className="component-tokens-relation">
                    <p><strong>상위 토큰</strong> 아래 경로로 {label}에 전달됩니다.</p>
                    <SourcePaths source={row.source} onOpen={onOpen} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!shown.length && (
        <Button
          variant="outline"
          color="secondary"
          size="sm"
          onClick={() => {
            onFilter({ query: "", relation: "all" });
            field.current?.focus();
          }}
        >
          검색 조건 초기화
        </Button>
      )}
    </>
  );
}
