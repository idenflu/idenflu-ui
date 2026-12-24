import * as React from "react";
import { KeyboardArrowDownIcon, XIcon, MenuIcon } from "@idenflu/idf-ui-react/icons";
import {
  pageInfo,
  workspaceMenu,
  workspaceMenuCategory,
  type WorkspaceMenuCategory,
  type WorkspacePage,
} from "./layout-workspace-data";
import { workspaceTabHash } from "./layout-workspace-routes";

type NavigationProps = {
  /** The current page's menu entry, or null when no menu leads to the current screen. */
  selected: WorkspacePage | null;
  onPage: (page: WorkspacePage) => void;
};

/** A menu destination with a real address, so it can also be copied or opened in a new browser tab. */
function PageLink({
  page,
  current,
  onPage,
  className = "layout-nav-link",
  children,
}: {
  page: WorkspacePage;
  current?: "page" | "true";
  onPage: (page: WorkspacePage) => void;
  className?: string;
  children?: React.ReactNode;
}) {
  const PageIcon = pageInfo[page].icon;
  return (
    <a
      className={className}
      href={workspaceTabHash({ key: page, page })}
      aria-current={current}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        onPage(page);
      }}
    >
      {children ?? (
        <>
          <PageIcon />
          <span>{pageInfo[page].title}</span>
        </>
      )}
    </a>
  );
}

function CategoryPages({
  category,
  selected,
  onPage,
}: NavigationProps & { category: WorkspaceMenuCategory }) {
  const titleId = React.useId();
  return (
    <div className="layout-nav-group">
      <p id={titleId} className="layout-nav-title">
        {category.title}
      </p>
      <ul aria-labelledby={titleId}>
        {category.pages.map((page) => (
          <li key={page}>
            <PageLink
              page={page}
              current={page === selected ? "page" : undefined}
              onPage={onPage}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Menu panels that open from a button: at most one at a time. Escape and choosing a page return focus to
 * the button; pressing or focusing anything outside the navigation closes the panel without moving focus.
 */
function useMenuPanels(onPage: NavigationProps["onPage"]) {
  const [open, setOpen] = React.useState<string | null>(null);
  const root = React.useRef<HTMLElement>(null);
  const triggers = React.useRef(new Map<string, HTMLButtonElement>());
  const focusPanel = React.useRef(false);
  const id = React.useId();

  const focusCurrentPage = () => {
    const panel = root.current?.querySelector(".layout-nav-panel");
    (
      panel?.querySelector<HTMLElement>("a[aria-current]") ??
      panel?.querySelector<HTMLElement>("a")
    )?.focus();
  };
  React.useLayoutEffect(() => {
    if (open && focusPanel.current) focusCurrentPage();
    focusPanel.current = false;
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing)
        return;
      event.preventDefault();
      triggers.current.get(open)?.focus();
      setOpen(null);
    };
    // Narrow screens replace these menus with the shared Drawer.
    const wide = window.matchMedia("(min-width: 901px)");
    const resize = () => setOpen(null);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    wide.addEventListener("change", resize);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
      wide.removeEventListener("change", resize);
    };
  }, [open]);

  return {
    root,
    open,
    trigger: (key: string) => ({
      ref: (node: HTMLButtonElement | null) => {
        if (node) triggers.current.set(key, node);
        else triggers.current.delete(key);
      },
      type: "button" as const,
      "aria-expanded": open === key,
      "aria-controls": open === key ? `${id}-${key}` : undefined,
      onClick: () => setOpen(open === key ? null : key),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key !== "ArrowDown") return;
        event.preventDefault();
        if (open === key) focusCurrentPage();
        else {
          focusPanel.current = true;
          setOpen(key);
        }
      },
    }),
    panel: (key: string) => ({
      id: `${id}-${key}`,
      onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
          return;
        event.preventDefault();
        const links = [...event.currentTarget.querySelectorAll("a")];
        const index = links.indexOf(event.target as HTMLAnchorElement);
        const step = event.key === "ArrowDown" ? 1 : -1;
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
            ? links.length - 1
            : (index + step + links.length) % links.length;
        links[next]?.focus();
      },
    }),
    choose: (page: WorkspacePage) => {
      if (open) triggers.current.get(open)?.focus();
      setOpen(null);
      onPage(page);
    },
  };
}

/** 01: categories across the top; each opens its pages below the button. */
export function TopMenuNavigation({ selected, onPage }: NavigationProps) {
  const menu = useMenuPanels(onPage);
  const current = workspaceMenuCategory(selected);
  return (
    <nav ref={menu.root} className="layout-top-menu" aria-label="주 메뉴">
      <ul>
        {workspaceMenu.map((category) => (
          <li key={category.id}>
            {category.pages.length === 1 ? (
              <PageLink
                className="layout-top-menu-item"
                page={category.pages[0]}
                current={category === current ? "page" : undefined}
                onPage={menu.choose}
              >
                <span>{category.title}</span>
              </PageLink>
            ) : (
              <button
                {...menu.trigger(category.id)}
                className="layout-top-menu-item"
                aria-current={category === current ? "true" : undefined}
              >
                <span>{category.title}</span>
                <KeyboardArrowDownIcon />
              </button>
            )}
            {menu.open === category.id && (
              <div
                {...menu.panel(category.id)}
                className="layout-nav-panel layout-top-menu-panel"
              >
                <CategoryPages
                  category={category}
                  selected={selected}
                  onPage={menu.choose}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** 02: categories across the top; choosing one opens its first page and swaps the side menu. */
export function CategoryNavigation({ selected, onPage }: NavigationProps) {
  const current = workspaceMenuCategory(selected);
  return (
    <nav className="layout-top-menu" aria-label="업무 메뉴">
      <ul>
        {workspaceMenu.map((category) => (
          <li key={category.id}>
            <PageLink
              className="layout-top-menu-item"
              page={category.pages[0]}
              current={category === current ? "true" : undefined}
              onPage={onPage}
            >
              <span>{category.title}</span>
            </PageLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** 02: only the pages of the current category. A screen outside the menu shows the default category. */
export function CategorySideNavigation({ selected, onPage }: NavigationProps) {
  const category =
    workspaceMenuCategory(selected) ?? workspaceMenuCategory("projects")!;
  return (
    <nav
      className="layout-side-menu"
      aria-label={`${category.title} 하위 메뉴`}
    >
      <CategoryPages category={category} selected={selected} onPage={onPage} />
    </nav>
  );
}

/** 03: icons with short names stay visible; a category opens its pages beside the rail, over the content. */
export function RailNavigation({ selected, onPage }: NavigationProps) {
  const menu = useMenuPanels(onPage);
  const current = workspaceMenuCategory(selected);
  return (
    <nav ref={menu.root} className="layout-rail" aria-label="주 메뉴">
      <ul>
        {workspaceMenu.map((category) => (
          <li key={category.id}>
            {category.pages.length === 1 ? (
              <PageLink
                className="layout-rail-item"
                page={category.pages[0]}
                current={category === current ? "page" : undefined}
                onPage={menu.choose}
              >
                <category.icon />
                <span>{category.shortTitle}</span>
              </PageLink>
            ) : (
              <button
                {...menu.trigger(category.id)}
                className="layout-rail-item"
                aria-current={category === current ? "true" : undefined}
              >
                <category.icon />
                <span>{category.shortTitle}</span>
              </button>
            )}
            {menu.open === category.id && (
              <div
                {...menu.panel(category.id)}
                className="layout-nav-panel layout-rail-panel"
              >
                <CategoryPages
                  category={category}
                  selected={selected}
                  onPage={menu.choose}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** 04: one button opens every category at once, across the full width below the top bar. */
export function FullMenuNavigation({ selected, onPage }: NavigationProps) {
  const menu = useMenuPanels(onPage);
  const open = menu.open !== null;
  return (
    <nav ref={menu.root} className="layout-full-menu" aria-label="주 메뉴">
      <button {...menu.trigger("all")} className="layout-full-menu-trigger">
        {open ? <XIcon /> : <MenuIcon />}
        <span>전체 메뉴</span>
      </button>
      {open && (
        <div
          {...menu.panel("all")}
          className="layout-nav-panel layout-full-menu-panel"
        >
          {workspaceMenu.map((category) => (
            <CategoryPages
              key={category.id}
              category={category}
              selected={selected}
              onPage={menu.choose}
            />
          ))}
        </div>
      )}
    </nav>
  );
}
