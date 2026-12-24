import * as React from "react";
import {
  Button,
  CodeBlock,
  EmptyState,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TextField,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { documentHref, parseDocumentHash } from "../../../document-routes";
import { packageVersionLabel, publishedVersion } from "../../../published-version";
import { DocumentationSource } from "../../../published-version-notice";
import { documentFocusRequestEvent } from "../../../shell";
import {
  designTokenCatalog,
  designTokenDocument,
  designTokenMeasureRequests,
  designTokenRoots,
  designTokensById,
  designTokensByName,
} from "../../../design-tokens/catalog";
import { webReactImplementation } from "../../../design-tokens/implementations";
import { overrideScopeLabels, tokenRoleLabel, tokenRoles, tokenTierLabels, tokenTopicLabel, tokenTopics } from "../../../design-tokens/metadata";
import { sameAsDefault, variantMeasureId, type Measurement } from "../../../design-tokens/measure";
import {
  aliasChain,
  aliasOf,
  allFilter,
  formatTokenType,
  formatTokenValue,
  isTokenSectionId,
  sameAcrossThemes,
  searchTokenCatalog,
  tokenAccessExample,
  type ThemeName,
  type ThemedValue,
  type TokenCatalogEntry,
} from "../../../design-tokens/model";
import { useCurrentTokenValues } from "../../../design-tokens/use-current-values";

const route = "foundations/tokens";
const units = designTokenDocument.units;
const themeLabels: Record<ThemeName, string> = { light: "라이트", dark: "다크" };
type Values = ReadonlyMap<string, Measurement>;

// The hash keeps the open token, so a shared or reloaded address opens the same detail.
const subscribeHash = (callback: () => void) => {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
};
const readSection = () => parseDocumentHash(location.hash).section ?? "";
const listLinkId = (id: string) => `${id}-link`;
const isStandardClick = (event: React.MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/*
 * The list keeps its query, filters, scroll position and the token it opened on its own
 * history entry, so Back restores them without one entry per keystroke. A detail entry
 * records how many entries back the list is, so 목록으로 returns there; a detail opened
 * in a new tab or from an address has none and opens the full list instead.
 */
type ListState = { query: string; topic: string; role: string; scrollY: number; selected: string };
const emptyList: ListState = { query: "", topic: allFilter, role: allFilter, scrollY: 0, selected: "" };
const listKey = "designTokens";
const detailKey = "designTokenDetail";
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : {};
const validTopic = (value: string) => (tokenTopics.some(topic => topic.value === value) ? value : allFilter);
const validRole = (value: string, topic: string) =>
  tokenRoles.some(role => role.value === value && (topic === allFilter || role.topic === topic)) ? value : allFilter;
function savedList(): ListState | null {
  const saved = record(history.state)[listKey];
  if (!saved || typeof saved !== "object") return null;
  const value = record(saved);
  const text = (key: keyof ListState) => (typeof value[key] === "string" ? (value[key] as string) : "");
  const topic = validTopic(text("topic"));
  const scrollY = typeof value.scrollY === "number" && Number.isFinite(value.scrollY) ? value.scrollY : 0;
  return { query: text("query"), topic, role: validRole(text("role"), topic), scrollY, selected: text("selected") };
}
const mergeHistoryState = (patch: Record<string, unknown>) =>
  history.replaceState({ ...record(history.state), ...patch }, "");
const detailDepth = () => {
  const depth = record(record(history.state)[detailKey]).depth;
  return typeof depth === "number" && Number.isInteger(depth) && depth > 0 ? depth : 0;
};
// Set by a link click and written on the detail entry once the hash has changed.
let pendingDetail: { id: string; depth: number } | null = null;

const currentTheme = (): ThemeName => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function DefaultText({ value, entry }: { value: ThemedValue; entry: TokenCatalogEntry }) {
  const text = formatTokenValue(value.value, entry.type, units);
  if (text !== null) return <code className="design-tokens-value">{text}</code>;
  // An expression the generator cannot compute keeps its CSS and the reason, never a guess.
  return (
    <span className="design-tokens-reason">
      계산할 수 없음 · {value.reason ?? "이유가 기록되지 않았습니다."} · <code>{value.css}</code>
    </span>
  );
}

/** Light and dark defaults, shown once when both themes have the same value. */
function DefaultItems({ entry }: { entry: TokenCatalogEntry }) {
  if (entry.root) {
    if (sameAcrossThemes(entry.root)) {
      return (
        <div>
          <dt>기본값 (라이트·다크 같음)</dt>
          <dd><DefaultText value={entry.root.light} entry={entry} /></dd>
        </div>
      );
    }
    return (
      <>
        {(["light", "dark"] as const).map(theme => (
          <div key={theme}>
            <dt>{themeLabels[theme]} 기본값</dt>
            <dd><DefaultText value={entry.root![theme]} entry={entry} /></dd>
          </div>
        ))}
      </>
    );
  }
  if (entry.sized) {
    const same = entry.sized.variants.every(sameAcrossThemes);
    const summary = (theme: ThemeName) => entry.sized!.variants
      .map(variant => `${variant.size} ${formatTokenValue(variant[theme].value, entry.type, units) ?? "계산할 수 없음"}`)
      .join(" · ");
    return same ? (
      <div>
        <dt>크기별 기본값 (라이트·다크 같음)</dt>
        <dd><code className="design-tokens-value">{summary("light")}</code></dd>
      </div>
    ) : (
      <>
        {(["light", "dark"] as const).map(theme => (
          <div key={theme}>
            <dt>{themeLabels[theme]} 크기별 기본값</dt>
            <dd><code className="design-tokens-value">{summary(theme)}</code></dd>
          </div>
        ))}
      </>
    );
  }
  return (
    <div>
      <dt>기본값</dt>
      <dd>{webReactImplementation.label}가 아닌 구현은 값을 제공하지 않습니다.</dd>
    </div>
  );
}

function ChangedMark({ entry, value, measurement }: { entry: TokenCatalogEntry; value: ThemedValue; measurement?: Measurement }) {
  const same = sameAsDefault(entry.type, value.value, measurement?.text ?? null);
  return same === false ? <span className="design-tokens-changed">기본값과 다름</span> : null;
}

/** The value the browser computes now, in the current theme and settings. */
function CurrentText({ entry, values, theme }: { entry: TokenCatalogEntry; values: Values; theme: ThemeName }) {
  if (entry.sized) {
    return (
      <code className="design-tokens-value">
        {entry.sized.variants
          .map(variant => `${variant.size} ${values.get(variantMeasureId(entry.id, variant.size))?.text ?? "계산할 수 없음"}`)
          .join(" · ")}
      </code>
    );
  }
  const measurement = values.get(entry.id);
  if (!measurement) return <span className="design-tokens-reason">측정 중</span>;
  if (measurement.text === null) return <span className="design-tokens-reason">계산할 수 없음</span>;
  return (
    <>
      <code className="design-tokens-value">{measurement.text}</code>
      {entry.root && <ChangedMark entry={entry} value={entry.root[theme]} measurement={measurement} />}
    </>
  );
}

function TokenPreview({ entry }: { entry: TokenCatalogEntry }) {
  const variable = `var(${entry.name})`;
  const { role, topic } = entry.description;
  let preview: React.ReactNode = null;
  if (entry.support !== "supported") preview = null;
  else if (entry.type === "color") preview = <span className="design-tokens-swatch" style={{ background: variable }} />;
  else if (entry.type === "shadow") preview = <span className="design-tokens-shadow" style={{ boxShadow: variable }} />;
  else if (role === "font-family") preview = <span className="design-tokens-sample" style={{ fontFamily: variable }}>Aa가</span>;
  else if (role === "font-weight") preview = <span className="design-tokens-sample" style={{ fontWeight: variable }}>가</span>;
  else if (role === "font-size") preview = <span className="design-tokens-sample" style={{ fontSize: variable }}>가</span>;
  else if (entry.sized) {
    // A size has no variable of its own, so the bar computes the same expression at medium.
    const medium = entry.sized.variants.find(variant => variant.size === "md");
    preview = <span className="design-tokens-bar" style={{ inlineSize: medium?.light.css }} />;
  } else if (entry.type === "dimension" && topic !== "typography") preview = <span className="design-tokens-bar" style={{ inlineSize: variable }} />;
  else if (entry.type === "duration" || entry.type === "easing") preview = <span className="design-tokens-glyph">ms</span>;
  else if (topic === "layer") preview = <span className="design-tokens-glyph">z</span>;
  return <span className="design-tokens-preview" aria-hidden="true">{preview}</span>;
}

/** The release `npm install` gives, apart from the documentation commit the token data comes from. */
function SourceSummary() {
  const implementation = webReactImplementation;
  return (
    <>
      <dl className="design-tokens-source">
        <div>
          <dt>구현</dt>
          <dd>{implementation.label}</dd>
        </div>
        <div>
          <dt>게시 패키지</dt>
          <dd>
            <code>{implementation.packageName}</code> {publishedVersion ? packageVersionLabel : "· 게시 정보가 없는 개발 빌드"}
          </dd>
        </div>
        <div>
          <dt>문서 기준</dt>
          <dd><DocumentationSource /></dd>
        </div>
        <div>
          <dt>기준 데이터</dt>
          <dd><code>{implementation.publicPath}</code> · <code>{implementation.source}</code>에서 생성</dd>
        </div>
      </dl>
    </>
  );
}

function TokenName({ name, current, onOpen }: { name: string; current: string; onOpen: (event: React.MouseEvent, id: string) => void }) {
  const target = designTokensByName.get(name);
  if (name === current || !target) return <code>{name}</code>;
  return (
    <a href={documentHref(route, target.id)} onClick={event => onOpen(event, target.id)}>
      <code>{name}</code>
    </a>
  );
}

/** --ids-primary → --ids-color-brand-500 → --ids-color-blue-500 and the CSS the chain ends with. */
function ReferencePath({ entry, theme, onOpen }: { entry: TokenCatalogEntry; theme: ThemeName; onOpen: (event: React.MouseEvent, id: string) => void }) {
  const { names, css } = aliasChain(designTokenRoots, entry.name, entry.root![theme], theme);
  return (
    <span className="design-tokens-path">
      {names.map((name, index) => (
        <React.Fragment key={name}>
          {index > 0 && " → "}
          <TokenName name={name} current={entry.name} onOpen={onOpen} />
        </React.Fragment>
      ))}
      {" = "}
      <code>{css}</code>
    </span>
  );
}

type CopyState = { message: string; copy: (text: string) => void };
function useCopy(): CopyState {
  const [message, setMessage] = React.useState("");
  const copy = React.useCallback(async (text: string) => {
    try {
      if (!navigator.clipboard) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(text);
      setMessage(`복사했습니다: ${text}`);
    } catch {
      setMessage("복사하지 못했습니다. 브라우저의 클립보드 권한을 확인하세요.");
    }
  }, []);
  return { message, copy: text => void copy(text) };
}

// Only a token detail needs the full list of CSS declarations and source locations.
type UsageView = typeof import("./token-usage").TokenUsageDetails;
function TokenUsage({ name }: { name: string }) {
  const [Details, setDetails] = React.useState<UsageView | null>(null);
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => {
    let active = true;
    import("./token-usage").then(({ TokenUsageDetails }) => {
      if (active) setDetails(() => TokenUsageDetails);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  if (Details) return <Details name={name} />;
  return failed
    ? <p role="alert">사용처를 불러오지 못했습니다. <button type="button" onClick={() => location.reload()}>새로고침</button></p>
    : <p role="status">패키지 CSS 사용처를 불러오는 중입니다.</p>;
}

function TokenDetail({
  entry, values, theme, onBack, onOpen,
}: {
  entry: TokenCatalogEntry;
  values: Values;
  theme: ThemeName;
  onBack: (event: React.MouseEvent) => void;
  onOpen: (event: React.MouseEvent, id: string) => void;
}) {
  const { message, copy } = useCopy();
  const { description } = entry;
  const root = entry.root;
  const measurement = root ? values.get(entry.id) : undefined;
  const access = tokenAccessExample(entry, units);
  const sameCss = root ? root.light.css === root.dark.css : true;
  const chains = root ? (["light", "dark"] as const).map(theme => aliasChain(designTokenRoots, entry.name, root[theme], theme)) : [];
  const sameChain = chains.length === 2 && JSON.stringify(chains[0]) === JSON.stringify(chains[1]);
  // An alias shows its tokens in the reference path; expressions and sizes list them.
  const expressions = root
    ? [root.light, root.dark].filter(value => !aliasOf(value.css))
    : (entry.sized?.variants ?? []).flatMap(variant => [variant.light, variant.dark]);
  const references = [...new Set(expressions.flatMap(value => value.references))];
  return (
    <Section
      id={entry.id}
      title={entry.name}
      description={`${description.label} · ${tokenTopicLabel(description.topic)} / ${tokenRoleLabel(description.role)}`}
    >
      <p className="design-tokens-back">
        <a href={documentHref(route)} onClick={onBack}>목록으로</a>
      </p>
      <SourceSummary />
      <p className="design-tokens-description">{description.description}</p>
      <dl className="design-tokens-detail">
        <div>
          <dt>분류</dt>
          <dd>{tokenTopicLabel(description.topic)} · {tokenRoleLabel(description.role)}</dd>
        </div>
        <div>
          <dt>형식</dt>
          <dd>{formatTokenType(entry.type, units)}</dd>
        </div>
        <DefaultItems entry={entry} />
        {root && (
          <div>
            <dt>현재값 ({themeLabels[theme]})</dt>
            <dd>
              {measurement?.text
                ? <><code className="design-tokens-value">{measurement.text}</code><ChangedMark entry={entry} value={root[theme]} measurement={measurement} /></>
                : <span className="design-tokens-reason">계산할 수 없음{measurement?.reason ? ` · ${measurement.reason}` : ""}</span>}
              {measurement && <span className="design-tokens-location">측정 위치: {measurement.location}</span>}
            </dd>
          </div>
        )}
        {root && (sameCss ? (
          <div>
            <dt>CSS 식</dt>
            <dd><code>{root.light.css}</code></dd>
          </div>
        ) : (["light", "dark"] as const).map(theme => (
          <div key={`css-${theme}`}>
            <dt>{themeLabels[theme]} CSS 식</dt>
            <dd><code>{root[theme].css}</code></dd>
          </div>
        )))}
        {root && (sameChain ? (
          <div>
            <dt>참조 경로</dt>
            <dd><ReferencePath entry={entry} theme="light" onOpen={onOpen} /></dd>
          </div>
        ) : (["light", "dark"] as const).map(theme => (
          <div key={`path-${theme}`}>
            <dt>{themeLabels[theme]} 참조 경로</dt>
            <dd><ReferencePath entry={entry} theme={theme} onOpen={onOpen} /></dd>
          </div>
        )))}
        {references.length > 0 && (
          <div>
            <dt>계산에 쓰인 토큰</dt>
            <dd>
              {references.map((name, index) => (
                <React.Fragment key={name}>
                  {index > 0 && ", "}
                  <TokenName name={name} current={entry.name} onOpen={onOpen} />
                </React.Fragment>
              ))}
            </dd>
          </div>
        )}
        <div>
          <dt>선언 위치</dt>
          <dd>
            {entry.scope?.kind === "root"
              ? (entry.category === "color" && description.role !== "palette") || entry.category === "elevation"
                ? <>라이트 <code>{entry.scope.themes.light}</code> · 다크 <code>{entry.scope.themes.dark}</code></>
                : <code>:root</code>
              : entry.scope?.kind === "sizes"
              ? "컨트롤의 size마다 계산하며 CSS 변수로 공개하지 않습니다. 계산에 쓰인 토큰을 바꾸면 함께 바뀝니다."
              : "이 구현은 값을 제공하지 않습니다."}
          </dd>
        </div>
        {root && (
          <>
            <div>
              <dt>단계</dt>
              <dd>{tokenTierLabels[description.tier]}</dd>
            </div>
            <div>
              <dt>바꿀 수 있는 범위</dt>
              <dd>{overrideScopeLabels[description.override]}</dd>
            </div>
          </>
        )}
      </dl>
      {entry.sized && (
        <TableContainer label={`${entry.name} 크기별 값`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">크기</TableHeaderCell>
                <TableHeaderCell scope="col">기본값</TableHeaderCell>
                <TableHeaderCell scope="col">현재값 ({themeLabels[theme]})</TableHeaderCell>
                <TableHeaderCell scope="col">CSS 식</TableHeaderCell>
                <TableHeaderCell scope="col">tokens.json 경로</TableHeaderCell>
                <TableHeaderCell scope="col">복사</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entry.sized.variants.map(variant => {
                const measured = values.get(variantMeasureId(entry.id, variant.size));
                return (
                  <TableRow key={variant.size}>
                    <TableCell>{variant.size}</TableCell>
                    <TableCell>
                      {sameAcrossThemes(variant)
                        ? <DefaultText value={variant.light} entry={entry} />
                        : <>라이트 <DefaultText value={variant.light} entry={entry} /> · 다크 <DefaultText value={variant.dark} entry={entry} /></>}
                    </TableCell>
                    <TableCell>
                      {measured?.text
                        ? <><code className="design-tokens-value">{measured.text}</code><ChangedMark entry={entry} value={variant[theme]} measurement={measured} /></>
                        : <span className="design-tokens-reason">계산할 수 없음{measured?.reason ? ` · ${measured.reason}` : ""}</span>}
                    </TableCell>
                    <TableCell><code>{variant[theme].css}</code></TableCell>
                    <TableCell><code>{variant.path}</code></TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="outline"
                        color="secondary"
                        size="sm"
                        disabled={!measured?.text}
                        aria-label={`${variant.size} 현재값 복사`}
                        onClick={() => measured?.text && copy(measured.text)}
                      >
                        현재값
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {root && (
        <div className="design-tokens-copy">
          <Button type="button" variant="outline" color="secondary" size="sm" onClick={() => copy(entry.name)}>
            변수 이름 복사
          </Button>
          <Button type="button" variant="outline" color="secondary" size="sm" onClick={() => copy(`var(${entry.name})`)}>
            var() 복사
          </Button>
          <Button
            type="button"
            variant="outline"
            color="secondary"
            size="sm"
            disabled={!measurement?.text}
            onClick={() => measurement?.text && copy(measurement.text)}
          >
            현재값 복사
          </Button>
        </div>
      )}
      {root && !measurement?.text && (
        <p className="design-tokens-reason">현재값을 계산할 수 없어 복사하지 않습니다. CSS 식과 이유를 확인하세요.</p>
      )}
      <p className="design-tokens-copy-status" role="status">{message}</p>
      {root && <TokenUsage name={entry.name} />}
      <h3 className="design-tokens-subtitle">관련 문서</h3>
      <ul className="design-tokens-links">
        {description.examples.map(example => (
          <li key={example.route}>
            <a href={documentHref(example.route)}>{example.label}</a>
          </li>
        ))}
      </ul>
      {description.components && description.components.length > 0 && (
        <p className="design-tokens-components">관련 컴포넌트: {description.components.join(", ")}</p>
      )}
      {access && (
        <>
          <h3 className="design-tokens-subtitle">패키지에서 읽기</h3>
          <CodeBlock code={access} language="ts" wrap aria-label={`${entry.name}을 tokens.json에서 읽는 예시`} />
        </>
      )}
    </Section>
  );
}

function TokenNotFound({ id }: { id: string }) {
  return (
    <Section id={id} title="토큰을 찾을 수 없습니다" description="주소의 토큰 ID가 지금 토큰 목록에 없습니다.">
      <p>
        요청한 ID: <code>{id}</code>
      </p>
      <p>토큰 이름이 바뀌었거나 이 구현이 제공하지 않는 토큰일 수 있습니다.</p>
      <p className="design-tokens-back">
        <a href={documentHref(route)}>전체 토큰 목록 보기</a>
      </p>
    </Section>
  );
}

const packageExample = `import tokens from '@idenflu/idf-ui-react/tokens.json' with { type: 'json' };

const theme = element.closest('[data-theme]')?.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
const gap = tokens.space['--ids-space-06'][theme].value; // px 숫자
const shadow = tokens.elevation['--ids-shadow-popup'][theme].value; // 그림자 층 배열
const controlHeight = tokens.control.sizes.md.height[theme].value; // size="md" 컨트롤의 높이`;

export function DesignTokensDemos() {
  const section = React.useSyncExternalStore(subscribeHash, readSection);
  const detailId = isTokenSectionId(section) ? section : "";
  const [initial] = React.useState(() => (detailId ? null : savedList()) ?? emptyList);
  const [query, setQuery] = React.useState(initial.query);
  const [topic, setTopic] = React.useState(initial.topic);
  const [role, setRole] = React.useState(initial.role);
  const [notice, setNotice] = React.useState("");
  const values = useCurrentTokenValues(designTokenMeasureRequests);
  const theme = currentTheme();
  const search = React.useRef<HTMLInputElement>(null);
  const saveTimer = React.useRef(0);
  const previousDetail = React.useRef(detailId);
  const shown = React.useMemo(() => searchTokenCatalog(designTokenCatalog, { query, topic, role }), [query, topic, role]);

  // Moving between the list and a detail keeps one mounted page, so restore the list here.
  React.useLayoutEffect(() => {
    const previous = previousDetail.current;
    previousDetail.current = detailId;
    if (detailId) {
      if (pendingDetail?.id === detailId) mergeHistoryState({ [detailKey]: { depth: pendingDetail.depth } });
      pendingDetail = null;
      return;
    }
    if (!previous) return;
    const saved = savedList() ?? emptyList;
    setQuery(saved.query);
    setTopic(saved.topic);
    setRole(saved.role);
    setNotice("");
  }, [detailId]);

  // The shell asks before focusing the page heading; a list returning from a token takes over.
  React.useEffect(() => {
    const restore = (event: Event) => {
      if ((event as CustomEvent<{ route?: string }>).detail?.route !== route || readSection()) return;
      const saved = savedList();
      if (!saved?.selected) return;
      event.preventDefault();
      window.scrollTo(0, saved.scrollY);
      const link = document.getElementById(listLinkId(saved.selected));
      if (link) {
        link.focus({ preventScroll: true });
        const bounds = link.getBoundingClientRect();
        if (bounds.top < 0 || bounds.bottom > window.innerHeight) link.scrollIntoView({ block: "center" });
        return;
      }
      const name = designTokensById.get(saved.selected)?.name ?? saved.selected;
      setNotice(`이전에 연 ${name} 토큰은 지금 검색 조건에 맞지 않아 목록에 없습니다. 검색어나 필터를 바꾸면 다시 찾을 수 있습니다.`);
      search.current?.focus({ preventScroll: true });
      search.current?.scrollIntoView({ block: "center" });
    };
    document.addEventListener(documentFocusRequestEvent, restore);
    return () => document.removeEventListener(documentFocusRequestEvent, restore);
  }, []);

  // Typing replaces the list's history entry after a pause instead of adding entries.
  React.useEffect(() => {
    if (detailId) return;
    const timer = window.setTimeout(() => {
      if (readSection()) return;
      const saved = savedList() ?? emptyList;
      if (saved.query === query && saved.topic === topic && saved.role === role) return;
      mergeHistoryState({ [listKey]: { ...saved, query, topic, role, scrollY: window.scrollY } });
    }, 400);
    saveTimer.current = timer;
    return () => window.clearTimeout(timer);
  }, [detailId, query, topic, role]);

  const openFromList = (event: React.MouseEvent, id: string) => {
    if (!isStandardClick(event)) return;
    window.clearTimeout(saveTimer.current);
    mergeHistoryState({ [listKey]: { query, topic, role, scrollY: window.scrollY, selected: id } });
    pendingDetail = { id, depth: 1 };
  };
  const openFromDetail = (event: React.MouseEvent, id: string) => {
    if (!isStandardClick(event)) return;
    const depth = detailDepth();
    pendingDetail = { id, depth: depth ? depth + 1 : 0 };
  };
  const backToList = (event: React.MouseEvent) => {
    if (!isStandardClick(event)) return;
    const depth = detailDepth();
    if (!depth) return;
    event.preventDefault();
    history.go(-depth);
  };
  const resetFilters = () => {
    setQuery("");
    setTopic(allFilter);
    setRole(allFilter);
    setNotice("");
    search.current?.focus();
  };

  if (detailId) {
    const entry = designTokensById.get(detailId);
    return entry
      ? <TokenDetail key={entry.id} entry={entry} values={values} theme={theme} onBack={backToList} onOpen={openFromDetail} />
      : <TokenNotFound id={detailId} />;
  }

  const topicOptions = [{ value: allFilter, label: "전체 분류" }, ...tokenTopics.map(item => ({ value: item.value, label: item.label }))];
  const roleOptions = [
    { value: allFilter, label: "전체 역할" },
    ...tokenRoles
      .filter(item => topic === allFilter || item.topic === topic)
      .map(item => ({ value: item.value, label: topic === allFilter ? `${tokenTopicLabel(item.topic)} · ${item.label}` : item.label })),
  ];
  return (
    <>
      <Section
        id="design-tokens-search"
        title="토큰 찾기"
        description="토큰 이름, 한글 이름이나 영어 단어로 찾고 분류와 역할로 좁힙니다. 이름을 누르면 계산식, 참조 경로와 바꿀 수 있는 범위를 볼 수 있습니다."
      >
        <SourceSummary />
        <div className="design-tokens-filters">
          <TextField
            ref={search}
            id="design-tokens-query"
            className="design-tokens-query"
            label="토큰 검색"
            type="search"
            placeholder="예: --ids-primary, 주요 색상, spacing"
            autoComplete="off"
            aria-describedby="design-tokens-status"
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              setNotice("");
            }}
            onKeyDown={event => {
              if (event.key === "Escape" && query) {
                event.preventDefault();
                event.stopPropagation();
                setQuery("");
              }
            }}
          />
          <Select
            label="분류"
            value={topic}
            options={topicOptions}
            checkbox={false}
            onValueChange={value => {
              const next = validTopic(value);
              setTopic(next);
              setRole(previous => validRole(previous, next));
              setNotice("");
            }}
          />
          <Select
            label="역할"
            value={role}
            options={roleOptions}
            checkbox={false}
            onValueChange={value => {
              setRole(validRole(value, topic));
              setNotice("");
            }}
          />
        </div>
        <div className="design-tokens-status" id="design-tokens-status" role="status">
          <p>{shown.length ? `${shown.length}개 토큰` : "검색 결과가 없습니다."}</p>
          {notice && <p className="design-tokens-notice">{notice}</p>}
        </div>
        {shown.length ? (
          <ul className="design-tokens-list" aria-label="토큰 목록">
            {shown.map(entry => (
              <li className="design-tokens-row" key={entry.id} data-token={entry.name}>
                <TokenPreview entry={entry} />
                <div className="design-tokens-heading">
                  <a
                    id={listLinkId(entry.id)}
                    className="design-tokens-link"
                    href={documentHref(route, entry.id)}
                    onClick={event => openFromList(event, entry.id)}
                  >
                    <code>{entry.name}</code>
                  </a>
                  <span className="design-tokens-label">{entry.description.label}</span>
                </div>
                <dl className="design-tokens-values">
                  <DefaultItems entry={entry} />
                  <div>
                    <dt>현재값 ({themeLabels[theme]})</dt>
                    <dd><CurrentText entry={entry} values={values} theme={theme} /></dd>
                  </div>
                  <div className="design-tokens-usage">
                    <dt>용도</dt>
                    <dd>{entry.description.description}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            className="design-tokens-empty"
            size="sm"
            titleAs="p"
            title="조건에 맞는 토큰이 없습니다"
            description="다른 이름이나 단어로 찾거나 분류와 역할을 전체로 바꿔 보세요."
            actions={
              <Button type="button" variant="outline" color="secondary" size="sm" onClick={resetFilters}>
                검색 조건 초기화
              </Button>
            }
          />
        )}
      </Section>
      <Section
        id="design-tokens-values"
        title="기본값과 현재값"
        description="기본값은 styles.css만 불러온 앱의 값이고, 현재값은 이 문서에서 브라우저가 지금 계산한 값입니다."
      >
        <p className="site-caption">
          기본값은 공개 tokens.json(스키마 버전 2)에서 테마별로 읽습니다. 현재값은 문서의 화면 조정, 테마, 브라우저 글자 크기와 앱의 재정의를 반영하므로 기본값과 다를 수 있습니다. 크기별 컨트롤 높이와 좌우 패딩은 CSS 변수로 공개하지 않으므로 tokens.json의 CSS 식으로 계산합니다.
        </p>
        <p className="site-caption">
          생성기가 계산할 수 없는 식은 값을 추측하지 않고 이유와 CSS 식을 함께 보여주며, 브라우저가 계산하지 못한 현재값은 복사하지 않습니다.
        </p>
      </Section>
      <Section
        id="design-tokens-package"
        title="패키지에서 읽기"
        description="캔버스나 차트처럼 CSS 변수를 바로 읽기 어려운 코드는 공개 tokens.json에서 기본값을 읽습니다."
      >
        <CodeBlock code={packageExample} language="ts" wrap aria-label="tokens.json에서 토큰을 읽는 예시" />
        <p className="site-caption">
          앱이 재정의한 값은 JSON에 없으므로 DOM이 있는 화면에서는 getComputedStyle로 현재값을 읽습니다.
        </p>
      </Section>
    </>
  );
}
