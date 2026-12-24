import * as React from "react";
import {
  Button,
  Chip,
  IconButton,
  Tree,
  type TreeNode,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { SiteSettings, ThemeControl, usePreferences } from "./controls";
import { DocumentContents } from "./components/DocumentContents";
import { DocumentSearch } from "./components/DocumentSearch";
import { holdInert } from "./inert";
import { documentationCommit, installedVersionLabel } from "./published-version";
import { VersionNotice } from "./published-version-notice";
import routes from "./dist/routes.json";
import navigation from "./dist/navigation.json";
import {
  documentHref,
  parseDocumentHash,
  uniqueSectionId,
  type DocumentAddress,
  type DocumentSection,
} from "./document-routes";
export type DocumentRoute = (typeof routes)[number] & Omit<DocumentAddress, "path">;
const menuRoutes = navigation
  .map((path) => routes.find((item) => item.route === path)!)
  .filter((item) => item && !/^patterns\/(layout|page)\//.test(item.route));
// The first group, Getting started, is listed flat above the folded groups.
const startGroup = menuRoutes[0].group;
// routes.json lists each group's documents together, so the sidebar, previous/next links
// and search results share one order; tests/document-menu.test.mjs checks it.
const menuSections = [...new Set(menuRoutes.map((item) => item.group))].filter(
  (group) => group !== startGroup
);
const menuGroups = [...new Set(menuSections.map((group) => group.split(" / ")[0]))];
// Subgroups such as Components / 입력 start open, so opening a group shows every document
// under its heading. Readers can still fold a subgroup they do not need.
const subgroups = menuSections.filter((group) => group.includes(" / "));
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
// Sections that moved to another document, keyed by the address they were shared at.
const movedSections: Partial<Record<string, { route: string; section: string }>> = {
  // The Migration document repeated part of the changelog, so its examples lead to the components.
  "migration/badge-compat": { route: "components/badge", section: "badge-anchor" },
  "migration/chip-migration": { route: "components/chips", section: "chip-status" },
  "migration/grid-migration": { route: "components/grid", section: "grid-container-columns" },
  "migration/avatar-shape-migration": { route: "components/avatar", section: "avatar-square" },
  "components/badge/badge-compat": { route: "components/badge", section: "badge-anchor" },
  "components/badge/badge-anchor-compat": { route: "components/badge", section: "badge-anchor" },
  "components/chips/chip-migration": { route: "components/chips", section: "chip-status" },
  "components/grid/grid-migration": { route: "components/grid", section: "grid-container-columns" },
  // The pattern's search example; its other sections are all in the situations example.
  "patterns/empty-state/doc-patterns-empty-state-section-2": { route: "components/empty-state", section: "empty-state-announce" },
  // Usage guidance moved up to follow the first example.
  "components/data-grid/doc-components-data-grid-section-10": { route: "components/data-grid", section: "data-grid-usage" },
  "components/drawer/doc-components-drawer-section-4": { route: "components/drawer", section: "drawer-usage" },
  "patterns/overview/patterns-overview-states": { route: "patterns/overview", section: "patterns-overview-list" },
  "components/badge/workflow-status-badges": { route: "components/chips", section: "workflow-status-chips" },
  "components/chips/doc-components-chips-section-8": { route: "components/chips", section: "chip-sizes" },
  "components/badge/badge-sizes": { route: "components/chips", section: "chip-sizes" },
  "components/badge/badge-size-inheritance": { route: "components/chips", section: "chip-size-inheritance" },
  "components/badge/doc-components-badge-section-6": { route: "components/chips", section: "chip-status" },
  "components/badge/doc-components-badge-section-7": { route: "components/chips", section: "chip-variants" },
  "components/badge/doc-components-badge-section-12": { route: "components/chips", section: "chip-category" },
};
const movedDocuments: Partial<Record<string, { route: string; section: string }>> = {
  "patterns/empty-state": { route: "components/empty-state", section: "empty-state-situations" },
  migration: { route: "installation", section: "installation-migration" },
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
  // A removed document opens the section that replaced it, or the one that covers all of it.
  const address = section?.replace(/-title$/, "") ?? "";
  const moved =
    movedSections[`${path}/${address}`] ??
    movedSections[`${canonicalPath}/${address}`] ??
    movedDocuments[path];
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
  const [expanded, setExpanded] = React.useState(() =>
    openCurrentGroups(subgroups, current.group)
  );
  const [toc, setToc] = React.useState<DocumentSection[]>([]);
  const layout = React.useRef<HTMLDivElement>(null),
    topbar = React.useRef<HTMLElement>(null),
    // The last section opened from the contents or a link, until the reader scrolls.
    alignTarget = React.useRef<AlignedSection | null>(null);
  const sidebar = React.useRef<HTMLElement>(null),
    surface = React.useRef<HTMLDivElement>(null),
    closeButton = React.useRef<HTMLButtonElement>(null),
    menuButton = React.useRef<HTMLButtonElement>(null),
    body = React.useRef<HTMLDivElement>(null),
    nav = React.useRef<HTMLElement>(null);
  const restoreFocus = React.useRef(true),
    wasOpen = React.useRef(false),
    initialRoute = React.useRef(true);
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
  // Selecting the open document or section again keeps the address and focuses it.
  const openSearchResult = (route: string, section?: string) => {
    if (section && current.route === route && current.section === section)
      requestAnimationFrame(() => focusSection(section));
    else {
      location.hash = documentHref(route, section);
      if (!section) navigate(route);
    }
  };

  React.useLayoutEffect(() => {
    const open = mobile && menuOpen;
    const releaseSidebar =
      mobile && !open && sidebar.current ? holdInert(sidebar.current) : undefined;
    if (surface.current) surface.current.inert = open;
    document.body.classList.toggle("sidebar-open", open);
    if (open) closeButton.current?.focus();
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

  const index = menuRoutes.findIndex(
    (item) => item.route === current.route
  );
  const previous = index > 0 ? menuRoutes[index - 1] : null,
    next = index >= 0 ? menuRoutes[index + 1] : null;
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
    menuRoutes
      .filter((item) => item.group === group)
      .map(documentNode);
  const navigationItems = documentsIn(startGroup);
  for (const group of menuGroups) {
    const children = [
      ...documentsIn(group),
      ...subgroups
        .filter((subgroup) => subgroup.startsWith(`${group} / `))
        .map((subgroup) => ({
          value: subgroup,
          label: subgroup.split(" / ").pop(),
          children: documentsIn(subgroup),
        }))
        .filter((subgroup) => subgroup.children.length),
    ];
    if (children.length)
      navigationItems.push({ value: group, label: group, children });
  }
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
            ref={closeButton}
            className="sidebar-close"
            type="button"
            label="메뉴 닫기"
            onClick={() => closeMenu()}
          >
            <XIcon />
          </IconButton>
          <p>Design system</p>
          <p className="sidebar-implementation">
            <span>React</span> · {installedVersionLabel}
          </p>
        </div>
        <nav
          className="docs-navigation"
          id="site-nav"
          ref={nav}
          aria-label="문서 탐색"
        >
          <Tree
            classNames={{ children: "docs-tree-children", branch: "docs-tree-branch", summary: "docs-tree-summary", item: "docs-tree-item" }}
            label="문서 목록"
            items={navigationItems}
            value={current.route}
            expanded={expanded}
            onValueChange={navigate}
            onExpandedChange={setExpanded}
          />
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
            <DocumentSearch documents={menuRoutes} onSelect={openSearchResult} />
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
              <VersionNotice />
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
          <span>Idenflu UI · {installedVersionLabel}{documentationCommit && ` · 문서 ${documentationCommit}`}</span>
          <span>
            {values.controlHeight}px height / {values.radius}px radius /{" "}
            {spacing}px spacing
          </span>
        </footer>
      </div>
    </div>
  );
}
