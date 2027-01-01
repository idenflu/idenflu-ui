import * as React from "react";
import { Button, Card, CardDescription, CardTitle, EmptyState, Grid, Segmented, TextField } from "@idenflu/idf-ui-react";
import routes from "../../../dist/routes.json";
import { documentHref } from "../../../document-routes";
import { normalizeDocumentSearch } from "../../../document-search";
import { documentFocusRequestEvent } from "../../../shell";
import { templates, type Template } from "../../../templates/catalog";
import { templateCategories, templateGuides, type TemplateCategory } from "../../../templates/guide";
import { useDocumentMode } from "../../../templates/preview";
import { useTemplateTheme } from "../../../templates/choice";

type Filter = { query: string; category: TemplateCategory | "all" };
/** Kept in the history entry of the overview, so Back returns to the same list and place. */
type SavedList = Filter & { opened?: string; scrollY?: number };
const stateKey = "templateList";
const everything: Filter = { query: "", category: "all" };

function savedList(): SavedList | null {
  const saved = history.state?.[stateKey];
  return saved && typeof saved.query === "string" && (saved.category === "all" || saved.category in templateCategories) ? saved : null;
}
const saveList = (list: SavedList) => history.replaceState({ ...history.state, [stateKey]: list }, "");

/** What a search looks through. Everything comes from the registration of the template, so a new one is found at once. */
function searchText({ id, title, description, tasks }: Template) {
  const { category, works } = templateGuides[id];
  const document = routes.find((item) => item.route === `templates/${id}`);
  return normalizeDocumentSearch([
    title, description, ...tasks, document?.searchTerms, ...(document?.aliases ?? []), templateCategories[category],
    ...works.flatMap((work) => [work.name, ...work.components]),
  ].join(" "));
}
const searchTexts = new Map(templates.map((template) => [template.id, searchText(template)]));

function findTemplates({ query, category }: Filter) {
  const words = query.trim().split(/\s+/).map(normalizeDocumentSearch).filter(Boolean);
  return templates.filter(({ id }) => (category === "all" || templateGuides[id].category === category) && words.every((word) => searchTexts.get(id)!.includes(word)));
}

export function TemplateList({ theme }: { theme: React.ReactNode }) {
  const mode = useDocumentMode();
  const edited = useTemplateTheme() === "edited";
  const [filter, setFilter] = React.useState<Filter>(() => {
    const saved = savedList();
    return saved ? { query: saved.query, category: saved.category } : everything;
  });
  const search = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const shown = findTemplates(filter);
  const filtered = filter.query.trim() !== "" || filter.category !== "all";
  const change = (next: Partial<Filter>) => {
    const changed = { ...filter, ...next };
    setFilter(changed);
    saveList(changed);
  };
  const clear = () => {
    change(everything);
    search.current?.focus();
  };

  // The shell asks before it focuses the page title. A list returning from a template keeps its place.
  React.useEffect(() => {
    const restore = (event: Event) => {
      if ((event as CustomEvent<{ route?: string }>).detail?.route !== "templates" || location.hash.includes("section=")) return;
      const saved = savedList();
      const link = saved?.opened && list.current?.querySelector<HTMLElement>(`a[href="${documentHref(`templates/${saved.opened}`)}"]`);
      if (!link) return;
      event.preventDefault();
      window.scrollTo(0, saved.scrollY ?? 0);
      link.focus({ preventScroll: true });
      const { top, bottom } = link.getBoundingClientRect();
      if (top < 0 || bottom > window.innerHeight) link.scrollIntoView({ block: "center" });
    };
    document.addEventListener(documentFocusRequestEvent, restore);
    return () => document.removeEventListener(documentFocusRequestEvent, restore);
  }, []);

  const count = (category: TemplateCategory) => templates.filter(({ id }) => templateGuides[id].category === category).length;
  return (
    <div className="template-finder">
      <div className="template-finder-fields">
        <TextField ref={search} type="search" label="업무나 동작으로 찾기" placeholder="예: 입고, 승인, 예약" autoComplete="off"
          value={filter.query} onChange={(event) => change({ query: event.target.value })} />
        {theme}
        <Segmented label="업무 분류" value={filter.category} onValueChange={(category) => change({ category: category as Filter["category"] })}
          options={[
            { value: "all", label: `전체 ${templates.length}` },
            ...Object.entries(templateCategories).map(([value, label]) => ({ value, label: `${label} ${count(value as TemplateCategory)}` })),
          ]} />
      </div>
      <div className="template-finder-result">
        <p role="status">{filtered && `전체 ${templates.length}종 중 ${shown.length}종이 조건에 맞습니다.`}</p>
        {filtered && shown.length > 0 && <Button size="sm" variant="ghost" color="secondary" onClick={clear}>조건 지우기</Button>}
      </div>
      {edited && shown.length > 0 && <p className="site-caption">목록 이미지는 기본 테마입니다. 편집한 테마는 각 템플릿을 열면 적용됩니다.</p>}
      {shown.length === 0 ? (
        <EmptyState titleAs="h3" title="조건에 맞는 템플릿이 없습니다" description="검색어를 줄이거나 다른 분류를 골라 보세요."
          actions={<Button variant="outline" color="secondary" onClick={clear}>조건 지우기</Button>} />
      ) : (
        <Grid ref={list} container columns={{ xs: 1, md: 2 }} gap="space-04">
          {shown.map(({ id, title, description }) => {
            const { category } = templateGuides[id];
            return (
              <Card key={id} className="pattern-card template-card" onClick={() => saveList({ ...filter, opened: id, scrollY: window.scrollY })}>
                <div className="template-card-preview">
                  <img key={mode} src={`assets/template-previews/${mode}/${id}.webp`} alt=""
                    width={864} height={540} loading="lazy" decoding="async"
                    onError={(event) => { event.currentTarget.hidden = true; }} />
                </div>
                <div className="template-card-text">
                  <p className="template-card-note">{templateCategories[category]}</p>
                  <CardTitle as="h3"><a href={documentHref(`templates/${id}`)}>{title}</a></CardTitle>
                </div>
                <CardDescription className="template-card-description">{description}</CardDescription>
              </Card>
            );
          })}
        </Grid>
      )}
    </div>
  );
}
