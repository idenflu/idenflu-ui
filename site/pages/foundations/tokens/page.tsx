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
  designTokenMeasureRequests,
  designTokenRoots,
  designTokensById,
  designTokensByName,
} from "../../../design-tokens/catalog";
import { webReactImplementation } from "../../../design-tokens/implementations";
import { overrideScopeLabels, tokenRoleLabel, tokenRoles, tokenTierLabels, tokenTopicLabel, tokenTopics } from "../../../design-tokens/metadata";
import { variantMeasureId } from "../../../design-tokens/measure";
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
  type TokenCatalogEntry,
} from "../../../design-tokens/model";
import { componentListId, componentOfSection, isComponentSectionId } from "../../../design-tokens/relations";
import { componentDocuments, componentLabel, sharedComponent } from "../../../design-tokens/usage";
import { useCurrentTokenValues } from "../../../design-tokens/use-current-values";
import {
  ChangedMark, CurrentText, DefaultText, isStandardClick, themeLabels, TokenName, TokenPreview, tokensRoute as route, units,
  type OpenSection, type Values,
} from "./token-parts";

// The hash keeps the open token, so a shared or reloaded address opens the same detail.
const subscribeHash = (callback: () => void) => {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
};
const readSection = () => parseDocumentHash(location.hash).section ?? "";
const listLinkId = (id: string) => `${id}-link`;
const knownComponents = [...Object.keys(componentDocuments), sharedComponent];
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
/** Which list a detail was opened from, and how many entries back it is. */
type ListKind = "tokens" | "components";
type DetailOrigin = { depth: number; list: ListKind };
const detailOrigin = (): DetailOrigin => {
  const { depth, list } = record(record(history.state)[detailKey]);
  return {
    depth: typeof depth === "number" && Number.isInteger(depth) && depth > 0 ? depth : 0,
    list: list === "components" ? "components" : "tokens",
  };
};
// Set by a link click and written on the detail entry once the hash has changed.
let pendingDetail: { id: string } & DetailOrigin | null = null;

/*
 * The component list and a component's tokens keep their search and the opened row on their own
 * history entries too. The rows load on demand, so the first visit starts at the heading.
 */
type ComponentState = { query: string; relation: string; scrollY: number; selected: string };
const componentKey = "designTokenComponents";
function savedComponents(): ComponentState {
  const value = record(record(history.state)[componentKey]);
  const text = (key: string) => (typeof value[key] === "string" ? (value[key] as string) : "");
  const scrollY = typeof value.scrollY === "number" && Number.isFinite(value.scrollY) ? value.scrollY : 0;
  return { query: text("query"), relation: text("relation") || allFilter, scrollY, selected: text("selected") };
}

const currentTheme = (): ThemeName => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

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

/** --ids-primary → --ids-color-brand-500 → --ids-color-blue-500 and the CSS the chain ends with. */
function ReferencePath({ entry, theme, onOpen }: { entry: TokenCatalogEntry; theme: ThemeName; onOpen: OpenSection }) {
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

/** Loads a part of this page once and gives it back at once on later visits. */
function lazyPart<T>(load: () => Promise<T>) {
  let loaded: T | null = null;
  return function useLazyPart(active = true): { part: T | null; failed: boolean } {
    const [part, setPart] = React.useState<T | null>(loaded);
    const [failed, setFailed] = React.useState(false);
    React.useEffect(() => {
      if (!active || loaded) return;
      let mounted = true;
      load().then(module => {
        loaded = module;
        if (mounted) setPart(module);
      }).catch(() => { if (mounted) setFailed(true); });
      return () => { mounted = false; };
    }, [active]);
    return { part: part ?? loaded, failed };
  };
}
// Only the details and the component views need the usage index with its source locations.
const useTokenUsage = lazyPart(() => import("./token-usage"));
const useComponentTokens = lazyPart(() => import("./component-tokens"));

function LoadingPart({ failed, name }: { failed: boolean; name: string }) {
  return failed
    ? <p role="alert">{name} 불러오지 못했습니다. <button type="button" onClick={() => location.reload()}>새로고침</button></p>
    : <p role="status">{name} 불러오는 중입니다.</p>;
}

function TokenUsage({ name, onOpen }: { name: string; onOpen: OpenSection }) {
  const { part, failed } = useTokenUsage();
  return part ? <part.TokenUsageDetails name={name} onOpen={onOpen} /> : <LoadingPart failed={failed} name="패키지 CSS 사용처를" />;
}

/**
 * The two ways into the same tokens. Links, so each has an address and works with Back.
 * The document search reads the label, so 컴포넌트별 토큰 finds this section.
 */
function TokenViews({ current }: { current: ListKind }) {
  return (
    <nav className="token-views" aria-label="전체 토큰과 컴포넌트별 토큰">
      <a href={documentHref(route)} aria-current={current === "tokens" ? "page" : undefined}>토큰으로 찾기</a>
      <a href={documentHref(route, componentListId)} aria-current={current === "components" ? "page" : undefined}>컴포넌트로 찾기</a>
    </nav>
  );
}

/** The component list, or one component when the address names it. */
function ComponentTokensView({ section, values, theme, onOpen, onBack }: {
  section: string;
  values: Values;
  theme: ThemeName;
  onOpen: OpenSection;
  onBack: (event: React.MouseEvent, list: ListKind) => void;
}) {
  const { part, failed } = useComponentTokens();
  const component = isComponentSectionId(section) ? componentOfSection(section, knownComponents) : null;
  const [saved] = React.useState(savedComponents);
  const [query, setQuery] = React.useState(saved.query);
  const [relation, setRelation] = React.useState(saved.relation);
  const latest = React.useRef({ query, relation });
  latest.current = { query, relation };
  // Typing replaces this entry after a pause, as the token list does.
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const current = savedComponents();
      if (readSection() !== section || (current.query === query && current.relation === relation)) return;
      mergeHistoryState({ [componentKey]: { ...current, query, relation } });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [section, query, relation]);
  const open: OpenSection = (event, id) => {
    if (isStandardClick(event)) {
      const link = event.currentTarget.id;
      mergeHistoryState({ [componentKey]: { ...latest.current, scrollY: window.scrollY, selected: link } });
    }
    onOpen(event, id);
  };
  if (section === componentListId) {
    return (
      <Section
        // The address, not the constant: search indexes only sections every visit shows.
        id={section}
        title="컴포넌트로 토큰 찾기"
        description="컴포넌트를 고르면 CSS가 읽는 토큰과 그 값을 정하는 토큰을 함께 보여줍니다. 토큰에서 다른 컴포넌트로 이어서 이동할 수 있습니다."
      >
        <TokenViews current="components" />
        {part ? <part.ComponentList query={query} onQuery={setQuery} onOpen={open} /> : <LoadingPart failed={failed} name="컴포넌트 목록을" />}
      </Section>
    );
  }
  const back = (
    <p className="design-tokens-back">
      <a href={documentHref(route, componentListId)} onClick={event => onBack(event, "components")}>컴포넌트 목록으로</a>
    </p>
  );
  if (!component) {
    return (
      <Section id={section} title="컴포넌트를 찾을 수 없습니다" description="주소의 컴포넌트가 지금 목록에 없습니다.">
        {back}
        <p>요청한 ID: <code>{section}</code></p>
      </Section>
    );
  }
  const label = componentLabel(component);
  const filter = { query, relation: part?.relations.find(item => item === relation) ?? ("all" as const) };
  return (
    <Section id={section} title={`${label}의 토큰`} description="이 컴포넌트의 모양을 정하는 디자인 토큰과 값이 전달되는 경로입니다.">
      {back}
      {part ? (
        <part.ComponentTokens
          component={component}
          label={label}
          filter={filter}
          onFilter={next => { setQuery(next.query); setRelation(next.relation); }}
          values={values}
          theme={theme}
          onOpen={open}
        />
      ) : <LoadingPart failed={failed} name="컴포넌트의 토큰을" />}
    </Section>
  );
}

function TokenDetail({
  entry, values, theme, onBack, onOpen,
}: {
  entry: TokenCatalogEntry;
  values: Values;
  theme: ThemeName;
  onBack: (event: React.MouseEvent) => void;
  onOpen: OpenSection;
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
      {root && <TokenUsage name={entry.name} onOpen={onOpen} />}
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
  const componentSection = section === componentListId || isComponentSectionId(section) ? section : "";
  const away = detailId || componentSection;
  const [initial] = React.useState(() => (away ? null : savedList()) ?? emptyList);
  const [query, setQuery] = React.useState(initial.query);
  const [topic, setTopic] = React.useState(initial.topic);
  const [role, setRole] = React.useState(initial.role);
  const [notice, setNotice] = React.useState("");
  const values = useCurrentTokenValues(designTokenMeasureRequests);
  const theme = currentTheme();
  const search = React.useRef<HTMLInputElement>(null);
  const saveTimer = React.useRef(0);
  const previousDetail = React.useRef(away);
  const shown = React.useMemo(() => searchTokenCatalog(designTokenCatalog, { query, topic, role }), [query, topic, role]);

  // Moving between the list and a detail keeps one mounted page, so restore the list here.
  React.useLayoutEffect(() => {
    const previous = previousDetail.current;
    previousDetail.current = away;
    if (away) {
      if (pendingDetail?.id === away) mergeHistoryState({ [detailKey]: { depth: pendingDetail.depth, list: pendingDetail.list } });
      pendingDetail = null;
      return;
    }
    if (!previous) return;
    const saved = savedList() ?? emptyList;
    setQuery(saved.query);
    setTopic(saved.topic);
    setRole(saved.role);
    setNotice("");
  }, [away]);

  // The shell asks before focusing the page heading; a list returning from a token takes over.
  React.useEffect(() => {
    const restore = (event: Event) => {
      if ((event as CustomEvent<{ route?: string }>).detail?.route !== route) return;
      const current = readSection();
      if (current === componentListId || isComponentSectionId(current)) {
        const { selected, scrollY } = savedComponents();
        const link = selected ? document.getElementById(selected) : null;
        if (!link) return;
        event.preventDefault();
        window.scrollTo(0, scrollY);
        link.focus({ preventScroll: true });
        const bounds = link.getBoundingClientRect();
        if (bounds.top < 0 || bounds.bottom > window.innerHeight) link.scrollIntoView({ block: "center" });
        return;
      }
      if (current) return;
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
    if (away) return;
    const timer = window.setTimeout(() => {
      if (readSection()) return;
      const saved = savedList() ?? emptyList;
      if (saved.query === query && saved.topic === topic && saved.role === role) return;
      mergeHistoryState({ [listKey]: { ...saved, query, topic, role, scrollY: window.scrollY } });
    }, 400);
    saveTimer.current = timer;
    return () => window.clearTimeout(timer);
  }, [away, query, topic, role]);

  const openFromList = (event: React.MouseEvent, id: string) => {
    if (!isStandardClick(event)) return;
    window.clearTimeout(saveTimer.current);
    mergeHistoryState({ [listKey]: { query, topic, role, scrollY: window.scrollY, selected: id } });
    pendingDetail = { id, depth: 1, list: "tokens" };
  };
  const openFromDetail: OpenSection = (event, id) => {
    if (!isStandardClick(event)) return;
    if (section === componentListId) {
      pendingDetail = { id, depth: 1, list: "components" };
      return;
    }
    const { depth, list } = detailOrigin();
    pendingDetail = { id, depth: depth ? depth + 1 : 0, list };
  };
  // Returns to the list a detail came from; from elsewhere the link opens the full list.
  const backToList = (event: React.MouseEvent, list: ListKind = "tokens") => {
    if (!isStandardClick(event)) return;
    const origin = detailOrigin();
    if (!origin.depth || origin.list !== list) return;
    event.preventDefault();
    history.go(-origin.depth);
  };
  const resetFilters = () => {
    setQuery("");
    setTopic(allFilter);
    setRole(allFilter);
    setNotice("");
    search.current?.focus();
  };

  if (componentSection) {
    return (
      <ComponentTokensView key={componentSection} section={componentSection} values={values} theme={theme} onOpen={openFromDetail} onBack={backToList} />
    );
  }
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
        description="토큰 이름, 한글 이름이나 영어 단어로 찾고 분류와 역할로 좁힙니다. 이름을 누르면 계산식과 참조 경로, 바꿀 때 영향받는 컴포넌트를 볼 수 있습니다."
      >
        <TokenViews current="tokens" />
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
