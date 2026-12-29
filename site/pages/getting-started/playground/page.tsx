import * as React from "react";
import { Button, ButtonLink, Segmented, TextField } from "@idenflu/idf-ui-react";
import { KeyboardArrowDownIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";
import {
  PlaygroundHostContext,
  editView,
  readPlaygroundEntry,
  type PlaygroundComparisonProps,
  type PlaygroundDraft,
  type PlaygroundHost,
  type PlaygroundValues,
} from "../../../components/PropsPlayground";
import { SectionHeadingContext } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { documentFocusRequestEvent } from "../../../shell";
import { ThemeScopeStyles, themeScope } from "../../../theme-editor/scope";
import { setPlaygroundTheme, useThemeEditor, type PlaygroundTheme } from "../../../theme-editor/store";
import type { PlaygroundDocument } from "./documents";
import { documentTitle, findEditor, searchPlayground, type PlaygroundEditor, type PlaygroundResult } from "./editors";

const route = "playground";
const editorHref = (editor: PlaygroundEditor) => documentHref(route, `${editor.id}-title`);

const resultHref = (item: PlaygroundResult) => item.kind === "editor" ? editorHref(item) : documentHref(item.route, item.section);
const documentGroup = "문서로 이동 · 조합 편집기 없음";
const groupOf = (item: PlaygroundResult) => item.kind === "editor" ? item.group : documentGroup;
/** Names the document a component is part of. Its own document needs no second name. */
const documentNote = ({ name, route }: PlaygroundDocument) => documentTitle(route) === name ? "문서" : `${documentTitle(route)} 문서`;

/** What was found, for the reader and for screen readers. It tells documents from editors. */
function searchSummary(found: readonly PlaygroundResult[]) {
  const documents = found.filter((item) => item.kind === "document").length, editors = found.length - documents;
  if (!found.length) return "찾는 컴포넌트가 없습니다. 상단의 문서 검색에서 찾아보세요.";
  if (!documents) return `${editors}개를 찾았습니다.`;
  return editors ? `조합 편집기 ${editors}개와 문서 ${documents}개를 찾았습니다.` : `조합 편집기는 없습니다. 문서 ${documents}개를 찾았습니다.`;
}

// Kept for this visit, so an editor opens as the reader left it, also after the theme editor.
const session = {
  values: new Map<string, PlaygroundValues>(),
  drafts: new Map<string, PlaygroundDraft>(),
  view: { current: editView },
  editor: "",
};

let comparison: Promise<React.ComponentType<PlaygroundComparisonProps>> | undefined;
const loadComparison = () => (comparison ??= import("./states/comparison").then((module) => module.default));

/** The states view. Its samples are downloaded when a reader first opens it. */
function Comparison(props: PlaygroundComparisonProps) {
  const [loaded, setLoaded] = React.useState<{ View: React.ComponentType<PlaygroundComparisonProps> } | null>(null);
  const [failed, setFailed] = React.useState(false);
  const load = () => {
    setFailed(false);
    loadComparison().then(
      (View) => setLoaded({ View }),
      () => {
        comparison = undefined;
        setFailed(true);
      },
    );
  };
  React.useEffect(load, []);
  if (loaded) return <loaded.View {...props} />;
  return (
    <div className="playground-states" role="status">
      {failed ? "상태 비교를 불러오지 못했습니다." : "상태 비교를 불러오는 중입니다."}
      {failed && <Button className="playground-states-back" variant="outline" color="secondary" onClick={load}>다시 시도</Button>}
    </div>
  );
}

const themes: readonly { value: PlaygroundTheme; label: string }[] = [
  { value: "site", label: "문서 화면" },
  { value: "light", label: "내 테마 라이트" },
  { value: "dark", label: "내 테마 다크" },
];

function EditorList({ current, onChoose }: { current: PlaygroundEditor; onChoose: (editor: PlaygroundEditor) => void }) {
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const toggle = React.useRef<HTMLButtonElement>(null);
  const id = React.useId();
  const found = searchPlayground(query);
  // In the order found, so the first link is the one Enter opens.
  const groups = [...new Set(found.map(groupOf))];
  const choose = (editor: PlaygroundEditor) => {
    // The open editor stays as it is: its plain address would reset the values of a shared link.
    if (editor !== current) {
      onChoose(editor);
      location.hash = editorHref(editor);
    }
    setOpen(false);
    // On a narrow screen the list closes, so focus moves to the button that shows the choice.
    if (toggle.current?.getClientRects().length) toggle.current.focus();
  };
  return (
    <nav className="playground-picker" aria-label="컴포넌트 선택">
      <Button
        ref={toggle}
        className="playground-picker-toggle"
        variant="outline"
        color="secondary"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        <span>컴포넌트 선택 · <strong>{current.name}</strong></span>
        <KeyboardArrowDownIcon />
      </Button>
      <div id={id} className="playground-picker-panel" data-open={open || undefined}>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            const target = query.trim() ? found[0] : undefined;
            if (!target) return;
            if (target.kind === "editor") choose(target);
            else location.hash = resultHref(target);
          }}
        >
          <TextField
            type="search"
            label="컴포넌트 검색"
            hideLabel
            placeholder="컴포넌트 검색"
            prefix={<SearchIcon />}
            clearable
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </form>
        <p className="site-caption" role="status">
          {query.trim() && searchSummary(found)}
        </p>
        <div className="playground-picker-list">
          {groups.map((group, index) => (
            <div key={group}>
              <p id={`${id}-${index}`} className="playground-picker-group">{group}</p>
              <ul aria-labelledby={`${id}-${index}`}>
                {found.filter((item) => groupOf(item) === group).map((item) => item.kind === "document" ? (
                  <li key={item.name}>
                    <a href={resultHref(item)}>{item.name} <span className="playground-picker-note">{documentNote(item)}</span></a>
                  </li>
                ) : (
                  <li key={item.id}>
                    <a
                      href={editorHref(item)}
                      aria-current={item === current ? "true" : undefined}
                      onClick={(event) => {
                        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                        event.preventDefault();
                        choose(item);
                      }}
                    >
                      {item.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}

/**
 * Every props editor of the component documents in one place. The address names the editor by the
 * section id its document uses, so shared settings work the same in both.
 */
export function PlaygroundPage({ section }: { section?: string }) {
  const { settings, playground: theme } = useThemeEditor();
  const named = findEditor(section);
  // An address without an editor shows the one its history entry kept, so Back returns to it.
  const kept = React.useMemo(
    () => findEditor(readPlaygroundEntry()?.editor) ?? findEditor(session.editor) ?? findEditor("button-playground")!,
    [section],
  );
  const editor = named ?? kept;
  React.useEffect(() => {
    session.editor = editor.id;
  }, [editor]);

  // Choosing from the list keeps focus and scroll there, so several components can be compared
  // in a row. Links from elsewhere move to the editor's heading like any section link.
  const chosen = React.useRef("");
  React.useEffect(() => {
    const keep = (event: Event) => {
      // Another address may have opened before this one asked, such as with Back.
      if (chosen.current === location.hash) event.preventDefault();
      chosen.current = "";
    };
    document.addEventListener(documentFocusRequestEvent, keep);
    return () => document.removeEventListener(documentFocusRequestEvent, keep);
  }, []);

  const host = React.useMemo<PlaygroundHost>(() => ({
    route,
    values: session.values,
    drafts: session.drafts,
    view: session.view,
    Comparison,
    stage: theme === "site" ? undefined : themeScope(settings, theme),
  }), [settings, theme]);
  const heading = React.useMemo(() => ({
    title: editor.name,
    Description: EditorDescription,
    actions: (
      <ButtonLink className="playground-document" variant="outline" color="secondary" size="sm" href={documentHref(editor.route)}>
        {editor.name} 문서 보기
      </ButtonLink>
    ),
  }), [editor]);

  return (
    // The one heading here changes with the choice, so it is left out of the contents.
    <div className="playground-page" data-document-example="">
      <EditorList current={editor} onChoose={(next) => { chosen.current = editorHref(next); }} />
      <div className="playground-editor">
        <div className="playground-theme">
          <span aria-hidden="true">미리보기 테마</span>
          <Segmented
            label="미리보기 테마"
            size="sm"
            options={themes}
            value={theme}
            onValueChange={(value) => setPlaygroundTheme(value as PlaygroundTheme)}
          />
          <ButtonLink variant="ghost" color="secondary" size="sm" href={documentHref("theme-editor")}>테마 편집기 열기</ButtonLink>
          {theme !== "site" && (
            <p className="site-caption">
              테마는 미리보기에만 적용합니다. 앱에는 테마 편집기에서 내보낸 CSS를 함께 불러오세요.
            </p>
          )}
        </div>
        {theme !== "site" && <ThemeScopeStyles settings={settings} />}
        <SectionHeadingContext.Provider value={heading}>
          <PlaygroundHostContext.Provider value={host}>
            <editor.Demo key={editor.id} />
          </PlaygroundHostContext.Provider>
        </SectionHeadingContext.Provider>
      </div>
    </div>
  );
}

function EditorDescription({ text }: { text: string }) {
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  return (
    <>
      <Button className="section-description-toggle" variant="ghost" color="secondary" size="sm"
        aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
        {open ? "설명 접기" : "설명 보기"}
      </Button>
      <p id={id} className="idenflu-ui-section-description" data-folded={open ? undefined : ""}>{text}</p>
    </>
  );
}
