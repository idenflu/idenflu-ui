import * as React from "react";
import { packageVersionLabel } from "./published-version";
import {
  Avatar,
  Badge,
  Button,
  CommandPalette,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Drawer,
  DropdownMenu,
  DropdownMenuItem,
  Icon,
  IconButton,
  Popover,
  Switch,
  Tabs,
  TextField,
  Tree,
  type TreeNode,
} from "@idenflu/idf-ui-react";
import { SiteSettings, ThemeControl } from "./controls";
import { initialWorkspaceRoles, type WorkspaceRole } from "./layout-role-data";
import { RoleManagementPage } from "./layout-role-management";
import { ConveyorCatalogPage } from "./layout-conveyor-catalog";
import {
  ConveyorRegistrationPage,
  type ConveyorRegistrationHandle,
} from "./layout-conveyor-registration";
import {
  initialConveyors,
  type Conveyor,
  type ConveyorDraft,
} from "./layout-conveyor-data";
import { InspectionCalendarPage } from "./layout-inspection-calendar";
import {
  createInitialInspections,
  syncConveyorInspectionDates,
  type Inspection,
  type InspectionDraft,
} from "./layout-inspection-data";
import {
  defaultExpanded,
  filterWorkspaceTree,
  initialMembers,
  initialProjects,
  initialSettings,
  isProjectListPage,
  pageInfo,
  workspacePagePath,
  workspaceTree,
  type Member,
  type Project,
  type ProjectDraft,
  type WorkspacePage,
  type WorkspaceSettings,
  type WorkspaceTab,
} from "./layout-workspace-data";
import {
  HomePage,
  InviteMemberForm,
  MasterDetailPage,
  MembersPage,
  NotFoundPage,
  NotificationSettingsPage,
  ProfileForm,
  ProjectDetailContent,
  ProjectDetailPage,
  ProjectForm,
  ProjectsPage,
  SettingsPage,
  VerticalSettingsPage,
} from "./layout-workspace-pages";
import {
  defaultWorkspaceTabKey,
  parseWorkspaceHash,
  readWorkTabsVisible,
  resolveWorkspaceRoute,
  restoreWorkspaceTabs,
  screensWithoutTabs,
  storeWorkspaceTabs,
  storeWorkTabsVisible,
  withRouteOrigin,
  workspaceRouteState,
  workspaceTabHash,
} from "./layout-workspace-routes";
import {
  CategoryNavigation,
  CategorySideNavigation,
  FullMenuNavigation,
  RailNavigation,
  TopMenuNavigation,
} from "./layout-navigation";
import type { WorkspaceLayout } from "./layout-variants";
import { useLeavingValue } from "./leaving-value";

const withTab = (tabs: WorkspaceTab[], tab: WorkspaceTab) =>
  !tabs.some((item) => item.key === tab.key)
    ? [...tabs, tab]
    : tab.origin
    ? tabs.map((item) => (item.key === tab.key ? tab : item))
    : tabs;
// A close that would discard the registration draft waits here until the user confirms it.
type WorkTabCloseRequest =
  | { scope: "tab"; key: string }
  | { scope: "others" | "all" };
const discardTitles: Record<WorkTabCloseRequest["scope"], string> = {
  tab: "컨베이어 등록 탭을 닫을까요?",
  others: "다른 작업 탭을 닫을까요?",
  all: "작업 탭을 모두 닫을까요?",
};
// Where the reader chooses a screen in each layout, including the button that opens the Drawer.
const menuControls =
  ".layout-tree-navigation, .layout-mobile-menu, .layout-top-menu, .layout-side-menu, .layout-rail, .layout-full-menu";
// The parent menu group to expand for a tab, if it belongs to one.
const tabMenuPage = (tab: WorkspaceTab | undefined): WorkspacePage | null =>
  !tab || tab.page === "not-found"
    ? null
    : tab.page === "project-detail"
    ? tab.origin ?? "projects"
    : tab.page === "conveyor-registration"
    ? "conveyors"
    : tab.page;
// Sample data restarts with each load, so restored tabs are checked against it.
const initialWorkspaceState = (layout: WorkspaceLayout) => {
  const workTabs = readWorkTabsVisible(layout);
  const { tabs, active } = restoreWorkspaceTabs(
    typeof location === "undefined" ? "" : location.hash,
    initialProjects,
    layout
  );
  return {
    workTabs,
    active,
    tabs: workTabs ? tabs : screensWithoutTabs(tabs, active),
  };
};

function notificationAge(timestamp: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60_000));
  if (minutes < 1) return "방금 전";
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}시간 전` : `${Math.floor(hours / 24)}일 전`;
}

const WorkspaceBrand = () => (
  <>
    <img
      className="layout-brand-mark"
      src="./assets/nova-workspace.svg"
      alt=""
    />
    <strong>NOVA Workspace</strong>
  </>
);

function SidebarNavigation({
  items,
  query,
  onQuery,
  selected,
  expanded,
  onExpanded,
  onPage,
  sideMenuStyle,
  mobile,
  onClose,
  tools,
}: {
  items: TreeNode[];
  query: string;
  onQuery: (value: string) => void;
  selected: string;
  expanded: string[];
  onExpanded: (values: string[]) => void;
  onPage: (page: WorkspacePage) => void;
  sideMenuStyle: WorkspaceSettings["sideMenuStyle"];
  mobile?: boolean;
  onClose?: () => void;
  tools?: React.ReactNode;
}) {
  return (
    <div className="layout-sidebar-inner">
      <div className="layout-sidebar-brand">
        <WorkspaceBrand />
        {mobile && (
          <Button
            variant="ghost"
            size="sm"
            aria-label="메뉴 닫기"
            onClick={onClose}
          >
            <Icon name="x" />
          </Button>
        )}
      </div>
      <div className="layout-menu-search">
        <TextField
          hideLabel
          label="메뉴 검색"
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          prefix={<Icon name="search" />}
          prefixDecorative
          placeholder="메뉴 검색"
        />
      </div>
      <nav className="layout-tree-navigation" aria-label="워크스페이스 메뉴">
        <Tree
          label="워크스페이스 트리 메뉴"
          variant={sideMenuStyle}
          items={items}
          value={selected}
          onValueChange={(value) => onPage(value as WorkspacePage)}
          expanded={expanded}
          onExpandedChange={onExpanded}
        />
        {!items.length && <p className="layout-empty">검색 결과가 없습니다.</p>}
      </nav>
      {tools}
      <footer className="layout-sidebar-footer">
        <span>버전</span>
        <span>{packageVersionLabel}</span>
      </footer>
    </div>
  );
}

function WorkspaceTabsToolbar({
  workspaceRef,
  items,
  onSelect,
}: {
  workspaceRef: React.RefObject<HTMLElement | null>;
  items: { value: string; label: string; disabled?: boolean }[];
  onSelect: (value: string) => void;
}) {
  const toolbar = React.useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = React.useState({
    overflow: false,
    previous: false,
    next: false,
  });
  React.useEffect(() => {
    const list = workspaceRef.current?.querySelector<HTMLElement>(
      ".layout-workspace-tabs > .idsTabs-list"
    );
    if (!list) return;
    const update = () => {
      const showingControls = toolbar.current?.dataset.overflow === "true";
      const overflow =
        !window.matchMedia("(max-width: 600px)").matches &&
        list.scrollWidth > list.clientWidth + (showingControls ? 64 : 0) + 1;
      const next = {
        overflow,
        previous: overflow && list.scrollLeft > 1,
        next:
          overflow && list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
      };
      setScroll((current) =>
        current.overflow === next.overflow &&
        current.previous === next.previous &&
        current.next === next.next
          ? current
          : next
      );
    };
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    const observe = () => {
      observer?.disconnect();
      observer?.observe(list);
      Array.from(list.children).forEach((child) => observer?.observe(child));
      update();
    };
    const mutations = new MutationObserver(observe);
    mutations.observe(list, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    list.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    observe();
    return () => {
      mutations.disconnect();
      observer?.disconnect();
      list.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [workspaceRef]);
  const move = (direction: number) => {
    const list = workspaceRef.current?.querySelector<HTMLElement>(
      ".layout-workspace-tabs > .idsTabs-list"
    );
    if (list)
      list.scrollBy({
        left: direction * Math.max(160, list.clientWidth * 0.7),
        behavior: "auto",
      });
  };
  return (
    <div
      ref={toolbar}
      className="layout-tabs-toolbar"
      data-overflow={scroll.overflow ? "true" : undefined}
    >
      {scroll.overflow && (
        <div className="layout-tabs-scroll-controls">
          <IconButton
            size="sm"
            className="layout-tabs-scroll-button"
            label="이전 탭 보기"
            disabled={!scroll.previous}
            onClick={() => move(-1)}
          >
            <Icon name="keyboard-arrow-left" />
          </IconButton>
          <IconButton
            size="sm"
            className="layout-tabs-scroll-button"
            label="다음 탭 보기"
            disabled={!scroll.next}
            onClick={() => move(1)}
          >
            <Icon name="keyboard-arrow-right" />
          </IconButton>
        </div>
      )}
      <DropdownMenu
        placement="bottom-end"
        label="열린 탭과 탭 관리"
        trigger={
          <Button variant="outline">
            <span className="layout-tabs-trigger-icon">
              <Icon name="keyboard-arrow-down" />
            </span>
            <span className="layout-tabs-trigger-label" aria-hidden="true">
              열린 탭
            </span>
            <span className="sr-only">열린 탭 메뉴</span>
          </Button>
        }
        onSelect={onSelect}
      >
        {items.map((item) => (
          <DropdownMenuItem
            key={item.value}
            value={item.value}
            disabled={item.disabled}
          >
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenu>
    </div>
  );
}

export const SidebarLayoutSample = () => (
  <WorkspaceLayoutSample layout="sidebar" />
);

/** One workspace in five menu layouts: the pages, data and dialogs are shared, only navigation differs. */
export function WorkspaceLayoutSample({ layout }: { layout: WorkspaceLayout }) {
  const [projects, setProjects] = React.useState(initialProjects),
    [members, setMembers] = React.useState(initialMembers),
    [settings, setSettings] = React.useState(initialSettings);
  const [workspaceRoles, setWorkspaceRoles] = React.useState(
    initialWorkspaceRoles
  );
  const [conveyors, setConveyors] =
    React.useState<Conveyor[]>(initialConveyors);
  const [selectedConveyorId, setSelectedConveyorId] = React.useState<
    string | null
  >(null);
  const [conveyorResetKey, setConveyorResetKey] = React.useState(0);
  const conveyorSequence = React.useRef(0);
  const registrationForm = React.useRef<ConveyorRegistrationHandle>(null);
  const [closeRequest, setCloseRequest] =
    React.useState<WorkTabCloseRequest | null>(null);
  const keepDraftButton = React.useRef<HTMLButtonElement>(null);
  const focusTabAfterClose = React.useRef<false | "from-menu" | "always">(
    false
  );
  const [inspections, setInspections] = React.useState(() =>
    createInitialInspections(initialConveyors)
  );
  const [inspectionRequest, setInspectionRequest] = React.useState<{
    key: number;
    conveyorId: string;
  }>();
  const inspectionSequence = React.useRef(0),
    inspectionRequestSequence = React.useRef(0);
  const inspectedConveyors = React.useMemo(
    () => syncConveyorInspectionDates(conveyors, inspections),
    [conveyors, inspections]
  );
  const roleOptions = workspaceRoles.map((role) => ({
    value: role.name,
    label: role.name,
  }));
  const defaultInviteRole =
    workspaceRoles.find((role) => role.id === "role-editor")?.name ??
    workspaceRoles.find((role) => role.id === "role-viewer")?.name ??
    "";
  const profileRoleOptions = workspaceRoles.map((role) => ({
    value: role.name,
    label:
      role.id === "role-admin" && role.name === "관리자"
        ? "워크스페이스 관리자"
        : role.name,
  }));
  const [initialWorkspace] = React.useState(() =>
    initialWorkspaceState(layout)
  );
  const [workTabs, setWorkTabs] = React.useState(initialWorkspace.workTabs);
  const [tabs, setTabs] = React.useState<WorkspaceTab[]>(initialWorkspace.tabs);
  const [active, setActive] = React.useState(initialWorkspace.active),
    [expanded, setExpanded] = React.useState(defaultExpanded),
    [searchExpanded, setSearchExpanded] = React.useState(defaultExpanded),
    [menuQuery, setMenuQuery] = React.useState("");
  const [mobileOpen, setMobileOpen] = React.useState(false),
    [searchOpen, setSearchOpen] = React.useState(false),
    [search, setSearch] = React.useState("");
  const [createOpen, setCreateOpen] = React.useState(false),
    [inviteOpen, setInviteOpen] = React.useState(false),
    [accountOpen, setAccountOpen] = React.useState(false);
  const [detailProjectId, setDetailProjectId] = React.useState<string | null>(
    null
  );
  const [deleteProjectIds, setDeleteProjectIds] = React.useState<
    string[] | null
  >(null);
  const [notificationOpen, setNotificationOpen] = React.useState(false),
    [unread, setUnread] = React.useState([
      "reviews",
      "project:PRJ-001",
      "design-guide",
    ]),
    [notice, setNotice] = React.useState("");
  const [notificationTimes] = React.useState(() => {
    const now = Date.now();
    return {
      reviews: now - 5 * 60_000,
      project: now - 60 * 60_000,
      guide: now - 2 * 60 * 60_000,
    };
  });
  const [notificationNow, setNotificationNow] = React.useState(Date.now);
  const createFormId = React.useId(),
    inviteFormId = React.useId(),
    profileFormId = React.useId();
  const searchInput = React.useRef<HTMLInputElement>(null);
  const deleteCancel = React.useRef<HTMLButtonElement>(null);
  const deleteConfirmed = React.useRef(false);
  const workspaceRef = React.useRef<HTMLElement>(null);
  const screenFocus = React.useRef(new Map<string, HTMLElement>());
  const roleSequence = React.useRef(0);
  const activeTab = tabs.find((tab) => tab.key === active) ?? tabs[0];
  const currentMember =
    members.find((member) => member.id === "member-1") ?? initialMembers[0];
  const detailProject = projects.find(
    (project) => project.id === detailProjectId
  );
  const deleteProjects = projects.filter((project) =>
    deleteProjectIds?.includes(project.id)
  );
  const shownDetailProject = useLeavingValue(detailProject);
  const shownDeleteProjects =
    useLeavingValue(deleteProjectIds && deleteProjects) ?? [];
  const shownCloseRequest = useLeavingValue(closeRequest);
  const searchShown = useLeavingValue(searchOpen);
  const createShown = useLeavingValue(createOpen);
  const inviteShown = useLeavingValue(inviteOpen);
  const accountShown = useLeavingValue(accountOpen);
  const selectedPage = tabMenuPage(activeTab);
  const selected = selectedPage ?? "";
  const tabTitle = (tab: WorkspaceTab) =>
    tab.page === "not-found"
      ? "찾을 수 없음"
      : tab.page === "project-detail"
      ? projects.find((project) => project.id === tab.projectId)?.name ??
        "찾을 수 없음"
      : pageInfo[tab.page].title;
  const breadcrumbs = selectedPage
    ? workspacePagePath(selectedPage)
    : [tabTitle(activeTab)];
  if (activeTab.page === "project-detail")
    breadcrumbs.push(tabTitle(activeTab));
  if (activeTab.page === "conveyor-registration") breadcrumbs.push("등록");
  const expandFor = (tab: WorkspaceTab | undefined) => {
    const page = tabMenuPage(tab);
    if (page)
      setExpanded((values) =>
        Array.from(new Set([...values, "work", pageInfo[page].parent]))
      );
  };
  // Without tabs a project opens in place, so its detail remembers the list to return to.
  const listOrigin = (tab: WorkspaceTab) =>
    layout !== "sidebar" && isProjectListPage(tab.page) ? tab.page : undefined;
  const keepScreens = (values: WorkspaceTab[], key: string) =>
    workTabs ? values : screensWithoutTabs(values, key);
  const activate = (key: string) => {
    setActive(key);
    expandFor(tabs.find((item) => item.key === key));
  };
  // Opening a new screen adds a history entry; switching between open tabs only rewrites the current one.
  // Without tabs every move adds an entry, so Back returns to the previous screen.
  const openTab = (tab: WorkspaceTab) => {
    if (
      workTabs
        ? !tabs.some((item) => item.key === tab.key)
        : tab.key !== activeTab.key
    ) {
      const hash = workspaceTabHash(tab);
      if (location.hash !== hash)
        history.pushState(
          workspaceRouteState(tab),
          "",
          `${location.pathname}${location.search}${hash}`
        );
    }
    setTabs((values) => keepScreens(withTab(values, tab), tab.key));
    setActive(tab.key);
    expandFor(tab);
    setMobileOpen(false);
    setSearchOpen(false);
    setMenuQuery("");
  };
  const openPage = (page: WorkspacePage) => {
    openTab({ key: page, page });
    if (!workTabs) setNotice(`${pageInfo[page].title} 화면을 열었습니다.`);
  };
  // Turning tabs on lists the menu pages visited so far; turning them off keeps those pages and their input.
  const changeWorkTabs = (visible: boolean) => {
    setWorkTabs(visible);
    storeWorkTabsVisible(layout, visible);
    if (!visible) setTabs((values) => screensWithoutTabs(values, active));
  };
  const saveInspection = (draft: InspectionDraft, id?: string): Inspection => {
    const item: Inspection = {
      ...draft,
      id: id ?? `inspection-new-${++inspectionSequence.current}`,
    };
    setInspections((values) =>
      id
        ? values.map((value) => (value.id === id ? item : value))
        : [...values, item]
    );
    setNotice(`${draft.title} 점검 일정을 ${id ? "변경" : "등록"}했습니다.`);
    return item;
  };
  const openInspections = (conveyorId: string) => {
    setSelectedConveyorId(null);
    setInspectionRequest({
      key: ++inspectionRequestSequence.current,
      conveyorId,
    });
    openPage("inspections");
  };
  const createConveyor = (draft: ConveyorDraft) => {
    const id = `conveyor-new-${++conveyorSequence.current}`;
    const conveyor: Conveyor = {
      ...draft,
      id,
      lastInspectedAt: null,
      nextInspectionAt: null,
    };
    setConveyors((values) => [conveyor, ...values]);
    setConveyorResetKey((value) => value + 1);
    setSelectedConveyorId(id);
    setTabs((values) =>
      withTab(
        values.filter((tab) => tab.page !== "conveyor-registration"),
        { key: "conveyors", page: "conveyors" }
      )
    );
    setActive("conveyors");
    setNotice(`${draft.name} 컨베이어를 등록했습니다.`);
  };
  const openProject = (id: string, origin?: WorkspacePage) =>
    openTab({
      key: `project:${id}`,
      page: "project-detail",
      projectId: id,
      ...(origin ? { origin } : {}),
    });
  // Closing a registration with unsaved input asks first. The draft lives only in this sample's state,
  // so a reload still starts the form empty.
  const discardsDraft = (closing: readonly WorkspaceTab[]) =>
    closing.some((tab) => tab.page === "conveyor-registration") &&
    !!registrationForm.current?.hasUnsavedChanges();
  // Removes a tab and selects its neighbour in one update, so the URL, title and stored tabs never pass through another screen.
  const removeTab = (key: string) => {
    const index = tabs.findIndex((tab) => tab.key === key);
    if (index < 0) return;
    if (key === active) focusTabAfterClose.current = "from-menu";
    setTabs((values) => values.filter((tab) => tab.key !== key));
    const next = tabs[index - 1] ?? tabs[index + 1];
    if (key === active && next) activate(next.key);
  };
  const closeTab = (key: string) => {
    const tab = tabs.find((item) => item.key === key);
    if (!tab || tab.page === "home") return;
    if (discardsDraft([tab])) {
      setCloseRequest({ scope: "tab", key });
      return;
    }
    removeTab(key);
  };
  const applyWorkTabClose = (scope: "others" | "all") => {
    if (scope === "all") {
      setTabs([{ key: "home", page: "home" }]);
      setActive("home");
    } else
      setTabs((values) =>
        values.filter((tab) => tab.page === "home" || tab.key === active)
      );
  };
  const closeWorkTabs = (scope: "others" | "all") => {
    const closing = tabs.filter(
      (tab) => tab.page !== "home" && (scope === "all" || tab.key !== active)
    );
    if (discardsDraft(closing)) setCloseRequest({ scope });
    else applyWorkTabClose(scope);
  };
  const discardDraftAndClose = () => {
    const request = closeRequest;
    setCloseRequest(null);
    if (!request) return;
    if (request.scope === "tab") {
      removeTab(request.key);
      return;
    }
    focusTabAfterClose.current = "always";
    applyWorkTabClose(request.scope);
  };
  const updateProject = (id: string, patch: Partial<Project>) => {
    setProjects((values) =>
      values.map((project) =>
        project.id === id ? { ...project, ...patch } : project
      )
    );
    setNotice("프로젝트 변경사항을 적용했습니다.");
  };
  const confirmDelete = () => {
    const ids = new Set(deleteProjects.map((project) => project.id));
    if (!ids.size) {
      setDeleteProjectIds(null);
      return;
    }
    const remainingTabs = tabs.filter(
      (tab) => tab.page !== "project-detail" || !ids.has(tab.projectId ?? "")
    );
    setProjects((values) => values.filter((project) => !ids.has(project.id)));
    setTabs(remainingTabs);
    if (!remainingTabs.some((tab) => tab.key === active))
      setActive(remainingTabs[remainingTabs.length - 1]?.key ?? "home");
    if (detailProjectId && ids.has(detailProjectId)) setDetailProjectId(null);
    deleteConfirmed.current = true;
    setDeleteProjectIds(null);
    setNotice(`${ids.size}개 프로젝트를 삭제했습니다.`);
  };
  React.useEffect(() => {
    document.title = `${tabTitle(activeTab)} · ${
      settings.name
    } | NOVA Workspace`;
  }, [activeTab, projects, settings.name]);
  React.useEffect(() => {
    if (activeTab.page !== "conveyors") setSelectedConveyorId(null);
  }, [activeTab.page]);
  // The URL hash follows the active tab; the plain sample URL stays untouched while the default screen is showing.
  React.useEffect(() => {
    const hash = workspaceTabHash(activeTab);
    if (
      location.hash === hash ||
      (!location.hash && activeTab.key === defaultWorkspaceTabKey)
    )
      return;
    history.replaceState(
      workspaceRouteState(activeTab),
      "",
      `${location.pathname}${location.search}${hash}`
    );
  }, [activeTab]);
  React.useEffect(() => {
    storeWorkspaceTabs(tabs, active, layout);
  }, [tabs, active, layout]);
  React.useEffect(() => {
    const restore = () => {
      const next = resolveWorkspaceRoute(
        withRouteOrigin(parseWorkspaceHash(location.hash), history.state),
        tabs,
        projects
      );
      // History moves away without closing anything, so a pending close is dropped with the draft kept.
      setCloseRequest(null);
      setTabs(keepScreens(next.tabs, next.active));
      setActive(next.active);
      expandFor(next.tabs.find((tab) => tab.key === next.active));
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [tabs, projects, workTabs]);
  // Without tabs, opening a detail or going back hides the control that had focus. The screen takes the focus
  // back to the control last used on it, such as the project's row, or to the screen itself.
  const shownScreen = React.useRef(active);
  React.useEffect(() => {
    if (shownScreen.current === active) return;
    shownScreen.current = active;
    if (workTabs) return;
    const focused = document.activeElement;
    if (
      focused &&
      focused !== document.body &&
      !focused.closest("[hidden], dialog:not([open])")
    )
      return;
    const control = screenFocus.current.get(active);
    // The hidden screen kept its scroll position, so focusing must not move it.
    if (control?.isConnected) control.focus({ preventScroll: true });
    if (!control || document.activeElement !== control)
      workspaceRef.current
        ?.querySelector<HTMLElement>(
          ".layout-workspace-tabs > .idsTabs-panel:not([hidden])"
        )
        ?.focus({ preventScroll: true });
  }, [active, workTabs]);
  React.useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        event.preventDefault();
        setSearch("");
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  // Runs once the closed tabs are gone and any confirmation dialog has closed and returned focus.
  // Tabs keeps focus on controls outside it. A menu that opened the closed screen has done its job, so focus moves
  // on to the selected tab; a field or any other control keeps it.
  React.useEffect(() => {
    const move = focusTabAfterClose.current;
    if (closeRequest || !move) return;
    focusTabAfterClose.current = false;
    if (move === "from-menu" && !document.activeElement?.closest(menuControls))
      return;
    workspaceRef.current
      ?.querySelector<HTMLElement>(
        '.layout-workspace-tabs > .idsTabs-list [role="tab"][aria-selected="true"]'
      )
      ?.focus();
  }, [closeRequest, tabs]);
  React.useEffect(() => {
    if (deleteProjectIds) deleteCancel.current?.focus();
    else if (deleteConfirmed.current) {
      deleteConfirmed.current = false;
      workspaceRef.current
        ?.querySelector<HTMLElement>(
          ".idsTabs-panel:not([hidden]) .idsDataGrid-scroll"
        )
        ?.focus();
    }
  }, [deleteProjectIds]);
  React.useEffect(() => {
    if (!notificationOpen) return;
    setNotificationNow(Date.now());
    const timer = window.setInterval(
      () => setNotificationNow(Date.now()),
      60_000
    );
    return () => window.clearInterval(timer);
  }, [notificationOpen]);
  React.useEffect(() => {
    const media = window.matchMedia("(min-width: 901px)");
    const change = () => {
      if (media.matches) setMobileOpen(false);
    };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  const createProject = (draft: ProjectDraft) => {
    const id = `PRJ-${String(
      Math.max(
        0,
        ...projects.map((project) => Number(project.id.split("-")[1]))
      ) + 1
    ).padStart(3, "0")}`;
    setProjects((values) => [
      {
        ...draft,
        id,
        owner: currentMember.name,
        status: "준비 중",
        progress: 0,
      },
      ...values,
    ]);
    setCreateOpen(false);
    openProject(id, listOrigin(activeTab));
    setNotice(`“${draft.name}” 프로젝트를 만들었습니다.`);
  };
  const saveProfile = (profile: Pick<Member, "name" | "email">) => {
    setMembers((values) =>
      values.map((member) =>
        member.id === currentMember.id ? { ...member, ...profile } : member
      )
    );
    if (profile.name !== currentMember.name)
      setProjects((values) =>
        values.map((project) =>
          project.owner === currentMember.name
            ? { ...project, owner: profile.name }
            : project
        )
      );
    setAccountOpen(false);
    setNotice("프로필을 저장했습니다.");
  };
  const inviteMember = (member: Omit<Member, "id">) => {
    if (
      members.some(
        (item) => item.email.toLowerCase() === member.email.toLowerCase()
      )
    ) {
      setNotice("이미 등록된 이메일입니다.");
      return;
    }
    if (
      !member.roles.length ||
      member.roles.some(
        (name) => !workspaceRoles.some((role) => role.name === name)
      )
    ) {
      setNotice("현재 사용할 수 있는 역할을 선택해주세요.");
      return;
    }
    setMembers((values) => [
      ...values,
      {
        ...member,
        roles: [...new Set(member.roles)],
        id: `member-${Date.now()}`,
      },
    ]);
    setInviteOpen(false);
    setNotice(`${member.name}님을 샘플 멤버 목록에 추가했습니다.`);
  };
  const createWorkspaceRole = (
    details: Pick<WorkspaceRole, "name" | "description">
  ) => {
    const name = details.name.trim().normalize("NFC");
    if (
      !name ||
      workspaceRoles.some(
        (role) =>
          role.name.normalize("NFC").toLocaleLowerCase() ===
          name.toLocaleLowerCase()
      )
    ) {
      setNotice("중복되지 않는 역할 이름을 입력해주세요.");
      return "";
    }
    const id = `role-${Date.now()}-${++roleSequence.current}`;
    setWorkspaceRoles((values) => [
      ...values,
      {
        id,
        name,
        description: details.description.trim(),
        permissions: [],
        notifications: {},
      },
    ]);
    setNotice(`“${name}” 역할을 추가했습니다. 권한과 알림을 설정해주세요.`);
    return id;
  };
  const updateWorkspaceRole = (
    id: string,
    details: Pick<WorkspaceRole, "name" | "description">
  ) => {
    const current = workspaceRoles.find((role) => role.id === id),
      name = details.name.trim().normalize("NFC");
    if (!current) return;
    if (
      !name ||
      workspaceRoles.some(
        (role) =>
          role.id !== id &&
          role.name.normalize("NFC").toLocaleLowerCase() ===
            name.toLocaleLowerCase()
      )
    ) {
      setNotice("중복되지 않는 역할 이름을 입력해주세요.");
      return;
    }
    setWorkspaceRoles((values) =>
      values.map((role) =>
        role.id === id
          ? { ...role, name, description: details.description.trim() }
          : role
      )
    );
    if (name !== current.name)
      setMembers((values) =>
        values.map((member) =>
          member.roles.includes(current.name)
            ? {
                ...member,
                roles: [
                  ...new Set(
                    member.roles.map((value) =>
                      value === current.name ? name : value
                    )
                  ),
                ],
              }
            : member
        )
      );
    setNotice("역할 정보를 수정했습니다.");
  };
  const deleteWorkspaceRole = (id: string, replacementId?: string) => {
    const current = workspaceRoles.find((role) => role.id === id);
    if (!current) return;
    const used = members.some((member) => member.roles.includes(current.name));
    const replacement = workspaceRoles.find(
      (role) => role.id !== id && role.id === replacementId
    );
    if (used && !replacement) {
      setNotice("사용 중인 역할은 대체 역할을 선택해야 삭제할 수 있습니다.");
      return;
    }
    if (used && replacement)
      setMembers((values) =>
        values.map((member) =>
          member.roles.includes(current.name)
            ? {
                ...member,
                roles: [
                  ...new Set([
                    ...member.roles.filter((name) => name !== current.name),
                    replacement.name,
                  ]),
                ],
              }
            : member
        )
      );
    setWorkspaceRoles((values) => values.filter((role) => role.id !== id));
    setNotice(`“${current.name}” 역할을 삭제했습니다.`);
  };
  const renderPage = (tab: WorkspaceTab) => {
    if (tab.page === "not-found")
      return (
        <NotFoundPage
          path={tab.path ?? ""}
          projectId={tab.projectId}
          onPage={openPage}
        />
      );
    if (tab.page === "project-detail") {
      const project = projects.find((item) => item.id === tab.projectId);
      // A detail tab never renders empty; a missing project offers the way back.
      return project ? (
        <ProjectDetailPage
          project={project}
          members={members}
          onUpdate={updateProject}
          onPage={(page) =>
            openPage(page === "projects" ? tab.origin ?? page : page)
          }
        />
      ) : (
        <NotFoundPage
          path={`projects/${tab.projectId ?? ""}`}
          projectId={tab.projectId}
          onPage={openPage}
        />
      );
    }
    if (tab.page === "home")
      return (
        <HomePage
          projects={projects}
          members={members}
          onOpen={openProject}
          onPage={openPage}
        />
      );
    if (tab.page === "master-detail")
      return (
        <MasterDetailPage
          projects={projects}
          members={members}
          onUpdate={updateProject}
          onOpen={(id) => openProject(id, listOrigin(tab))}
        />
      );
    if (tab.page === "members")
      return (
        <MembersPage
          members={members}
          roleOptions={roleOptions}
          onInvite={() => setInviteOpen(true)}
          onRole={(id, roles) => {
            const assigned = [
              ...new Set(
                roles.filter((name) =>
                  workspaceRoles.some((role) => role.name === name)
                )
              ),
            ];
            setMembers((values) =>
              values.map((member) =>
                member.id === id ? { ...member, roles: assigned } : member
              )
            );
            setNotice("멤버 역할을 변경했습니다.");
          }}
        />
      );
    if (tab.page === "role-management")
      return (
        <RoleManagementPage
          roles={workspaceRoles}
          members={members}
          onCreate={createWorkspaceRole}
          onUpdate={updateWorkspaceRole}
          onDelete={deleteWorkspaceRole}
          onSave={(id, connections) => {
            setWorkspaceRoles((values) =>
              values.map((role) =>
                role.id === id ? { ...role, ...connections } : role
              )
            );
            setNotice("역할의 권한과 알림 설정을 저장했습니다.");
          }}
        />
      );
    if (tab.page === "conveyors")
      return (
        <ConveyorCatalogPage
          conveyors={inspectedConveyors}
          onCreate={() => openPage("conveyor-registration")}
          selectedId={
            activeTab.page === "conveyors" ? selectedConveyorId : null
          }
          onSelect={setSelectedConveyorId}
          resetKey={conveyorResetKey}
          onInspections={openInspections}
        />
      );
    if (tab.page === "conveyor-registration")
      return (
        <ConveyorRegistrationPage
          ref={registrationForm}
          active={activeTab.page === "conveyor-registration"}
          existingCodes={conveyors.map((conveyor) => conveyor.code)}
          onCreate={createConveyor}
          onCancel={() => {
            setTabs((values) =>
              withTab(
                values.filter((item) => item.page !== "conveyor-registration"),
                { key: "conveyors", page: "conveyors" }
              )
            );
            setActive("conveyors");
          }}
        />
      );
    if (tab.page === "inspections")
      return (
        <InspectionCalendarPage
          active={activeTab.page === "inspections"}
          conveyors={inspectedConveyors}
          inspections={inspections}
          request={inspectionRequest}
          onSave={saveInspection}
          onViewConveyor={(id) => {
            setConveyorResetKey((value) => value + 1);
            setSelectedConveyorId(id);
            openPage("conveyors");
          }}
        />
      );
    if (tab.page === "settings")
      return (
        <SettingsPage
          settings={settings}
          onSave={(patch) => {
            setSettings((values) => ({ ...values, ...patch }));
            setNotice("워크스페이스 설정을 저장했습니다.");
          }}
        />
      );
    if (tab.page === "notifications")
      return (
        <NotificationSettingsPage
          settings={settings}
          onChange={(patch) =>
            setSettings((values) => ({ ...values, ...patch }))
          }
        />
      );
    if (tab.page === "vertical-settings")
      return (
        <VerticalSettingsPage
          settings={settings}
          onSave={(patch) => {
            setSettings((values) => ({ ...values, ...patch }));
            setNotice("워크스페이스 설정을 저장했습니다.");
          }}
          onChange={(patch) =>
            setSettings((values) => ({ ...values, ...patch }))
          }
        />
      );
    return (
      <ProjectsPage
        page={tab.page}
        projects={projects}
        onOpen={
          workTabs
            ? setDetailProjectId
            : (id) => openProject(id, listOrigin(tab))
        }
        onCreate={() => setCreateOpen(true)}
        onDelete={setDeleteProjectIds}
      />
    );
  };
  const tree = filterWorkspaceTree(
    workspaceTree(settings.sideMenuStyle),
    menuQuery
  );
  const sidebarProps = {
    items: tree,
    query: menuQuery,
    onQuery: (value: string) => {
      setMenuQuery(value);
      setSearchExpanded(defaultExpanded);
    },
    selected,
    expanded: menuQuery ? searchExpanded : expanded,
    onExpanded: menuQuery ? setSearchExpanded : setExpanded,
    onPage: openPage,
    sideMenuStyle: settings.sideMenuStyle,
  };
  const needle = search.trim().toLocaleLowerCase();
  const menuResults = (Object.keys(pageInfo) as WorkspacePage[]).filter(
    (page) =>
      `${pageInfo[page].title} ${pageInfo[page].group}`
        .toLocaleLowerCase()
        .includes(needle)
  );
  const projectResults = projects
    .filter((project) =>
      `${project.name} ${project.id}`.toLocaleLowerCase().includes(needle)
    )
    .slice(0, 5);
  const tabMenuItems = [
    ...tabs.map((tab) => ({
      value: `tab:${tab.key}`,
      label: `${tabTitle(tab)}${tab.key === active ? " (현재)" : ""}`,
    })),
    {
      value: "others",
      label: "다른 작업 탭 닫기",
      disabled: tabs.length <= (active === "home" ? 1 : 2),
    },
    { value: "all", label: "작업 탭 모두 닫기", disabled: tabs.length === 1 },
  ];
  const workspaceTabItems = tabs.map((tab) => ({
    value: tab.key,
    label: (
      <>
        <span>{tabTitle(tab)}</span>
        {tab.page === "home" && <span className="sr-only"> (고정)</span>}
      </>
    ),
    closable: tab.page !== "home",
    closeLabel: `${tabTitle(tab)} 탭 닫기`,
    content: <div className="layout-page-content">{renderPage(tab)}</div>,
  }));
  const navigation = { selected: selectedPage, onPage: openPage };
  const workTabsSwitch = layout !== "sidebar" && (
    <div className="layout-work-tabs-switch">
      <Switch
        label="작업 탭"
        checked={workTabs}
        onChange={(event) => changeWorkTabs(event.target.checked)}
      />
    </div>
  );
  return (
    <div
      className="layout-sample-app"
      data-layout={layout}
      data-work-tabs={workTabs ? "on" : "off"}
    >
      <a
        className="layout-sample-skip"
        href="#workspace-content"
        onClick={(event) => {
          event.preventDefault();
          document
            .querySelector<HTMLElement>(
              ".layout-workspace-tabs .idsTabs-panel:not([hidden])"
            )
            ?.focus();
        }}
      >
        콘텐츠로 바로가기
      </a>
      {layout === "sidebar" && (
        <aside className="layout-workspace-sidebar" aria-label="사이드바">
          <SidebarNavigation {...sidebarProps} />
        </aside>
      )}
      {layout === "icon-rail" && (
        <div className="layout-rail-column">
          <div className="layout-topbar-brand">
            <WorkspaceBrand />
          </div>
          <RailNavigation {...navigation} />
        </div>
      )}
      <header className="layout-workspace-topbar" aria-label="탑바">
        {layout !== "sidebar" && layout !== "icon-rail" && (
          <div className="layout-topbar-brand">
            <WorkspaceBrand />
          </div>
        )}
        {layout === "top-menu" && <TopMenuNavigation {...navigation} />}
        {layout === "top-side" && <CategoryNavigation {...navigation} />}
        {layout === "full-menu" && <FullMenuNavigation {...navigation} />}
        <div className="layout-topbar-location">
          <Button
            variant="ghost"
            className="layout-mobile-menu"
            aria-label="메뉴 열기"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Icon name="menu" />
          </Button>
          <nav aria-label="현재 위치">
            {breadcrumbs.map((title, index) => (
              <React.Fragment key={`${index}-${title}`}>
                {index > 0 && <Icon name="keyboard-arrow-right" />}
                {index === breadcrumbs.length - 1 ? (
                  <strong aria-current="page">{title}</strong>
                ) : (
                  <span>{title}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        </div>
        <div className="layout-topbar-tools">
          {workTabsSwitch}
          <Button
            variant="outline"
            color="secondary"
            className="layout-quick-search"
            onClick={() => {
              setSearch("");
              setSearchOpen(true);
            }}
            aria-label="빠른 검색"
          >
            <Icon name="search" />
            <span>메뉴 및 프로젝트 검색</span>
            <kbd>⌘ K</kbd>
          </Button>
          {/* Floats at the bottom right on wide screens; stays here at 600px and below (layout-patterns.css). */}
          <div className="layout-floating-settings">
            <SiteSettings tooltipPlacement="bottom" />
          </div>
          <ThemeControl tooltipPlacement="bottom" />
          <div className="layout-notification-popover">
            <Popover
              placement="bottom-end"
              open={notificationOpen}
              onOpenChange={setNotificationOpen}
              label="업무 알림"
              trigger={
                <IconButton
                  variant="outline"
                  color="primary"
                  label={`업무 알림${
                    unread.length ? ` ${unread.length}개` : ""
                  }`}
                >
                  <Badge dot={unread.length > 0}>
                    <Icon name="bell" />
                  </Badge>
                </IconButton>
              }
            >
              <header>
                <h2>알림</h2>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!unread.length}
                  onClick={() => setUnread([])}
                >
                  모두 읽음
                </Button>
              </header>
              <button
                type="button"
                className={unread.includes("reviews") ? "is-unread" : undefined}
                onClick={() =>
                  setUnread((values) =>
                    values.filter((value) => value !== "reviews")
                  )
                }
              >
                <Icon name="check-circle" />
                <span className="layout-notification-copy">
                  <span className="layout-notification-title">
                    <strong>프로젝트 검토 요청</strong>
                    {unread.includes("reviews") && (
                      <span className="layout-notification-unread">
                        <span className="sr-only">안 읽음</span>
                      </span>
                    )}
                  </span>
                  <time
                    dateTime={new Date(notificationTimes.reviews).toISOString()}
                  >
                    {notificationAge(
                      notificationTimes.reviews,
                      notificationNow
                    )}
                  </time>
                  <small>팀의 검토 대기 프로젝트를 확인해주세요.</small>
                </span>
              </button>
              <button
                type="button"
                className={
                  unread.includes("project:PRJ-001") ? "is-unread" : undefined
                }
                onClick={() =>
                  setUnread((values) =>
                    values.filter((value) => value !== "project:PRJ-001")
                  )
                }
              >
                <Icon name="folder" />
                <span className="layout-notification-copy">
                  <span className="layout-notification-title">
                    <strong>디자인 시스템 v2</strong>
                    {unread.includes("project:PRJ-001") && (
                      <span className="layout-notification-unread">
                        <span className="sr-only">안 읽음</span>
                      </span>
                    )}
                  </span>
                  <time
                    dateTime={new Date(notificationTimes.project).toISOString()}
                  >
                    {notificationAge(
                      notificationTimes.project,
                      notificationNow
                    )}
                  </time>
                  <small>프로젝트 진행 현황을 확인하세요.</small>
                </span>
              </button>
              <button
                type="button"
                className={
                  unread.includes("design-guide") ? "is-unread" : undefined
                }
                onClick={() =>
                  setUnread((values) =>
                    values.filter((value) => value !== "design-guide")
                  )
                }
              >
                <Icon name="bell" />
                <span className="layout-notification-copy">
                  <span className="layout-notification-title">
                    <strong>디자인 가이드 업데이트</strong>
                    {unread.includes("design-guide") && (
                      <span className="layout-notification-unread">
                        <span className="sr-only">안 읽음</span>
                      </span>
                    )}
                  </span>
                  <time
                    dateTime={new Date(notificationTimes.guide).toISOString()}
                  >
                    {notificationAge(notificationTimes.guide, notificationNow)}
                  </time>
                  <small>
                    새 디자인 가이드가 등록되었습니다. 변경된 컴포넌트 사용법을
                    확인해주세요.
                  </small>
                </span>
              </button>
            </Popover>
          </div>
          <div className="layout-account-menu">
            <DropdownMenu
              placement="bottom-end"
              label="사용자 메뉴"
              trigger={
                <Button variant="outline">
                  <Avatar
                    size="sm"
                    shape="circle"
                    color="neutral"
                    aria-hidden="true"
                  >
                    {Array.from(currentMember.name)[0]}
                  </Avatar>
                  <span className="layout-account-name">
                    {currentMember.name}
                  </span>
                  <span className="sr-only"> 사용자 메뉴</span>
                  <Icon name="keyboard-arrow-down" />
                </Button>
              }
              onSelect={(value) => {
                if (value === "account") setAccountOpen(true);
                else openPage(value as WorkspacePage);
              }}
            >
              <DropdownMenuItem value="account" icon={<Icon name="user" />}>
                내 프로필
              </DropdownMenuItem>
              <DropdownMenuItem
                value="settings"
                icon={<Icon name="settings" />}
              >
                워크스페이스 설정
              </DropdownMenuItem>
              <DropdownMenuItem
                value="notifications"
                icon={<Icon name="bell" />}
              >
                알림 설정
              </DropdownMenuItem>
            </DropdownMenu>
          </div>
        </div>
      </header>
      {layout === "top-side" && <CategorySideNavigation {...navigation} />}
      <main
        ref={workspaceRef}
        className="layout-workspace-content"
        id="workspace-content"
        aria-label="콘텐츠 영역"
        onFocusCapture={(event) => {
          const target = event.target as HTMLElement;
          if (target.closest(".layout-workspace-tabs > .idsTabs-panel"))
            screenFocus.current.set(active, target);
        }}
      >
        {workTabs && (
          <WorkspaceTabsToolbar
            workspaceRef={workspaceRef}
            items={tabMenuItems}
            onSelect={(value) => {
              if (value.startsWith("tab:")) {
                activate(value.slice(4));
                return;
              }
              closeWorkTabs(value === "all" ? "all" : "others");
            }}
          />
        )}
        <Tabs
          className="layout-workspace-tabs"
          label="열린 업무 화면"
          value={active}
          onValueChange={activate}
          onClose={closeTab}
          items={workspaceTabItems}
        />
      </main>
      <span className="sr-only" role="status">
        {notice}
      </span>
      <Drawer
        side="left"
        size={288}
        style={{ width: "min(288px, calc(100% - 36px))" }}
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        className="layout-mobile-sidebar"
        aria-label="워크스페이스 메뉴"
      >
        <SidebarNavigation
          {...sidebarProps}
          mobile
          tools={workTabsSwitch}
          onClose={() => setMobileOpen(false)}
        />
      </Drawer>
      <Dialog
        open={deleteProjectIds !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteProjectIds(null);
        }}
        variant="divided"
        aria-labelledby="workspace-delete-title"
        aria-describedby="workspace-delete-description"
      >
        <header>
          <DialogTitle id="workspace-delete-title">프로젝트 삭제</DialogTitle>
          <Button
            size="sm"
            variant="ghost"
            aria-label="닫기"
            onClick={() => setDeleteProjectIds(null)}
          >
            <Icon name="x" />
          </Button>
        </header>
        <DialogContent>
          <p id="workspace-delete-description">
            선택한 {shownDeleteProjects.length}개 프로젝트를 삭제할까요?
          </p>
          <ul className="layout-delete-project-list">
            {shownDeleteProjects.slice(0, 3).map((project) => (
              <li key={project.id}>
                <strong>{project.name}</strong>
                <span>{project.id}</span>
              </li>
            ))}
            {shownDeleteProjects.length > 3 && (
              <li className="layout-delete-project-summary">
                외 {shownDeleteProjects.length - 3}개 프로젝트
              </li>
            )}
          </ul>
          {workTabs && (
            <p className="component-helper">
              열려 있는 해당 프로젝트의 상세 탭도 함께 닫힙니다.
            </p>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            ref={deleteCancel}
            variant="outline"
            onClick={() => setDeleteProjectIds(null)}
          >
            취소
          </Button>
          <Button
            color="danger"
            disabled={!deleteProjects.length}
            onClick={confirmDelete}
          >
            <Icon name="trash" />
            삭제
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={closeRequest !== null}
        className="layout-discard-dialog"
        onOpenChange={(open) => {
          if (!open) setCloseRequest(null);
        }}
        variant="divided"
        initialFocusRef={keepDraftButton}
        aria-labelledby="workspace-discard-title"
        aria-describedby="workspace-discard-description"
      >
        <header>
          <DialogTitle id="workspace-discard-title">
            {discardTitles[shownCloseRequest?.scope ?? "tab"]}
          </DialogTitle>
          <Button
            size="sm"
            variant="ghost"
            aria-label="확인 창 닫기"
            onClick={() => setCloseRequest(null)}
          >
            <Icon name="x" />
          </Button>
        </header>
        <DialogContent>
          <p id="workspace-discard-description">
            탭을 닫으면 입력한 컨베이어 정보와 유닛 구성이 사라집니다.
          </p>
        </DialogContent>
        <DialogActions>
          <Button
            ref={keepDraftButton}
            variant="outline"
            onClick={() => setCloseRequest(null)}
          >
            계속 작성
          </Button>
          <Button
            variant="outline"
            color="danger"
            onClick={discardDraftAndClose}
          >
            저장하지 않고 닫기
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={searchOpen}
        initialFocusRef={searchInput}
        onOpenChange={setSearchOpen}
        variant="divided"
        className="layout-command-dialog"
        aria-labelledby="workspace-search-title"
        aria-describedby="workspace-search-description"
        closeOnBackdrop
      >
        <header>
          <div>
            <DialogTitle id="workspace-search-title">빠른 검색</DialogTitle>
            <p id="workspace-search-description">
              메뉴나 프로젝트를 검색해 빠르게 이동하세요.
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            aria-label="검색 닫기"
            onClick={() => setSearchOpen(false)}
          >
            <Icon name="x" />
          </Button>
        </header>
        <DialogContent>
          {searchShown && (
            <CommandPalette
              ref={searchInput}
              label="메뉴 및 프로젝트 검색"
              placeholder="어떤 화면을 찾으세요?"
              query={search}
              onQueryChange={setSearch}
              filter={false}
              items={[
                ...menuResults.map((page) => ({
                  id: "menu:" + page,
                  group: "메뉴",
                  icon: <Icon name={pageInfo[page].icon} />,
                  label: pageInfo[page].title,
                  description: pageInfo[page].group,
                })),
                ...projectResults.map((project) => ({
                  id: "project:" + project.id,
                  group: "프로젝트",
                  icon: <Icon name="folder" />,
                  label: project.name,
                  description: project.id,
                })),
              ]}
              onSelect={({ id }) => {
                const menu = menuResults.find((page) => "menu:" + page === id);
                if (menu) openPage(menu);
                else openProject(id.slice("project:".length));
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!detailProject}
        onOpenChange={(open) => {
          if (!open) setDetailProjectId(null);
        }}
        variant="divided"
        className="layout-project-detail-dialog"
        aria-labelledby="workspace-project-detail-title"
        closeOnBackdrop
      >
        <header>
          <div>
            <DialogTitle id="workspace-project-detail-title">
              프로젝트 상세
            </DialogTitle>
            {shownDetailProject && (
              <p>
                {shownDetailProject.name} · {shownDetailProject.id}
              </p>
            )}
          </div>
          <Button
            size="sm"
            variant="ghost"
            aria-label="닫기"
            onClick={() => setDetailProjectId(null)}
          >
            <Icon name="x" />
          </Button>
        </header>
        <DialogContent>
          {shownDetailProject && (
            <ProjectDetailContent
              project={shownDetailProject}
              members={members}
              onUpdate={updateProject}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="outline" onClick={() => setDetailProjectId(null)}>
            닫기
          </Button>
          <Button
            onClick={() => {
              if (detailProject) {
                setDetailProjectId(null);
                openProject(detailProject.id, listOrigin(activeTab));
              }
            }}
          >
            새 탭으로 열기
            <Icon name="arrow-right" />
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        variant="divided"
        className="layout-project-create-dialog"
        aria-labelledby="workspace-create-title"
        closeOnBackdrop
      >
        <header>
          <DialogTitle id="workspace-create-title">새 프로젝트</DialogTitle>
          <Button
            size="sm"
            variant="ghost"
            aria-label="닫기"
            onClick={() => setCreateOpen(false)}
          >
            <Icon name="x" />
          </Button>
        </header>
        <DialogContent>
          {createShown && (
            <ProjectForm id={createFormId} onCreate={createProject} />
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="outline" onClick={() => setCreateOpen(false)}>
            취소
          </Button>
          <Button type="submit" form={createFormId}>
            프로젝트 만들기
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        variant="divided"
        aria-labelledby="workspace-invite-title"
        closeOnBackdrop
      >
        <header>
          <DialogTitle id="workspace-invite-title">멤버 초대</DialogTitle>
          <Button
            size="sm"
            variant="ghost"
            aria-label="닫기"
            onClick={() => setInviteOpen(false)}
          >
            <Icon name="x" />
          </Button>
        </header>
        <DialogContent>
          {inviteShown && (
            <InviteMemberForm
              id={inviteFormId}
              onInvite={inviteMember}
              existingEmails={members.map((member) => member.email)}
              roleOptions={roleOptions}
              defaultRole={defaultInviteRole}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="outline" onClick={() => setInviteOpen(false)}>
            취소
          </Button>
          <Button
            type="submit"
            form={inviteFormId}
            disabled={!roleOptions.length}
          >
            멤버 추가
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={accountOpen}
        onOpenChange={setAccountOpen}
        size="sm"
        variant="divided"
        aria-labelledby="workspace-account-title"
        aria-describedby="workspace-account-description"
        closeOnBackdrop
      >
        <header>
          <div>
            <DialogTitle id="workspace-account-title">내 프로필</DialogTitle>
            <p id="workspace-account-description">
              이름과 이메일을 수정할 수 있습니다.
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            aria-label="닫기"
            onClick={() => setAccountOpen(false)}
          >
            <Icon name="x" />
          </Button>
        </header>
        <DialogContent>
          {accountShown && (
            <>
              <div className="layout-profile">
                <Avatar size="lg" shape="circle" color="neutral">
                  {Array.from(currentMember.name)[0]}
                </Avatar>
              </div>
              <ProfileForm
                id={profileFormId}
                member={currentMember}
                members={members}
                onSave={saveProfile}
                roleOptions={profileRoleOptions}
              />
              <Button
                className="layout-profile-settings"
                variant="outline"
                onClick={() => {
                  setAccountOpen(false);
                  openPage("settings");
                }}
              >
                워크스페이스 설정
              </Button>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="outline" onClick={() => setAccountOpen(false)}>
            취소
          </Button>
          <Button type="submit" form={profileFormId}>
            저장
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
