import * as React from "react";
import {
  Button,
  Chip,
  Icon,
  IconButton,
  TextField,
  Tree,
  type TreeNode,
} from "@idenflu/idf-ui-react";
import { SiteSettings, ThemeControl, usePreferences } from "./controls";
import { DocumentContents } from "./components/DocumentContents";
import { holdInert } from "./inert";
import { documentationCommit, packageVersionLabel } from "./published-version";
import routes from "./dist/routes.json";
import navigation from "./dist/navigation.json";
import {
  documentHref,
  parseDocumentHash,
  uniqueSectionId,
  type DocumentAddress,
  type DocumentSection,
} from "./document-routes";
import {
  cssVariableQuery,
  documentSearchTarget,
  minimumSectionQuery,
  normalizeDocumentSearch as normalize,
  searchDocuments,
  searchSections,
  tokenSearchTarget,
  type SearchableSection,
} from "./document-search";
import tokenNames from "./dist/token-names.json";
import { tokenKey, tokenSectionId } from "./design-tokens/model";
import { webReactImplementation } from "./design-tokens/implementations";

// An exact CSS variable name in the document search opens that token's detail here.
const tokenRoute = "foundations/tokens";
const designTokensByName = new Map(tokenNames.map(name => [name, {
  name, id: tokenSectionId(webReactImplementation.id, tokenKey(name)),
}]));

export type DocumentRoute = (typeof routes)[number] & Omit<DocumentAddress, "path">;
const menuRoutes = navigation
  .map((path) => routes.find((item) => item.route === path)!)
  .filter((item) => item && !/^patterns\/(layout|page)\//.test(item.route));
const documentTitles = new Map(menuRoutes.map((item) => [item.route, item.title]));
// Section results are generated from the page sources at build time. The index is a
// separate chunk requested on the first search, so pages and examples are never rendered
// or downloaded to search them. A failed request leaves document results unchanged.
type SectionIndex = readonly SearchableSection[];
let sectionIndexRequest: Promise<SectionIndex> | undefined;
const loadSectionIndex = () =>
  (sectionIndexRequest ??= import("./dist/search-index.json").then(
    (module) =>
      (module.default as SectionIndex).filter((item) =>
        documentTitles.has(item.route)
      ),
    (error) => {
      sectionIndexRequest = undefined;
      throw error;
    }
  ));
// Broad words such as 버튼 match many sections; the closest ones are listed.
const sectionResultLimit = 20;
// The first group, Getting started, is listed flat above the folded groups.
const startGroup = menuRoutes[0].group;
const groups = [
  ...new Set(
    menuRoutes
      .filter((item) => item.group !== startGroup)
      .map((item) => item.group.split(" / ")[0])
  ),
];
// Keep the sidebar and previous/next links in the same order, even during a search.
const menuGroups = groups.map(group => {
  const overview = menuRoutes.find(item => item.group === group && item.route === "patterns/overview");
  const subgroups = [...new Set(menuRoutes
    .filter(item => item.group.startsWith(`${group} / `))
    .map(item => item.group))];
  const documents = menuRoutes.filter(item => item.group === group && item !== overview);
  return {group, overview, subgroups, documents};
});
const paginationRoutes = [
  ...menuRoutes.filter(item => item.group === startGroup),
  ...menuGroups.flatMap(({overview, subgroups, documents}) => [
    ...(overview ? [overview] : []),
    ...subgroups.flatMap(subgroup => menuRoutes.filter(item => item.group === subgroup)),
    ...documents,
  ]),
];
const currentGroups = (group: string) => {
  const [parent] = group.split(" / ");
  return parent === group ? [group] : [parent, group];
};
const openCurrentGroups = (expanded: string[], group: string) => [
  ...new Set([...expanded, ...currentGroups(group)]),
];
// Where an opened section sits in the viewport (top) and the document (offset).
type AlignedSection = { element: HTMLElement; top: number; offset: number };
const alignSection = (element: HTMLElement): AlignedSection => {
  // scroll-margin-top follows the measured header, see --docs-anchor-offset.
  element.scrollIntoView({ block: "start" });
  const top = element.getBoundingClientRect().top;
  return { element, top, offset: top + window.scrollY };
};
const aliases: Record<string, string> = {
  foundations: "foundations/colors",
  states: "foundations/states",
  components: "components/buttons",
  patterns: "patterns/overview",
  "components/empty-state": "patterns/empty-state",
  "patterns/profile": "patterns/form/profile",
  "components/feedback": "components/badge",
  "components/overlays": "components/dialog",
  "components/loading": "components/spinner",
};
const buttonSectionAliases: Partial<
  Record<string, { route: string; section: string }>
> = {
  "doc-components-buttons-section-1": {
    route: "components/buttons",
    section: "button-usage-title",
  },
  "doc-components-buttons-section-7": {
    route: "components/segmented",
    section: "segmented-options-title",
  },
  "doc-components-buttons-section-8": {
    route: "components/segmented",
    section: "segmented-sizes-title",
  },
  "icon-button-sizes-title": {
    route: "components/icon-button",
    section: "icon-button-sizes-title",
  },
  "icon-button-states-title": {
    route: "components/icon-button",
    section: "icon-button-states-title",
  },
  "icon-button-api-title": {
    route: "components/icon-button",
    section: "icon-button-api-title",
  },
  "doc-components-buttons-section-12": {
    route: "components/buttons",
    section: "button-usage-title",
  },
  // Buttons once numbered 색상, 아이콘과 버튼, 사이즈 and 처리 중 상태 as sections 2 and 4–6,
  // and gave 비활성 상태 and 버튼 너비 their own sections before they were merged.
  "doc-components-buttons-section-2": {
    route: "components/buttons",
    section: "button-appearance-title",
  },
  "doc-components-buttons-section-4": {
    route: "components/buttons",
    section: "button-icons-title",
  },
  "doc-components-buttons-section-5": {
    route: "components/buttons",
    section: "button-size-title",
  },
  "doc-components-buttons-section-6": {
    route: "components/buttons",
    section: "button-states-title",
  },
  "button-disabled-states-title": {
    route: "components/buttons",
    section: "button-states-title",
  },
  "button-full-width-title": {
    route: "components/buttons",
    section: "button-size-title",
  },
};
// Old component bookmarks now lead to the migration guide or the matching read-only Chip.
const movedSections: Record<string, { route: string; section: string }> = {
  "components/badge/badge-compat": { route: "migration", section: "badge-compat" },
  "components/badge/badge-anchor-compat": { route: "migration", section: "badge-compat" },
  "components/chips/chip-migration": { route: "migration", section: "chip-migration" },
  "components/grid/grid-migration": { route: "migration", section: "grid-migration" },
  "components/badge/workflow-status-badges": { route: "components/chips", section: "workflow-status-chips" },
  "components/chips/doc-components-chips-section-8": { route: "components/chips", section: "chip-sizes" },
  "components/badge/badge-sizes": { route: "components/chips", section: "chip-sizes" },
  "components/badge/badge-size-inheritance": { route: "components/chips", section: "chip-size-inheritance" },
  "components/badge/doc-components-badge-section-6": { route: "components/chips", section: "chip-status" },
  "components/badge/doc-components-badge-section-7": { route: "components/chips", section: "chip-variants" },
  "components/badge/doc-components-badge-section-12": { route: "components/chips", section: "chip-category" },
};
// Spinner numbered its sections after two NOVA sections until NovaSpinner was removed in 0.18.0.
const spinnerSectionAliases: Partial<Record<string, string>> = {
  "doc-components-spinner-section-1": "spinner-variants-title",
  "doc-components-spinner-section-2": "spinner-variants-title",
  "doc-components-spinner-section-3": "spinner-variants-title",
  "doc-components-spinner-section-4": "spinner-sizes-title",
  "doc-components-spinner-section-5": "spinner-colors-title",
  "spinner-nova-colors": "spinner-colors-title",
  "spinner-nova-colors-title": "spinner-colors-title",
};
// An unknown hash renders a not-found document at the requested address instead of silently jumping to Overview.
export const notFoundRouteId = "not-found";
const notFoundRoute = (requested: string): DocumentRoute => ({
  route: notFoundRouteId,
  title: "문서를 찾을 수 없습니다",
  group: "Not found",
  description: `#/${requested} 주소에 해당하는 문서가 없습니다. 주소를 확인하거나 아래에서 이동하세요.`,
  searchTerms: "",
});
function resolveRoute() {
  const { path, section, playgroundProps } = parseDocumentHash(location.hash);
  // Old links to individual sections of the basic form used the short alias.
  const canonicalPath = path === "patterns" && section ? "patterns/form/basic" : aliases[path] || path;
  const moved = section && movedSections[`${canonicalPath}/${section.replace(/-title$/, "")}`];
  if (moved) {
    const page = routes.find((item) => item.route === moved.route);
    if (page) return { ...page, section: `${moved.section}-title` };
  }
  const buttonSection =
    canonicalPath === "components/buttons" && section
      ? buttonSectionAliases[section]
      : undefined;
  const legacyOverlaySection =
    path === "components/overlays"
      ? section?.match(/^doc-components-overlays-section-([1-6])$/)?.[1]
      : undefined;
  const legacyLoadingSection =
    path === "components/loading"
      ? section?.match(/^doc-components-loading-section-([1-7])$/)?.[1]
      : undefined;
  const destination =
    buttonSection?.route ??
    (legacyOverlaySection === "5"
      ? "components/toast"
      : legacyLoadingSection === "3"
      ? "components/skeleton"
      : canonicalPath);
  const route = routes.find((item) => item.route === destination);
  // The combined page's fifth section was Toast and its sixth was the code sample.
  let destinationSection =
    buttonSection?.section ??
    (legacyOverlaySection === "5"
      ? "doc-components-toast-section-1"
      : legacyOverlaySection === "6"
      ? "doc-components-dialog-section-5"
      : legacyOverlaySection
      ? `doc-components-dialog-section-${legacyOverlaySection}`
      : section);
  if (legacyLoadingSection) {
    // The Skeleton example was the third section, between NOVA and the basic Spinner examples.
    const index = Number(legacyLoadingSection);
    const targetIndex = index === 3 ? 1 : index > 3 ? index - 1 : index;
    destinationSection = `doc-${destination.replace(
      "/",
      "-"
    )}-section-${targetIndex}`;
  }
  if (destination === "components/spinner" && destinationSection)
    destinationSection =
      spinnerSectionAliases[destinationSection] ?? destinationSection;
  return route
    ? { ...route, section: destinationSection, playgroundProps }
    : notFoundRoute(location.hash.replace(/^#\/?/, ""));
}
/**
 * Before the heading takes focus on a route change, a page may restore its own position,
 * such as a list returning from one of its items. It cancels this event to do so.
 */
export const documentFocusRequestEvent = "documentfocusrequest";
const pageRestoresFocus = (route: string) =>
  !document.dispatchEvent(
    new CustomEvent(documentFocusRequestEvent, {
      cancelable: true,
      detail: { route },
    })
  );
const syncHash = (current: DocumentRoute) => {
  if (current.route === notFoundRouteId) return;
  const canonical = documentHref(current.route, current.section, current.playgroundProps);
  if (location.hash !== canonical)
    history.replaceState(history.state, "", canonical);
};
export function useDocumentRoute() {
  const [current, setCurrent] = React.useState(resolveRoute);
  React.useEffect(() => {
    const change = () => {
      const next = resolveRoute();
      syncHash(next);
      setCurrent(next);
    };
    change();
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  React.useEffect(() => {
    syncHash(current);
    document.title = `${current.title} — Idenflu UI`;
  }, [current]);
  return current;
}

function useMedia(query: string) {
  const [matches, setMatches] = React.useState(() => matchMedia(query).matches);
  React.useEffect(() => {
    const media = matchMedia(query);
    const sync = () => setMatches(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [query]);
  return matches;
}

export function DocumentShell({
  current,
  children,
}: {
  current: DocumentRoute;
  children: React.ReactNode;
}) {
  const values = usePreferences();
  const spacing = Number(((8 * values.spacing) / 100).toFixed(1));
  const mobile = useMedia("(max-width: 900px)");
  const wide = useMedia("(min-width: 1280px)");
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  // undefined until requested or loaded, null when the request failed.
  const [sectionIndex, setSectionIndex] = React.useState<
    SectionIndex | null | undefined
  >();
  const [expanded, setExpanded] = React.useState(() =>
    currentGroups(current.group)
  );
  const [toc, setToc] = React.useState<DocumentSection[]>([]);
  const layout = React.useRef<HTMLDivElement>(null),
    topbar = React.useRef<HTMLElement>(null),
    // The last section opened from the contents or a link, until the reader scrolls.
    alignTarget = React.useRef<AlignedSection | null>(null);
  const sidebar = React.useRef<HTMLElement>(null),
    surface = React.useRef<HTMLDivElement>(null),
    search = React.useRef<HTMLInputElement>(null),
    menuButton = React.useRef<HTMLButtonElement>(null),
    body = React.useRef<HTMLDivElement>(null),
    nav = React.useRef<HTMLElement>(null);
  const restoreFocus = React.useRef(true),
    wasOpen = React.useRef(false),
    initialRoute = React.useRef(true);
  const needle = normalize(query.trim());
  // Titles, descriptions, synonyms, routes and Korean group names are searchable.
  const shown = searchDocuments(menuRoutes, query);
  // Only a full token name such as --primary-pressed adds a token; it is a map lookup, so
  // typing never builds token details or measures values.
  const token = tokenSearchTarget(designTokensByName, query);
  const tokenOpen =
    !!token && current.route === tokenRoute && current.section === token.id;
  // Props, table items, example headings and labels find the section that shows them.
  const sectionQuery = needle.length >= minimumSectionQuery;
  const sectionResults = React.useMemo(
    () => sectionIndex ? searchSections(sectionIndex, query) : [],
    [sectionIndex, query]
  );
  const shownSections = sectionResults.slice(0, sectionResultLimit);
  const sectionsPending = sectionQuery && sectionIndex === undefined;
  const resultParts = [
    token ? "토큰 1개" : "",
    shown.length ? `문서 ${shown.length}개` : "",
    sectionResults.length ? `섹션 ${sectionResults.length}개` : "",
  ].filter(Boolean);
  const searchStatus =
    !token && !sectionResults.length && shown.length
      ? `${shown.length}개 문서`
      : resultParts.length
      ? resultParts.join(" · ")
      : sectionsPending
      ? "섹션을 찾는 중입니다."
      : "검색 결과가 없습니다.";
  const requestSectionIndex = () => {
    if (sectionIndex) return;
    loadSectionIndex().then(setSectionIndex, () => setSectionIndex(null));
  };
  React.useEffect(() => {
    if (sectionQuery) requestSectionIndex();
  }, [sectionQuery]);
  const updateSearch = (value: string) => {
    setQuery(value);
    if (!normalize(value.trim()))
      setExpanded((previous) => openCurrentGroups(previous, current.group));
  };
  const clearSearch = () => {
    updateSearch("");
    search.current?.focus();
  };
  const closeMenu = (restore = true) => {
    restoreFocus.current = restore;
    setMenuOpen(false);
  };
  const focusHeading = () => {
    alignTarget.current = null;
    const heading = surface.current?.querySelector<HTMLElement>("h1");
    heading?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };
  const focusSection = (id: string) => {
    const target = document.getElementById(id);
    if (!target || !body.current?.contains(target)) {
      focusHeading();
      return;
    }
    const heading = target.matches("h2")
      ? target
      : target.querySelector<HTMLElement>("h2");
    const focusTarget = heading || target;
    focusTarget.tabIndex = -1;
    focusTarget.focus({ preventScroll: true });
    alignTarget.current = alignSection(focusTarget);
  };

  // Measure the sticky header so section anchors and the sticky contents start
  // below it at every width and with larger type, line height or spacing.
  React.useLayoutEffect(() => {
    const header = topbar.current,
      root = layout.current;
    if (!header || !root) return;
    let height = -1;
    // The header or the content can reflow after a jump, for example when the
    // breadcrumb wraps once fonts load or the window is widened. Keep the section
    // that was just opened below the header.
    const realign = () => {
      const target = alignTarget.current?.element;
      if (!target) return;
      alignTarget.current =
        target.isConnected && target === document.activeElement
          ? alignSection(target)
          : null;
    };
    const measure = () => {
      const next = Math.ceil(header.getBoundingClientRect().height);
      if (next === height) return;
      height = next;
      root.style.setProperty("--docs-topbar-height", `${next}px`);
      realign();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    const content = new ResizeObserver(realign);
    content.observe(root);
    // Any reader input ends the alignment so it never pulls the page back.
    const release = () => {
      alignTarget.current = null;
    };
    // A scroll that leaves the section where it was in the document is the
    // reader's, such as a scrollbar drag; one that moved it was a reflow.
    const scrolled = () => {
      const aligned = alignTarget.current;
      if (!aligned) return;
      const top = aligned.element.getBoundingClientRect().top;
      if (Math.abs(top + window.scrollY - aligned.offset) >= 1) realign();
      else if (Math.abs(top - aligned.top) >= 1) release();
    };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    for (const type of events)
      window.addEventListener(type, release, { capture: true, passive: true });
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      observer.disconnect();
      content.disconnect();
      for (const type of events)
        window.removeEventListener(type, release, { capture: true });
      window.removeEventListener("scroll", scrolled);
      root.style.removeProperty("--docs-topbar-height");
    };
  }, []);
  const isStandardClick = (event: React.MouseEvent) =>
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey;
  const navigate = (path: string, event?: React.MouseEvent) => {
    if (event && !isStandardClick(event)) return;
    closeMenu(false);
    if (path === current.route && !current.section)
      requestAnimationFrame(focusHeading);
  };
  // A link click keeps its own navigation; Enter sets the hash. The open target gets focus again.
  const openSearchTarget = (
    route: string,
    section: string,
    event?: React.MouseEvent
  ) => {
    if (event && !isStandardClick(event)) return;
    closeMenu(false);
    if (current.route === route && current.section === section) {
      event?.preventDefault();
      requestAnimationFrame(() => focusSection(section));
    } else if (!event) location.hash = documentHref(route, section);
  };
  const openToken = (event?: React.MouseEvent) => {
    if (token) openSearchTarget(tokenRoute, token.id, event);
  };

  React.useLayoutEffect(() => {
    const open = mobile && menuOpen;
    const releaseSidebar =
      mobile && !open && sidebar.current ? holdInert(sidebar.current) : undefined;
    if (surface.current) surface.current.inert = open;
    document.body.classList.toggle("sidebar-open", open);
    if (open) search.current?.focus();
    else if (wasOpen.current && mobile && restoreFocus.current)
      menuButton.current?.focus();
    wasOpen.current = open;
    if (!mobile && menuOpen) setMenuOpen(false);
    return () => {
      releaseSidebar?.();
      document.body.classList.remove("sidebar-open");
    };
  }, [mobile, menuOpen]);

  React.useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;
      // A wide example covering the document makes the header inert; keep it closed.
      if (!menuOpen && topbar.current?.closest("[inert]")) return;
      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !(event.target as Element).closest(
          'input,textarea,select,[contenteditable]:not([contenteditable="false"])'
        )
      ) {
        event.preventDefault();
        if (mobile && !menuOpen) setMenuOpen(true);
        else search.current?.focus();
      }
      if (!mobile || !menuOpen) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
      }
      if (event.key === "Tab") {
        const focusable = [
          ...(sidebar.current?.querySelectorAll<HTMLElement>(
            "a[href],button:not(:disabled),input:not(:disabled),[tabindex]"
          ) || []),
        ].filter(
          (element) =>
            element.tabIndex >= 0 && element.getClientRects().length > 0
        );
        const first = focusable[0],
          last = focusable[focusable.length - 1];
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            !sidebar.current?.contains(document.activeElement))
        ) {
          event.preventDefault();
          last?.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last ||
            !sidebar.current?.contains(document.activeElement))
        ) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  }, [mobile, menuOpen]);

  React.useLayoutEffect(() => {
    setExpanded((previous) => openCurrentGroups(previous, current.group));
    restoreFocus.current = false;
    setMenuOpen(false);
    const headings = [
      ...(body.current?.querySelectorAll("h2, [data-document-section][id]") ||
        []),
    ].filter((heading) => !heading.closest("dialog, [data-document-example]"));
    let sectionIndex = 0;
    setToc(
      headings.map((heading) => {
        if (
          heading.tagName === "H2" &&
          !heading.hasAttribute("data-unnumbered")
        ) {
          sectionIndex += 1;
          heading.id ||= uniqueSectionId(
            `doc-${current.route.replace(
              /\//g,
              "-"
            )}-section-${sectionIndex}`,
            heading,
            document
          );
        }
        return { id: heading.id, title: heading.textContent || "" };
      })
    );
    const moveFocus = !initialRoute.current;
    initialRoute.current = false;
    const frame = requestAnimationFrame(() => {
      const active = nav.current?.querySelector<HTMLElement>(
        '[aria-current="page"]'
      );
      if (active && nav.current) {
        const bounds = active.getBoundingClientRect(),
          viewport = nav.current.getBoundingClientRect();
        if (bounds.bottom > viewport.bottom)
          nav.current.scrollTop += bounds.bottom - viewport.bottom;
        else if (bounds.top < viewport.top)
          nav.current.scrollTop -= viewport.top - bounds.top;
      }
      if (current.section) focusSection(current.section);
      else if (moveFocus && !pageRestoresFocus(current.route)) focusHeading();
    });
    return () => cancelAnimationFrame(frame);
  }, [current.route, current.section]);

  const index = paginationRoutes.findIndex(
    (item) => item.route === current.route
  );
  const previous = index > 0 ? paginationRoutes[index - 1] : null,
    next = index >= 0 ? paginationRoutes[index + 1] : null;
  const documentNode = (item: DocumentRoute): TreeNode => ({
    value: item.route,
    label: item.preview ? (
      <span className="docs-preview-label">
        {item.title}
        <Chip size="sm" variant="outline" color="info">개발 중</Chip>
      </span>
    ) : item.title,
    href: documentHref(item.route),
  });
  const documentsIn = (group: string) =>
    shown
      .filter((item) => item.group === group)
      .map(documentNode);
  const navigationItems = documentsIn(startGroup);
  for (const {group, overview, subgroups, documents} of menuGroups) {
    const children = subgroups.flatMap((subgroup) => {
      const documents = documentsIn(subgroup);
      return documents.length
        ? [
            {
              value: subgroup,
              label: subgroup.split(" / ").pop(),
              children: documents,
            },
          ]
        : [];
    });
    const items = [
      ...(overview && shown.includes(overview) ? [documentNode(overview)] : []),
      ...children,
      ...documents.filter(item => shown.includes(item)).map(documentNode),
    ];
    if (items.length)
      navigationItems.push({ value: group, label: group, children: items });
  }
  const navigationExpanded = needle
    ? [...new Set(shown.flatMap((item) => currentGroups(item.group)))]
    : expanded;
  return (
    <div className="docs-layout site-app" ref={layout}>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          surface.current?.querySelector<HTMLElement>("main")?.focus();
        }}
      >
        본문 바로가기
      </a>
      <aside
        className="sidebar"
        id="sidebar"
        ref={sidebar}
        aria-label="문서 메뉴"
        role={mobile && menuOpen ? "dialog" : undefined}
        aria-modal={mobile && menuOpen ? true : undefined}
        aria-hidden={mobile && !menuOpen ? true : undefined}
      >
        <div className="sidebar-brand">
          <a
            className="wordmark"
            href="#/overview"
            aria-label="Idenflu UI 홈"
            onClick={(event) => navigate("overview", event)}
          >
            Idenflu UI
          </a>
          <IconButton
            className="sidebar-close"
            type="button"
            label="메뉴 닫기"
            onClick={() => closeMenu()}
          >
            <Icon name="x" />
          </IconButton>
          <p>Design system</p>
          <p className="sidebar-implementation">
            <span>React</span> · {packageVersionLabel}
          </p>
        </div>
        <div className="docs-search">
          <TextField
            ref={search}
            id="docs-search"
            label="문서 검색"
            hideLabel
            type="search"
            placeholder="문서 검색 · /"
            autoComplete="off"
            aria-describedby="docs-search-status"
            size="sm"
            value={query}
            onChange={(event) => updateSearch(event.target.value)}
            onFocus={requestSectionIndex}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
              if (event.key === "Escape" && query) {
                event.preventDefault();
                event.stopPropagation();
                clearSearch();
              } else if (event.key === "Enter" && token) {
                // The query is the token's exact name, so its detail comes before matching documents.
                event.preventDefault();
                openToken();
              } else if (event.key === "Enter" && shown.length) {
                event.preventDefault();
                // An exact title wins over earlier partial matches, such as Datetime picker for Time picker.
                const target = documentSearchTarget(shown, query)!;
                location.hash = documentHref(target.route);
                navigate(target.route);
              } else if (event.key === "Enter" && sectionQuery) {
                event.preventDefault();
                const input = event.currentTarget;
                const first = shownSections[0]?.item;
                if (first) openSearchTarget(first.route, first.section);
                else if (sectionsPending) {
                  // Enter can beat the first index download. Ignore it if the user moved on.
                  loadSectionIndex().then(index => {
                    if (document.activeElement !== input || input.value !== query) return;
                    const match = searchSections(index, query)[0]?.item;
                    if (match) openSearchTarget(match.route, match.section);
                  }, () => setSectionIndex(null));
                }
              }
            }}
          />
          <p id="docs-search-status" role="status">
            {searchStatus}
          </p>
        </div>
        <nav
          className="docs-navigation"
          id="site-nav"
          ref={nav}
          aria-label="문서 탐색"
        >
          {token && (
            <div
              className="docs-search-group"
              role="group"
              aria-labelledby="docs-search-token-title"
            >
              <p className="docs-search-group-title" id="docs-search-token-title">
                토큰
              </p>
              <a
                className="docs-search-token"
                href={documentHref(tokenRoute, token.id)}
                aria-current={tokenOpen ? "page" : undefined}
                onClick={(event) => openToken(event)}
              >
                <code>{token.name}</code>
                <span>Design Tokens 상세</span>
              </a>
            </div>
          )}
          {(token || !!shownSections.length) && !!shown.length && (
            <p className="docs-search-group-title docs-search-documents-title">
              문서
            </p>
          )}
          {!shown.length && !token && !shownSections.length && !sectionsPending && (
            <div className="docs-search-empty">
              <p>
                {cssVariableQuery(query)
                  ? "토큰은 --primary-pressed처럼 전체 CSS 변수 이름으로 찾을 수 있습니다."
                  : "문서 이름이나 다른 키워드로 검색해보세요."}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                color="secondary"
                onClick={clearSearch}
              >
                전체 문서 보기
              </Button>
            </div>
          )}
          {!!navigationItems.length && (
            <Tree
              label="문서 목록"
              items={navigationItems}
              value={current.route}
              expanded={navigationExpanded}
              onValueChange={navigate}
              onExpandedChange={needle ? undefined : setExpanded}
            />
          )}
          {!!shownSections.length && (
            <div
              className="docs-search-group docs-search-sections"
              role="group"
              aria-labelledby="docs-search-sections-title"
            >
              <p className="docs-search-group-title" id="docs-search-sections-title">
                섹션
              </p>
              <ul className="docs-search-section-list">
                {shownSections.map(({ item, field, match }) => {
                  const documentTitle = documentTitles.get(item.route)!;
                  // A matched name or keyword is shown when the title does not contain it.
                  const term = field === "title" ? "" : match;
                  return (
                    <li key={`${item.route}?${item.section}`}>
                      <a
                        className="docs-search-section"
                        href={documentHref(item.route, item.section)}
                        aria-label={[documentTitle, item.title, term]
                          .filter(Boolean)
                          .join(" · ")}
                        aria-current={
                          current.route === item.route &&
                          current.section === item.section
                            ? "location"
                            : undefined
                        }
                        onClick={(event) =>
                          openSearchTarget(item.route, item.section, event)
                        }
                      >
                        <span className="docs-search-section-document">
                          {documentTitle}
                        </span>
                        <span className="docs-search-section-title">
                          {item.title}
                        </span>
                        {term && <code>{term}</code>}
                      </a>
                    </li>
                  );
                })}
              </ul>
              {sectionResults.length > shownSections.length && (
                <p className="docs-search-section-more">
                  가까운 섹션 {shownSections.length}개를 표시합니다. 검색어를
                  더 입력해 좁혀보세요.
                </p>
              )}
            </div>
          )}
        </nav>
        <div className="sidebar-footer">
          <p>
            {values.fontSize}px type · {values.controlHeight}px controls
          </p>
          <p>
            {values.radius}px radius · {spacing}px spacing
          </p>
        </div>
      </aside>
      <button
        className="sidebar-backdrop"
        type="button"
        aria-label="메뉴 닫기"
        tabIndex={-1}
        hidden={!mobile || !menuOpen}
        onClick={() => closeMenu()}
      />
      <div className="docs-main" id="docs-main" ref={surface}>
        <header className="docs-topbar" ref={topbar}>
          <div className="mobile-brand">
            <a
              href="#/overview"
              onClick={(event) => navigate("overview", event)}
            >
              Idenflu UI
            </a>
          </div>
          <nav className="breadcrumb" aria-label="현재 위치">
            <span>{current.group}</span>
            <span aria-hidden="true">/</span>
            <span id="breadcrumb-title" aria-current="page">
              {current.title}
            </span>
          </nav>
          <div className="docs-topbar-tools">
            <SiteSettings tooltipPlacement="bottom" />
            <ThemeControl tooltipPlacement="bottom" />
            <Button
              ref={menuButton}
              className="site-menu-button"
              variant="outline"
              color="secondary"
              size="sm"
              aria-controls="sidebar"
              aria-expanded={mobile && menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              메뉴
            </Button>
          </div>
        </header>
        <main
          className="docs-content site-content"
          id="main"
          tabIndex={-1}
        >
          {current.route !== "overview" && (
            <header className="doc-heading">
              <p className="doc-kicker">{current.group}</p>
              <h1 id="doc-title" tabIndex={-1}>
                {current.title}
              </h1>
              <p className="doc-description">{current.description}</p>
            </header>
          )}
          {current.route !== "overview" && toc.length > 1 && (
            <DocumentContents
              key={current.route}
              wide={wide}
              route={current.route}
              section={current.section}
              sections={toc}
              onSelect={(event, id) => {
                if (!isStandardClick(event)) return;
                const details = event.currentTarget.closest("details");
                if (details) details.open = false;
                if (current.section === id) {
                  event.preventDefault();
                  requestAnimationFrame(() => focusSection(id));
                }
              }}
            />
          )}
          <div
            className={`route-view route-${current.route === "patterns/overview" ? "patterns-overview" : current.route.split("/").pop()}`}
            ref={body}
            data-route={current.route}
          >
            {children}
          </div>
          <nav className="page-pagination" aria-label="이전 다음 문서">
            {previous && (
              <a
                id="previous-doc"
                href={documentHref(previous.route)}
                onClick={(event) => navigate(previous.route, event)}
              >
                <span>이전</span>
                <strong>{previous.title}</strong>
              </a>
            )}
            {next && (
              <a
                id="next-doc"
                href={documentHref(next.route)}
                onClick={(event) => navigate(next.route, event)}
              >
                <span>다음</span>
                <strong>{next.title}</strong>
              </a>
            )}
          </nav>
        </main>
        <footer className="docs-footer">
          <span>Idenflu UI · {packageVersionLabel}{documentationCommit && ` · 문서 ${documentationCommit}`}</span>
          <span>
            {values.controlHeight}px height / {values.radius}px radius /{" "}
            {spacing}px spacing
          </span>
        </footer>
      </div>
    </div>
  );
}
