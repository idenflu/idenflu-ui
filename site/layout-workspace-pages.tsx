import { PageHeader } from "./page-heading";
import * as React from "react";
import {
  Avatar,
  Chip,
  Button,
  DataGrid,
  DatePicker,
  FilterBar,
  MultiSelect,
  NumberField,
  Progress,
  Select,
  Switch,
  Table,
  TableContainer,
  TableHeader,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  Tabs,
  TextArea,
  TextField,
  type DataGridColumn,
  type DataGridFilters,
  type DateValue,
  type FilterBarFilter,
  type SelectOption,
} from "@idenflu/idf-ui-react";
import { FolderIcon, UsersIcon, UserIcon, MailIcon, ShieldCheckIcon, ArrowUpIcon, FilterClearIcon, SearchIcon, PlusIcon, EditIcon, TrashIcon, ArrowRightIcon, ArrowLeftIcon, InfoIcon, CheckIcon, SaveIcon, GridIcon, HomeIcon } from "@idenflu/idf-ui-react/icons";
import {
  badgeVariant,
  pageInfo,
  statuses,
  teams,
  type Member,
  type Project,
  type ProjectDraft,
  type WorkspacePage,
  type WorkspaceSettings,
} from "./layout-workspace-data";

export function ProjectForm({
  id,
  onCreate,
}: {
  id: string;
  onCreate: (draft: ProjectDraft) => void;
}) {
  const [name, setName] = React.useState(""),
    [team, setTeam] = React.useState(teams[0].value),
    [description, setDescription] = React.useState("");
  const [due, setDue] = React.useState<DateValue>("2026-11-20"),
    [error, setError] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null);
  return (
    <form
      id={id}
      className="layout-project-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) {
          setError("프로젝트 이름을 입력해주세요.");
          input.current?.focus();
          return;
        }
        if (!event.currentTarget.reportValidity()) return;
        onCreate({
          name: name.trim(),
          team,
          description: description.trim(),
          due: due ?? "미정",
        });
      }}
    >
      <TextField
        ref={input}
        label="프로젝트 이름"
        prefix={<FolderIcon />}
        prefixDecorative
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setError("");
        }}
        required
        error={error || undefined}
        placeholder="예: 고객 경험 개선"
        maxLength={60}
      />
      <TextArea
        label="프로젝트 설명"
        rows={3}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="목표와 작업 범위를 간단히 적어주세요."
      />
      <div className="layout-project-form-row">
        <Select
          label="담당 팀"
          classNames={{ popup: "layout-team-popup" }}
          prefixIcon={<UsersIcon />}
          value={team}
          options={teams}
          onValueChange={setTeam}
          popupStrategy="fixed"
        />
        <DatePicker classNames={{ popup: "layout-project-calendar" }} label="목표 마감일" value={due} onValueChange={setDue} />
      </div>
    </form>
  );
}

export function InviteMemberForm({
  id,
  onInvite,
  existingEmails,
  roleOptions,
  defaultRole,
}: {
  id: string;
  onInvite: (member: Omit<Member, "id">) => void;
  existingEmails: string[];
  roleOptions: readonly SelectOption[];
  defaultRole: string;
}) {
  const initialRole = roleOptions.some((option) => option.value === defaultRole)
    ? defaultRole
    : "";
  const [name, setName] = React.useState(""),
    [email, setEmail] = React.useState(""),
    [team, setTeam] = React.useState(teams[0].value),
    [role, setRole] = React.useState(initialRole);
  const selectedRole = roleOptions.some((option) => option.value === role)
    ? role
    : initialRole;
  const [error, setError] = React.useState("");
  const emailInput = React.useRef<HTMLInputElement>(null);
  return (
    <form
      id={id}
      className="layout-project-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!selectedRole) return;
        if (
          existingEmails.some(
            (value) => value.toLowerCase() === email.trim().toLowerCase()
          )
        ) {
          setError("이미 등록된 이메일입니다.");
          emailInput.current?.focus();
          return;
        }
        onInvite({
          name: name.trim(),
          email: email.trim(),
          team,
          roles: [selectedRole],
        });
      }}
    >
      <TextField
        label="이름"
        prefix={<UserIcon />}
        prefixDecorative
        value={name}
        onChange={(event) => setName(event.target.value)}
        required
        pattern=".*\S.*"
        autoFocus
      />
      <TextField
        ref={emailInput}
        label="이메일"
        type="email"
        prefix={<MailIcon />}
        prefixDecorative
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setError("");
        }}
        error={error || undefined}
        required
        placeholder="name@example.com"
      />
      <Select
        label="소속 팀"
        prefixIcon={<UsersIcon />}
        value={team}
        options={teams}
        onValueChange={setTeam}
        popupStrategy="fixed"
      />
      <Select
        label="역할"
        prefixIcon={<ShieldCheckIcon />}
        value={selectedRole}
        options={roleOptions}
        onValueChange={setRole}
        popupStrategy="fixed"
        required
        disabled={!roleOptions.length}
        helperText={
          !roleOptions.length
            ? "멤버를 초대하려면 역할을 먼저 추가하세요."
            : undefined
        }
      />
      <p className="component-helper">
        샘플 멤버 목록에 추가하며 실제 초대 메일은 전송하지 않습니다.
      </p>
    </form>
  );
}

export function ProfileForm({
  id,
  member,
  members,
  onSave,
  roleOptions,
}: {
  id: string;
  member: Member;
  members: Member[];
  onSave: (profile: Pick<Member, "name" | "email">) => void;
  roleOptions: readonly SelectOption[];
}) {
  const [name, setName] = React.useState(member.name),
    [email, setEmail] = React.useState(member.email);
  const [nameError, setNameError] = React.useState(""),
    [emailError, setEmailError] = React.useState("");
  const nameInput = React.useRef<HTMLInputElement>(null),
    emailInput = React.useRef<HTMLInputElement>(null);
  return (
    <form
      id={id}
      className="layout-project-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const nextName = name.trim(),
          nextEmail = email.trim(),
          others = members.filter((item) => item.id !== member.id);
        if (!nextName) {
          setNameError("이름을 입력해주세요.");
          nameInput.current?.focus();
          return;
        }
        if (
          nextName !== member.name &&
          others.some(
            (item) =>
              item.name.toLocaleLowerCase() === member.name.toLocaleLowerCase()
          )
        ) {
          setNameError("같은 이름의 멤버가 있어 이름을 변경할 수 없습니다.");
          nameInput.current?.focus();
          return;
        }
        if (
          nextName !== member.name &&
          others.some(
            (item) =>
              item.name.toLocaleLowerCase() === nextName.toLocaleLowerCase()
          )
        ) {
          setNameError("이미 사용 중인 이름입니다.");
          nameInput.current?.focus();
          return;
        }
        if (!emailInput.current?.checkValidity()) {
          emailInput.current?.reportValidity();
          return;
        }
        if (
          others.some(
            (item) =>
              item.email.toLocaleLowerCase() === nextEmail.toLocaleLowerCase()
          )
        ) {
          setEmailError("이미 등록된 이메일입니다.");
          emailInput.current?.focus();
          return;
        }
        onSave({ name: nextName, email: nextEmail });
      }}
    >
      <TextField
        ref={nameInput}
        label="이름"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setNameError("");
        }}
        required
        maxLength={60}
        error={nameError || undefined}
        autoFocus
      />
      <TextField
        ref={emailInput}
        label="이메일"
        type="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setEmailError("");
        }}
        required
        maxLength={254}
        error={emailError || undefined}
      />
      <MultiSelect
        label="역할"
        value={member.roles}
        options={roleOptions}
        presentation="inline"
        disabled
        helperText="역할은 멤버 관리에서 변경할 수 있습니다."
        placeholder="지정된 역할이 없습니다"
      />
    </form>
  );
}

const projectQueryDateTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** Conditions of a project query. The keyword keeps its original case for display. */
type ProjectCriteria = { keyword: string; team: string; statuses: string[] };
const statusFilterId = "status:";
const emptyCriteria: ProjectCriteria = { keyword: "", team: "all", statuses: [] };
const sameCriteria = (a: ProjectCriteria, b: ProjectCriteria) =>
  a.keyword === b.keyword &&
  a.team === b.team &&
  a.statuses.length === b.statuses.length &&
  a.statuses.every((status) => b.statuses.includes(status));

// Below this width the name and status share the first screen; other columns are reached by scrolling.
const compactListWidth = 560;
const selectionColumnWidth = 52;
const compactStatusWidth = 100;

/**
 * Width of the area the table scrolls in, so the columns follow the panel rather than the window.
 * 0 until it is measured; a hidden tab keeps the last width.
 */
function useScrollWidth(selector: string) {
  const [root, setRoot] = React.useState<HTMLDivElement | null>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const scroll = root?.querySelector(selector);
    if (!scroll || typeof ResizeObserver === "undefined") return;
    const update = () => {
      if (scroll.clientWidth) setWidth(scroll.clientWidth);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scroll);
    return () => observer.disconnect();
  }, [root, selector]);
  return [setRoot, root, width] as const;
}

export function ProjectsPage({
  page,
  projects,
  onOpen,
  onCreate,
  onDelete,
}: {
  page: "projects" | "active-projects" | "reviews" | "completed";
  projects: Project[];
  onOpen: (id: string) => void;
  onCreate: () => void;
  onDelete: (ids: string[]) => void;
}) {
  const [keyword, setKeyword] = React.useState("");
  const [team, setTeam] = React.useState("all");
  const [selectedStatuses, setSelectedStatuses] = React.useState<string[]>([]);
  // The conditions of the last successful query; null until the next search after a reset.
  const [filters, setFilters] = React.useState<ProjectCriteria | null>(emptyCriteria);
  const [columnFilters, setColumnFilters] = React.useState<DataGridFilters>({});
  const [selected, setSelected] = React.useState<string[]>([]);
  const [scrollResetKey, setScrollResetKey] = React.useState(0);
  const [lastQueriedAt, setLastQueriedAt] = React.useState(() => new Date());
  // The conditions being queried; null when no query is running.
  const [pending, setPending] = React.useState<ProjectCriteria | null>(null);
  const loading = pending !== null;
  const queryTimer = React.useRef<number | null>(null);
  React.useEffect(
    () => () => {
      if (queryTimer.current !== null) window.clearTimeout(queryTimer.current);
    },
    []
  );
  const cancelQuery = () => {
    if (queryTimer.current !== null) window.clearTimeout(queryTimer.current);
    queryTimer.current = null;
    setPending(null);
  };
  // A new query replaces the running one. The results and their applied conditions change
  // only when it succeeds.
  const queryProjects = (nextFilters: ProjectCriteria) => {
    cancelQuery();
    setPending(nextFilters);
    setSelected([]);
    queryTimer.current = window.setTimeout(() => {
      cancelQuery();
      setFilters(nextFilters);
      setScrollResetKey((current) => current + 1);
      setLastQueriedAt(new Date());
    }, 1000 + Math.floor(Math.random() * 2001));
  };
  const fields: ProjectCriteria = { keyword: keyword.trim(), team, statuses: selectedStatuses };
  const searchProjects = () => {
    if (!pending) queryProjects(fields);
  };
  // While a query runs, only fields changed after it started are unapplied.
  const edited = !sameCriteria(fields, pending ?? filters ?? emptyCriteria);
  // Removing an applied condition queries the other applied conditions again, not the
  // fields being edited. It continues from the running query, so removals in a row add up.
  // A field follows only while it still shows the removed value.
  const removeAppliedFilter = (filter: FilterBarFilter) => {
    if (!filters) return;
    const status = filter.id.startsWith(statusFilterId)
      ? filter.id.slice(statusFilterId.length)
      : null;
    const latest = pending ?? filters;
    const removes = (key: "keyword" | "team") =>
      filter.id === key && latest[key] === filters[key];
    const next = {
      keyword: removes("keyword") ? "" : latest.keyword,
      team: removes("team") ? "all" : latest.team,
      statuses: latest.statuses.filter((item) => item !== status),
    };
    if (!sameCriteria(next, latest)) queryProjects(next);
    if (filter.id === "keyword" && keyword.trim() === filters.keyword)
      setKeyword("");
    if (filter.id === "team" && team === filters.team) setTeam("all");
    if (status !== null)
      setSelectedStatuses((current) =>
        current.filter((item) => item !== status)
      );
  };
  const resetProjects = () => {
    cancelQuery();
    setKeyword("");
    setTeam("all");
    setSelectedStatuses([]);
    setFilters(null);
    setColumnFilters({});
    setSelected([]);
    setScrollResetKey((current) => current + 1);
  };
  const filterStatus =
    page === "active-projects"
      ? "진행 중"
      : page === "reviews"
      ? "검토 중"
      : page === "completed"
      ? "완료"
      : null;
  const rows = React.useMemo(
    () =>
      filters
        ? projects.filter(
            (project) =>
              (!filterStatus || project.status === filterStatus) &&
              (!filters.keyword ||
                `${project.name} ${project.id}`
                  .toLocaleLowerCase()
                  .includes(filters.keyword.toLocaleLowerCase())) &&
              (filters.team === "all" || project.team === filters.team) &&
              (!filters.statuses.length ||
                filters.statuses.includes(project.status))
          )
        : [],
    [projects, filterStatus, filters]
  );
  const appliedFilters: FilterBarFilter[] = filters
    ? [
        ...(filters.keyword
          ? [{ id: "keyword", label: "검색어", value: filters.keyword }]
          : []),
        ...(filters.team !== "all"
          ? [
              {
                id: "team",
                label: "담당 팀",
                value:
                  teams.find((option) => option.value === filters.team)
                    ?.label ?? filters.team,
              },
            ]
          : []),
        ...statuses
          .filter((option) => filters.statuses.includes(option.value))
          .map((option) => ({
            id: `${statusFilterId}${option.value}`,
            label: "프로젝트 상태",
            value: option.label,
          })),
      ]
    : [];
  const availableIds = React.useMemo(
    () => new Set(rows.map((row) => row.id)),
    [rows]
  );
  const visibleSelected = selected.filter((id) => availableIds.has(id));
  React.useEffect(() => {
    setSelected((current) => {
      const next = current.filter((id) => availableIds.has(id));
      return next.length === current.length ? current : next;
    });
  }, [availableIds]);
  const [gridRef, , scrollWidth] = useScrollWidth(".layout-project-scroll");
  const compact = scrollWidth > 0 && scrollWidth < compactListWidth;
  // Only the default widths change. A width the user sets on a column stays.
  const columns: DataGridColumn<Project>[] = [
    {
      id: "name",
      header: "프로젝트",
      accessor: (row) => row.name,
      width: compact
        ? Math.min(290, Math.max(120, scrollWidth - selectionColumnWidth - compactStatusWidth))
        : 290,
      minWidth: compact ? 120 : 200,
      filter: "text",
      cell: (row) => (
        <button
          type="button"
          className="layout-project-link"
          onClick={() => onOpen(row.id)}
        >
          <span className="layout-project-link-title">
            <span>{row.name}</span>
            <ArrowUpIcon />
          </span>
          <small>{row.id}</small>
        </button>
      ),
    },
    {
      id: "status",
      header: "상태",
      accessor: (row) => row.status,
      width: compact ? compactStatusWidth : 120,
      filter: "select",
      filterOptions: statuses,
      cell: (row) => (
        <Chip color={badgeVariant(row.status)}>{row.status}</Chip>
      ),
    },
    {
      id: "team",
      header: "담당 팀",
      accessor: (row) => row.team,
      width: 165,
      filter: "select",
      filterOptions: teams,
    },
    {
      id: "owner",
      header: "담당자",
      accessor: (row) => row.owner,
      width: 130,
      filter: "text",
      cell: (row) => (
        <span className="layout-person">
          <Avatar size="sm" shape="circle" color="neutral">
            {row.owner.slice(0, 1)}
          </Avatar>
          {row.owner}
        </span>
      ),
    },
    {
      id: "progress",
      header: "진행률",
      accessor: (row) => row.progress,
      width: 160,
      filter: "number",
      cell: (row) => (
        <span className="layout-progress-cell">
          <Progress
            value={row.progress}
            max={100}
            aria-label={`${row.name} 진행률`}
          />
          <span>{row.progress}%</span>
        </span>
      ),
    },
    {
      id: "due",
      header: "마감일",
      accessor: (row) => row.due,
      width: 135,
      filter: "text",
    },
  ];
  return (
    <>
      <PageHeader
        className="layout-page-heading"
        title={pageInfo[page].title}
        description={pageInfo[page].description}
      />
      <FilterBar
        label="프로젝트 필터 검색"
        classNames={{ fields: "layout-filter-fields", actions: "layout-filter-actions" }}
        className={`layout-filter-panel${
          page === "active-projects" ? " layout-filter-panel--borderless" : ""
        }`}
        onSubmit={searchProjects}
        filters={appliedFilters}
        filtersLabel="적용된 조건"
        onFilterRemove={removeAppliedFilter}
        actions={
          <>
            <Button variant="outline" color="secondary" onClick={resetProjects}>
              <FilterClearIcon />
              초기화
            </Button>
            <Button type="submit" loading={loading}>
              <SearchIcon />
              검색
            </Button>
          </>
        }
      >
        <TextField
          className="layout-project-keyword"
          label="프로젝트명 / ID"
          type="search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="프로젝트명 또는 ID 입력"
          prefix={<SearchIcon />}
          prefixDecorative
          autoComplete="off"
        />
        <Select
          className="layout-project-team-filter"
          label="담당 팀"
          classNames={{ trigger: "layout-project-team-trigger", popup: "layout-project-filter-popup" }}
          value={team}
          onValueChange={setTeam}
          options={[{ value: "all", label: "전체 팀" }, ...teams]}
          popupStrategy="fixed"
        />
        <MultiSelect
          className="layout-inline-select layout-project-status-filter"
          classNames={{ trigger: "layout-project-status-trigger", popup: "layout-project-filter-popup" }}
          label="프로젝트 상태"
          value={selectedStatuses}
          onValueChange={setSelectedStatuses}
          options={statuses}
          placeholder="전체 상태"
          presentation="inline"
          clearable={selectedStatuses.length > 0}
          popupStrategy="fixed"
        />
      </FilterBar>
      {/* The region stays mounted, so its fixed sentence is announced once per change. */}
      <p className="component-helper layout-filter-pending" role="status">
        {edited && "변경한 조건이 아직 적용되지 않았습니다."}
      </p>
      <DataGrid
        ref={gridRef}
        fillHeight
        className={`layout-project-grid${compact ? " layout-project-grid--compact" : ""}`}
        classNames={{
          toolbar: "layout-project-toolbar",
          tools: "layout-project-tools",
          selection: "layout-project-selection",
          toolbarActions: "layout-project-actions",
          viewport: "layout-project-viewport",
          scroll: "layout-project-scroll",
          table: "layout-project-table",
          row: "layout-project-row",
          footer: "layout-project-footer",
        }}
        label={`${pageInfo[page].title} 목록`}
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        searchable={false}
        showColumnFilterToggle
        filters={columnFilters}
        onFiltersChange={(next) => {
          setColumnFilters(next);
          setSelected([]);
        }}
        scrollResetKey={scrollResetKey}
        pagination={false}
        defaultDensity="compact"
        showColumnVisibility={false}
        selectable
        selectedRowIds={visibleSelected}
        onSelectedRowIdsChange={setSelected}
        toolbarOrder={["selection", "actions"]}
        toolbarActions={
          <>
            {/* Phones only: it keeps the line that the selection actions take over. */}
            {rows.length > 0 && visibleSelected.length === 0 && (
              <p className="layout-selection-hint">
                행을 선택하면 수정하거나 삭제할 수 있습니다.
              </p>
            )}
            <Button variant="soft" onClick={onCreate} disabled={loading}>
              <PlusIcon />새 프로젝트
            </Button>
          </>
        }
        loading={loading}
        selectionActions={
          <>
            <Button
              variant="outline"
              disabled={visibleSelected.length !== 1}
              onClick={() => {
                if (visibleSelected.length === 1) onOpen(visibleSelected[0]);
              }}
            >
              <EditIcon />
              수정
            </Button>
            <Button
              variant="outline"
              color="danger"
              onClick={() => onDelete(visibleSelected)}
            >
              <TrashIcon />
              선택 삭제
            </Button>
          </>
        }
        exportable
        exportFormats={["csv", "xlsx"]}
        exportFileName="workspace-projects.csv"
        emptyMessage={
          filters
            ? filters.keyword ||
              filters.team !== "all" ||
              filters.statuses.length
              ? "검색 조건에 맞는 프로젝트가 없습니다."
              : "등록된 데이터가 없습니다."
            : "검색 버튼을 눌러 프로젝트 목록을 조회하세요."
        }
        footer={({ filteredCount, selectedCount, loading }) => (
          <div className="layout-grid-footer">
            <p className="component-helper">
              {loading
                ? "조회 중…"
                : `${filteredCount}개 항목${
                    selectedCount > 0 ? ` · ${selectedCount}개 선택됨` : ""
                  }`}
            </p>
            <p className="component-helper layout-grid-last-query">
              마지막 조회{" "}
              <time
                dateTime={lastQueriedAt.toISOString()}
                title="한국 표준시 (KST)"
              >
                {projectQueryDateTime.format(lastQueriedAt)}
              </time>
            </p>
          </div>
        )}
      />
    </>
  );
}

export function MasterDetailPage({
  projects,
  members,
  onUpdate,
  onOpen,
}: {
  projects: Project[];
  members: Member[];
  onUpdate: (id: string, patch: Partial<Project>) => void;
  onOpen: (id: string) => void;
}) {
  const [query, setQuery] = React.useState(""),
    [selectedId, setSelectedId] = React.useState(projects[0]?.id ?? "");
  const needle = query.trim().toLocaleLowerCase();
  const visible = React.useMemo(
    () =>
      projects.filter((project) =>
        `${project.name} ${project.id} ${project.team} ${project.owner}`
          .toLocaleLowerCase()
          .includes(needle)
      ),
    [projects, needle]
  );
  const selected =
    visible.find((project) => project.id === selectedId) ?? visible[0];
  React.useEffect(() => {
    const id = selected?.id ?? "";
    if (id !== selectedId) setSelectedId(id);
  }, [selected?.id, selectedId]);
  return (
    <>
      <PageHeader
        className="layout-page-heading"
        title="마스터-디테일"
        description="목록에서 프로젝트를 선택하고 상세 내용을 확인하세요."
        eyebrow="PROJECT MANAGEMENT"
      />
      <div className="layout-master-detail">
        <section className="layout-master-panel" aria-label="프로젝트 목록">
          <div className="layout-master-toolbar">
            <h2>프로젝트 목록</h2>
            <TextField
              label="프로젝트 검색"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              prefix={<SearchIcon />}
              prefixDecorative
              placeholder="프로젝트 검색"
            />
          </div>
          <div
            className="layout-master-list"
            role="group"
            aria-label="프로젝트 목록"
          >
            {visible.length ? (
              visible.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  className="layout-master-item"
                  aria-label={`${project.name} ${project.id}`}
                  aria-pressed={project.id === selected?.id}
                  onClick={() => setSelectedId(project.id)}
                >
                  <span>
                    <strong>{project.name}</strong>
                    <small>
                      {project.id} · {project.team}
                    </small>
                  </span>
                  <Chip className="layout-master-status" color={badgeVariant(project.status)}>
                    {project.status}
                  </Chip>
                </button>
              ))
            ) : (
              <p className="layout-empty" role="status">
                검색 결과가 없습니다.
              </p>
            )}
          </div>
        </section>
        <section
          className="layout-master-detail-panel"
          aria-label="프로젝트 상세"
        >
          {selected ? (
            <div key={selected.id} className="layout-master-content">
              <header className="layout-master-header">
                <div>
                  <span>{selected.id}</span>
                  <h2>{selected.name}</h2>
                </div>
                <Button variant="outline" onClick={() => onOpen(selected.id)}>
                  상세 화면 열기
                  <ArrowRightIcon />
                </Button>
              </header>
              <div className="layout-master-overview">
                <div className="layout-panel-title">
                  <h3>프로젝트 개요</h3>
                  <Chip color={badgeVariant(selected.status)}>
                    {selected.status}
                  </Chip>
                </div>
                <p>{selected.description || "프로젝트 설명이 없습니다."}</p>
                <div className="layout-detail-progress">
                  <div>
                    <span>전체 진행률</span>
                    <strong>{selected.progress}%</strong>
                  </div>
                  <Progress
                    value={selected.progress}
                    max={100}
                    aria-label="프로젝트 전체 진행률"
                  />
                </div>
              </div>
              <div className="layout-master-properties">
                <h3>프로젝트 속성</h3>
                <div className="layout-master-fields">
                  <Select
                    label="프로젝트 상태"
                    value={selected.status}
                    options={statuses}
                    popupStrategy="fixed"
                    onValueChange={(status) =>
                      onUpdate(selected.id, {
                        status,
                        ...(status === "완료" ? { progress: 100 } : {}),
                      })
                    }
                  />
                  <Select
                    label="담당 팀"
                    value={selected.team}
                    options={teams}
                    popupStrategy="fixed"
                    onValueChange={(team) => onUpdate(selected.id, { team })}
                  />
                  <Select
                    label="담당자"
                    value={selected.owner}
                    options={members.map((member) => ({
                      value: member.name,
                      label: member.name,
                    }))}
                    popupStrategy="fixed"
                    onValueChange={(owner) => onUpdate(selected.id, { owner })}
                  />
                  <DatePicker
                    label="목표 마감일"
                    value={selected.due === "미정" ? null : selected.due}
                    onValueChange={(due) =>
                      onUpdate(selected.id, { due: due ?? "미정" })
                    }
                  />
                  <NumberField
                    label="진행률"
                    value={String(selected.progress)}
                    min="0"
                    max="100"
                    step="5"
                    unit="%"
                    required
                    onValueChange={(value) =>
                      onUpdate(selected.id, { progress: Number(value) })
                    }
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="layout-empty">프로젝트를 찾을 수 없습니다.</p>
          )}
        </section>
      </div>
    </>
  );
}

export function HomePage({
  projects,
  members,
  onOpen,
  onPage,
}: {
  projects: Project[];
  members: Member[];
  onOpen: (id: string) => void;
  onPage: (page: WorkspacePage) => void;
}) {
  const reviewing = projects.filter((project) => project.status === "검토 중");
  return (
    <>
      <PageHeader
        className="layout-page-heading"
        title={pageInfo.home.title}
        description="팀의 주요 업무와 최근 활동을 한눈에 확인하세요."
        eyebrow="WORKSPACE OVERVIEW"
        actions={
          <Button variant="outline" onClick={() => onPage("projects")}>
            프로젝트 전체 보기
            <ArrowRightIcon />
          </Button>
        }
      />
      <div className="layout-home-metrics">
        {[
          ["전체 프로젝트", projects.length, "projects"],
          [
            "진행 중",
            projects.filter((project) => project.status === "진행 중").length,
            "active-projects",
          ],
          ["검토 대기", reviewing.length, "reviews"],
          ["팀 멤버", members.length, "members"],
        ].map(([label, value, page]) => (
          <button
            type="button"
            className="layout-panel layout-metric"
            key={label}
            onClick={() => onPage(page as WorkspacePage)}
          >
            <span>{label}</span>
            <strong>{value}</strong>
            <small>
              상세 보기 <ArrowRightIcon />
            </small>
          </button>
        ))}
      </div>
      <div className="layout-home-columns">
        <section className="layout-panel layout-recent">
          <header>
            <div>
              <h2>검토가 필요한 프로젝트</h2>
              <p>작업을 확인하고 다음 단계를 진행해주세요.</p>
            </div>
            <Chip color="warning">{reviewing.length}개</Chip>
          </header>
          {reviewing.length ? (
            reviewing.slice(0, 5).map((project) => (
              <button
                type="button"
                key={project.id}
                onClick={() => onOpen(project.id)}
              >
                <span className="layout-recent-description">
                  <strong>{project.name}</strong>
                  <small>
                    {project.owner} · {project.due}
                  </small>
                </span>
                <Chip color="info">검토 중</Chip>
                <ArrowRightIcon />
              </button>
            ))
          ) : (
            <p className="layout-empty">모든 검토를 마쳤습니다.</p>
          )}
        </section>
        <section className="layout-panel layout-team-card">
          <h2>함께하는 팀</h2>
          <p>각자의 역할로 더 나은 제품을 만듭니다.</p>
          <div>
            {members.slice(0, 5).map((member) => (
              <Avatar
                key={member.id}
                shape="circle"
                color="neutral"
                aria-label={member.name}
              >
                {member.name.slice(0, 1)}
              </Avatar>
            ))}
          </div>
          <Button variant="outline" onClick={() => onPage("members")}>
            멤버 관리
            <ArrowRightIcon />
          </Button>
        </section>
      </div>
      <section className="layout-panel layout-recent">
        <header>
          <div>
            <h2>최근 프로젝트</h2>
            <p>작업 중인 프로젝트를 이어서 확인하세요.</p>
          </div>
        </header>
        {projects.slice(0, 4).map((project) => (
          <button
            type="button"
            key={project.id}
            onClick={() => onOpen(project.id)}
          >
            <span className="layout-recent-icon">
              <FolderIcon />
            </span>
            <span className="layout-recent-description">
              <strong>{project.name}</strong>
              <small>
                {project.team} · {project.owner}
              </small>
            </span>
            <Chip color={badgeVariant(project.status)}>{project.status}</Chip>
            <ArrowRightIcon />
          </button>
        ))}
      </section>
    </>
  );
}

export function ProjectDetailPage({
  project,
  members,
  onUpdate,
  onPage,
}: {
  project: Project;
  members: Member[];
  onUpdate: (id: string, patch: Partial<Project>) => void;
  onPage: (page: WorkspacePage) => void;
}) {
  return (
    <>
      <PageHeader
        className="layout-page-heading"
        title={project.name}
        description={project.id}
        eyebrow="PROJECT DETAIL"
        actions={
          <Button variant="outline" onClick={() => onPage("projects")}>
            <ArrowLeftIcon />
            프로젝트 목록
          </Button>
        }
      />
      <ProjectDetailContent
        project={project}
        members={members}
        onUpdate={onUpdate}
      />
    </>
  );
}

export function ProjectDetailContent({
  project,
  members,
  onUpdate,
}: {
  project: Project;
  members: Member[];
  onUpdate: (id: string, patch: Partial<Project>) => void;
}) {
  return (
    <>
      <div className="layout-detail-columns">
        <section className="layout-panel layout-project-overview">
          <div className="layout-panel-title">
            <h2>프로젝트 개요</h2>
            <Chip color={badgeVariant(project.status)}>{project.status}</Chip>
          </div>
          <p>{project.description || "프로젝트 설명이 없습니다."}</p>
          <div className="layout-detail-progress">
            <div>
              <span>전체 진행률</span>
              <strong>{project.progress}%</strong>
            </div>
            <Progress
              value={project.progress}
              max={100}
              aria-label="프로젝트 전체 진행률"
            />
          </div>
          <div className="layout-detail-note">
            <InfoIcon />
            <p>
              속성을 변경하면 프로젝트 목록과 다른 열린 화면에 함께 반영됩니다.
            </p>
          </div>
          <Button
            disabled={project.status === "완료"}
            onClick={() =>
              onUpdate(project.id, { status: "완료", progress: 100 })
            }
          >
            <CheckIcon />
            {project.status === "완료" ? "완료된 프로젝트" : "완료로 표시"}
          </Button>
        </section>
        <aside
          className="layout-panel layout-project-properties"
          aria-label="프로젝트 속성"
        >
          <h2>프로젝트 속성</h2>
          <Select
            label="프로젝트 상태"
            value={project.status}
            options={statuses}
            popupStrategy="fixed"
            onValueChange={(status) =>
              onUpdate(project.id, {
                status,
                ...(status === "완료" ? { progress: 100 } : {}),
              })
            }
          />
          <Select
            label="담당 팀"
            value={project.team}
            options={teams}
            popupStrategy="fixed"
            onValueChange={(team) => onUpdate(project.id, { team })}
          />
          <Select
            label="담당자"
            value={project.owner}
            options={members.map((member) => ({
              value: member.name,
              label: member.name,
            }))}
            popupStrategy="fixed"
            onValueChange={(owner) => onUpdate(project.id, { owner })}
          />
          <DatePicker
            label="목표 마감일"
            value={project.due === "미정" ? null : project.due}
            onValueChange={(due) =>
              onUpdate(project.id, { due: due ?? "미정" })
            }
          />
          <NumberField
            label="진행률"
            value={String(project.progress)}
            min="0"
            max="100"
            step="5"
            unit="%"
            required
            onValueChange={(value) =>
              onUpdate(project.id, { progress: Number(value) })
            }
          />
        </aside>
      </div>
    </>
  );
}

export function MembersPage({
  members,
  onInvite,
  onRole,
  roleOptions,
}: {
  members: Member[];
  onInvite: () => void;
  onRole: (id: string, roles: string[]) => void;
  roleOptions: readonly SelectOption[];
}) {
  const [query, setQuery] = React.useState(""),
    [team, setTeam] = React.useState("all");
  // Members filter as the fields change, so the applied conditions are the field values.
  const keyword = query.trim();
  const visible = members.filter(
    (member) =>
      `${member.name} ${member.email}`
        .toLocaleLowerCase()
        .includes(keyword.toLocaleLowerCase()) &&
      (team === "all" || member.team === team)
  );
  const memberFilters: FilterBarFilter[] = [
    ...(keyword ? [{ id: "query", label: "검색어", value: keyword }] : []),
    ...(team !== "all" ? [{ id: "team", label: "소속 팀", value: team }] : []),
  ];
  return (
    <>
      <PageHeader
        className="layout-page-heading"
        title="멤버 관리"
        description="함께 일하는 팀원을 찾고 역할을 관리하세요."
        eyebrow="TEAM MEMBERS"
        actions={
          <Button onClick={onInvite} disabled={!roleOptions.length}>
            <PlusIcon />
            멤버 초대
          </Button>
        }
      />
      {!roleOptions.length && (
        <p className="component-helper">
          멤버를 초대하려면 역할을 먼저 추가하세요.
        </p>
      )}
      <FilterBar
        label="멤버 필터 검색"
        className="layout-member-filters"
        classNames={{ fields: "layout-filter-fields" }}
        filters={memberFilters}
        filtersLabel="적용된 조건"
        onFilterRemove={(filter) =>
          filter.id === "query" ? setQuery("") : setTeam("all")
        }
        onFiltersClear={() => {
          setQuery("");
          setTeam("all");
        }}
      >
        <TextField
          label="멤버 검색"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          prefix={<SearchIcon />}
          prefixDecorative
          placeholder="이름 또는 이메일 검색"
        />
        <Select
          label="소속 팀 필터"
          value={team}
          options={[{ value: "all", label: "전체 팀" }, ...teams]}
          onValueChange={setTeam}
        />
      </FilterBar>
      <TableContainer
        label="워크스페이스 멤버 목록"
        className="layout-members-table"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">멤버</TableHeaderCell>
              <TableHeaderCell scope="col">소속 팀</TableHeaderCell>
              <TableHeaderCell scope="col">역할</TableHeaderCell>
              <TableHeaderCell scope="col">상태</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((member) => (
              <TableRow key={member.id}>
                <TableCell>
                  <span className="layout-person">
                    <Avatar shape="circle" color="neutral">
                      {member.name.slice(0, 1)}
                    </Avatar>
                    <span>
                      <strong>{member.name}</strong>
                      <small>{member.email}</small>
                    </span>
                  </span>
                </TableCell>
                <TableCell>{member.team}</TableCell>
                <TableCell>
                  <div className="layout-inline-select">
                    <MultiSelect
                      classNames={{ trigger: "layout-member-role-trigger" }}
                      hideLabel
                      label={`${member.name} 역할`}
                      value={member.roles}
                      options={roleOptions}
                      presentation="inline"
                      popupStrategy="fixed"
                      placeholder="역할 선택"
                      onValueChange={(selected) => onRole(member.id, selected)}
                    />
                  </div>
                </TableCell>
                <TableCell>
                  <Chip color="success">활성</Chip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {!visible.length && (
        <p role="status" className="layout-empty">
          검색 결과가 없습니다.
        </p>
      )}
      <p className="layout-content-caption">
        전체 {members.length}명 중 {visible.length}명을 표시합니다.
      </p>
    </>
  );
}

type SettingsProps = {
  settings: WorkspaceSettings;
  onSave: (patch: Partial<WorkspaceSettings>) => void;
};
type NotificationSettingsProps = {
  settings: WorkspaceSettings;
  onChange: (patch: Partial<WorkspaceSettings>) => void;
};
type SettingsDraft = Partial<
  Pick<WorkspaceSettings, "name" | "description" | "timezone" | "sideMenuStyle">
>;

function WorkspaceSettingsForm({ settings, onSave }: SettingsProps) {
  const [draft, setDraft] = React.useState<SettingsDraft>({}),
    [error, setError] = React.useState(""),
    [saved, setSaved] = React.useState(false);
  const nameInput = React.useRef<HTMLInputElement>(null);
  const name = draft.name ?? settings.name,
    description = draft.description ?? settings.description,
    timezone = draft.timezone ?? settings.timezone,
    sideMenuStyle = draft.sideMenuStyle ?? settings.sideMenuStyle;
  const change = <K extends keyof SettingsDraft>(
    key: K,
    value: WorkspaceSettings[K]
  ) => {
    setDraft((current) => {
      const next = { ...current };
      if (value === settings[key]) delete next[key];
      else next[key] = value;
      return next;
    });
    setSaved(false);
  };
  return (
    <form
      className="layout-panel layout-settings"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) {
          setError("워크스페이스 이름을 입력해주세요.");
          nameInput.current?.focus();
          return;
        }
        onSave({
          ...draft,
          ...(draft.name !== undefined ? { name: name.trim() } : {}),
        });
        setDraft({});
        setSaved(true);
      }}
    >
      <div>
        <h2>기본 정보</h2>
        <p>이 정보는 사이드바와 탑바에 함께 표시됩니다.</p>
      </div>
      <TextField
        ref={nameInput}
        label="워크스페이스 이름"
        value={name}
        onChange={(event) => {
          change("name", event.target.value);
          setError("");
        }}
        required
        error={error || undefined}
      />
      <TextArea
        label="워크스페이스 소개"
        value={description}
        onChange={(event) => change("description", event.target.value)}
        rows={3}
      />
      <Select
        label="시간대"
        value={timezone}
        onValueChange={(value) => change("timezone", value)}
        options={[
          { value: "seoul", label: "서울 (UTC+09:00)" },
          { value: "tokyo", label: "도쿄 (UTC+09:00)" },
          { value: "utc", label: "UTC (UTC+00:00)" },
        ]}
      />
      <Select
        label="사이드 메뉴 스타일"
        value={sideMenuStyle}
        onValueChange={(value) =>
          change("sideMenuStyle", value as WorkspaceSettings["sideMenuStyle"])
        }
        options={[
          { value: "category", label: "카테고리형 (기본)" },
          { value: "tree", label: "트리형" },
        ]}
        helperText="카테고리형은 업무 공간·설비 관리·조직 관리·환경 설정을 제목으로 구분합니다."
      />
      <div className="layout-settings-actions">
        <span role="status">{saved ? "변경사항을 저장했습니다." : ""}</span>
        <Button type="submit">
          <SaveIcon />
          변경사항 저장
        </Button>
      </div>
    </form>
  );
}

function NotificationSettingsContent({
  settings,
  onChange,
}: NotificationSettingsProps) {
  return (
    <section className="layout-panel layout-notification-settings">
      <h2>업무 알림</h2>
      {[
        [
          "projectNotifications",
          "프로젝트 변경 알림",
          "담당 프로젝트의 상태와 일정이 변경되면 알려줍니다.",
        ],
        [
          "mentionNotifications",
          "멘션과 검토 요청",
          "나를 언급하거나 검토를 요청한 소식을 알려줍니다.",
        ],
        [
          "weeklySummary",
          "주간 활동 요약",
          "팀의 프로젝트 진행 현황을 주간 요약으로 받습니다.",
        ],
      ].map(([key, label, description]) => (
        <div key={key}>
          <div>
            <h3>{label}</h3>
            <p>{description}</p>
          </div>
          <Switch
            className="layout-notification-switch"
            label={<span className="sr-only">{label}</span>}
            checked={settings[key as keyof WorkspaceSettings] === true}
            onChange={(event) => onChange({ [key]: event.target.checked })}
          />
        </div>
      ))}
    </section>
  );
}

export function SettingsPage(props: SettingsProps) {
  return (
    <>
      <PageHeader
        className="layout-page-heading"
        title="워크스페이스 설정"
        description="워크스페이스의 기본 정보와 표시 기준을 설정하세요."
        eyebrow="WORKSPACE SETTINGS"
      />
      <WorkspaceSettingsForm {...props} />
    </>
  );
}

export function NotificationSettingsPage(props: NotificationSettingsProps) {
  return (
    <>
      <PageHeader
        className="layout-page-heading"
        title="알림 설정"
        description="필요한 업무 알림을 선택하세요. 변경 즉시 적용됩니다."
        eyebrow="NOTIFICATION PREFERENCES"
      />
      <NotificationSettingsContent {...props} />
    </>
  );
}

export function VerticalSettingsPage({
  settings,
  onSave,
  onChange,
}: SettingsProps & NotificationSettingsProps) {
  return (
    <>
      <PageHeader
        className="layout-page-heading"
        title="버티컬 탭 설정"
        description="워크스페이스의 기본 정보와 알림을 관리하세요."
        eyebrow="WORKSPACE SETTINGS"
      />
      <Tabs
        className="layout-settings-tabs"
        label="워크스페이스 설정 분류"
        orientation="vertical"
        items={[
          {
            value: "general",
            label: "기본 정보",
            content: (
              <WorkspaceSettingsForm settings={settings} onSave={onSave} />
            ),
          },
          {
            value: "notifications",
            label: "알림",
            content: (
              <NotificationSettingsContent
                settings={settings}
                onChange={onChange}
              />
            ),
          },
        ]}
      />
    </>
  );
}

export function NotFoundPage({
  path,
  projectId,
  onPage,
}: {
  path: string;
  projectId?: string;
  onPage: (page: WorkspacePage) => void;
}) {
  const project = !!projectId;
  return (
    <>
      <PageHeader
        className="layout-page-heading"
        eyebrow="NOT FOUND"
        title={
          project ? "프로젝트를 찾을 수 없습니다" : "화면을 찾을 수 없습니다"
        }
        description={
          project
            ? `${projectId} 프로젝트가 삭제되었거나 주소가 잘못되었습니다.`
            : "요청한 주소에 해당하는 화면이 없습니다."
        }
      />
      <section
        className="layout-panel layout-not-found"
        aria-label="찾을 수 없는 주소"
      >
        <p>요청한 주소</p>
        <code>#/{path}</code>
        <ul>
          <li>주소에 오타나 빠진 부분이 없는지 확인해주세요.</li>
          <li>
            {project
              ? "삭제된 프로젝트는 전체 프로젝트 목록에 더 이상 표시되지 않습니다."
              : "메뉴 검색이나 빠른 검색(⌘ K)으로 화면을 찾을 수 있습니다."}
          </li>
        </ul>
        <div className="layout-not-found-actions">
          <Button onClick={() => onPage("projects")}>
            <GridIcon />
            전체 프로젝트
          </Button>
          <Button variant="outline" onClick={() => onPage("home")}>
            <HomeIcon />
            대시보드
          </Button>
        </div>
      </section>
    </>
  );
}
