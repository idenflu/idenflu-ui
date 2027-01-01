import * as React from "react";
import { createPortal } from "react-dom";
import {
  Button,
  CommandPalette,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  type CommandPaletteItem,
} from "@idenflu/idf-ui-react";
import { SearchIcon, XIcon } from "@idenflu/idf-ui-react/icons";
import {
  cssVariableQuery,
  documentExampleTarget,
  documentSearchTarget,
  minimumSectionQuery,
  normalizeDocumentSearch,
  searchDocuments,
  searchSections,
  tokenSearchTarget,
  type SearchableDocument,
  type SearchableSection,
} from "../document-search";
import tokenNames from "../dist/token-names.json";
import { tokenKey, tokenSectionId } from "../design-tokens/model";
import { webReactImplementation } from "../design-tokens/implementations";

export type SearchDocument = SearchableDocument & { previewLabel?: string };
type SearchResult = CommandPaletteItem & { route: string; section?: string };

// Section results are generated from the page sources at build time. The index is a
// separate chunk requested when the search opens, so pages and examples are never rendered
// or downloaded to search them. A failed request leaves document results unchanged.
type SectionIndex = readonly SearchableSection[];
let sectionIndexRequest: Promise<SectionIndex> | undefined;
const loadSectionIndex = () =>
  (sectionIndexRequest ??= import("../dist/search-index.json").then(
    (module) => module.default as SectionIndex,
    (error) => {
      sectionIndexRequest = undefined;
      throw error;
    }
  ));
// Broad words such as 버튼 match many sections; the closest ones are listed.
const sectionResultLimit = 20;

// An exact CSS variable name opens that token's detail.
const tokenRoute = "foundations/tokens";
const designTokensByName = new Map(tokenNames.map((name) => [name, {
  name, id: tokenSectionId(webReactImplementation.id, tokenKey(name)),
}]));

/** Rows in the order Enter considers them: an exact token or example name, documents, then sections. */
function searchResults(
  documents: readonly SearchDocument[],
  sections: SectionIndex,
  query: string
): SearchResult[] {
  const searching = !!normalizeDocumentSearch(query.trim());
  const shown = searchDocuments(documents, query);
  // An exact title leads earlier partial matches, such as TimePicker over DateTimePicker.
  const target = searching ? documentSearchTarget(shown, query) : undefined;
  const ordered = target ? [target, ...shown.filter((item) => item !== target)] : shown;
  const token = tokenSearchTarget(designTokensByName, query);
  const titles = new Map(documents.map((item) => [item.route, item.title]));
  // An example that used to be a document opens at its section, also before the index loads.
  const named = documentExampleTarget(documents, query);
  const example = named && {
    id: `${named.document.route}?${named.example.section}`, route: named.document.route, section: named.example.section,
    label: named.example.title, group: "섹션", description: named.document.title,
  };
  return [
    ...(token ? [{
      id: `${tokenRoute}?${token.id}`, route: tokenRoute, section: token.id,
      label: token.name, group: "토큰", description: "Design Tokens 상세",
    }] : []),
    ...(example ? [example] : []),
    ...ordered.map((item) => ({
      id: item.route, route: item.route, label: item.title,
      // Without a query the list doubles as a compact menu under the same headings.
      group: searching ? "문서" : item.group,
      description: item.previewLabel ?? (searching ? item.group : undefined),
    })),
    ...searchSections(sections, query, (route) => titles.get(route) ?? "")
      .filter(({ item }) => titles.has(item.route) && `${item.route}?${item.section}` !== example?.id)
      .slice(0, sectionResultLimit)
      .map(({ item, field, match }) => ({
        id: `${item.route}?${item.section}`, route: item.route, section: item.section,
        label: item.title, group: "섹션",
        // The matched name or keyword is shown when the title does not contain it.
        description: [titles.get(item.route), field === "title" ? "" : match]
          .filter(Boolean).join(" · "),
      })),
  ];
}

/** Mounted only while the dialog is open, so every search starts empty or with the query it was opened with. */
function SearchPalette({ documents, input, initialQuery, onSelect }: {
  documents: readonly SearchDocument[];
  input: React.Ref<HTMLInputElement>;
  initialQuery: string;
  onSelect: (result: SearchResult) => void;
}) {
  const [query, setQuery] = React.useState(initialQuery);
  // undefined while loading, null when the request failed.
  const [sections, setSections] = React.useState<SectionIndex | null>();
  React.useEffect(() => {
    let active = true;
    loadSectionIndex().then(
      (index) => active && setSections(index),
      () => active && setSections(null)
    );
    return () => {
      active = false;
    };
  }, []);
  const results = React.useMemo(
    () => searchResults(documents, sections ?? [], query),
    [documents, sections, query]
  );
  const pending =
    sections === undefined &&
    normalizeDocumentSearch(query.trim()).length >= minimumSectionQuery;
  return (
    <CommandPalette
      classNames={{ option: "docs-search-option", description: "docs-search-description" }}
      ref={input}
      label="문서 검색"
      placeholder="문서, 속성, 예제나 CSS 변수 이름"
      items={results}
      filter={false}
      query={query}
      onQueryChange={setQuery}
      onSelect={(item) => onSelect(results.find((result) => result.id === item.id)!)}
      emptyText={
        pending
          ? "섹션을 찾는 중입니다."
          : cssVariableQuery(query)
          ? "검색 결과가 없습니다. 토큰은 --ids-primary-pressed처럼 전체 CSS 변수 이름으로 찾을 수 있습니다."
          : "검색 결과가 없습니다. 문서 이름이나 다른 키워드로 검색해보세요."
      }
    />
  );
}

export type DocumentSearchHandle = {
  /** Opens the search with a query already entered elsewhere, such as in the menu filter. */
  open: (query?: string) => void;
};

/** The search button in the top bar and its dialog, also opened with / or ⌘K and Ctrl+K. */
export const DocumentSearch = React.forwardRef<DocumentSearchHandle, {
  documents: readonly SearchDocument[];
  onSelect: (route: string, section?: string) => void;
}>(function DocumentSearch({ documents, onSelect }, ref) {
  const [open, setOpen] = React.useState(false);
  const [initialQuery, setInitialQuery] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const show = (query = "") => {
    setInitialQuery(query);
    setOpen(true);
  };
  React.useImperativeHandle(ref, () => ({
    open: (query) => {
      // The dialog returns focus here, because the control that asked may be in the closed mobile menu.
      if (query !== undefined) trigger.current?.focus();
      show(query);
    },
  }), []);
  React.useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      // Listening on window lets an example that handles the same keys, such as
      // CommandPalette's, come first.
      if (event.defaultPrevented || event.repeat || event.altKey || event.shiftKey) return;
      if (event.isComposing || event.keyCode === 229) return;
      const command = event.ctrlKey || event.metaKey;
      const typing = (event.target as Element).closest?.(
        'input,textarea,select,[contenteditable]:not([contenteditable="false"])'
      );
      if (command ? event.key.toLowerCase() !== "k" : event.key !== "/" || typing) return;
      // An open dialog, the mobile menu or a wide example covers the button.
      if (document.querySelector("dialog:modal") || trigger.current?.closest("[inert]")) return;
      event.preventDefault();
      show();
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <>
      <Button
        ref={trigger}
        type="button"
        className="docs-search-open"
        variant="outline"
        color="secondary"
        size="sm"
        aria-label="문서 검색"
        aria-haspopup="dialog"
        aria-keyshortcuts="/ Control+K Meta+K"
        onClick={() => show()}
      >
        <SearchIcon />
        <span className="docs-search-open-text">문서 검색</span>
        <kbd className="docs-search-open-text" aria-hidden="true">/</kbd>
      </Button>
      {createPortal(
        <Dialog
          className="docs-search-dialog"
          size={640}
          open={open}
          onOpenChange={setOpen}
          initialFocusRef={input}
          closeOnBackdrop
        >
          <header>
            <DialogTitle>문서 검색</DialogTitle>
            <IconButton type="button" label="문서 검색 닫기" onClick={() => setOpen(false)}>
              <XIcon />
            </IconButton>
          </header>
          <DialogContent>
            {open && (
              <SearchPalette
                documents={documents}
                input={input}
                initialQuery={initialQuery}
                onSelect={({ route, section }) => {
                  setOpen(false);
                  onSelect(route, section);
                }}
              />
            )}
          </DialogContent>
        </Dialog>,
        document.body
      )}
    </>
  );
});
