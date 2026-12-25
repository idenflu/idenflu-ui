import * as React from "react";
import {
  Box,
  Button,
  Caption,
  Chip,
  DataGrid,
  DateRangePicker,
  FilterBar,
  Select,
  TextField,
  type DataGridColumn,
  type DataGridSort,
  type DateRangeValue,
  type FilterBarFilter,
} from "@idenflu/idf-ui-react";
import { RotateIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";
import { sampleProjects, statusColor, type Project } from "../project-data";

type Criteria = { keyword: string; team: string; period: DateRangeValue };
type Outcome = "success" | "slow" | "error" | "empty";
type QueryResult = { rows: Project[]; total: number };
type RequestLog = { id: number; criteria: string; state: "pending" | "applied" | "ignored" | "failed" };

const projectRows = sampleProjects;

const teamOptions = [
  { value: "all", label: "전체 팀" },
  ...["프로덕트 디자인", "플랫폼 개발", "브랜드 디자인"].map((team) => ({ value: team, label: team })),
];
const outcomeOptions = [
  { value: "success", label: "정상" },
  { value: "slow", label: "느린 응답" },
  { value: "error", label: "실패" },
  { value: "empty", label: "등록된 프로젝트 없음" },
];
const requestStateText = {
  pending: "응답 대기",
  applied: "결과에 반영",
  ignored: "늦게 도착해 무시",
  failed: "실패",
};
const defaultCriteria: Criteria = { keyword: "", team: "all", period: [null, null] };

function periodText([start, end]: DateRangeValue) {
  if (start && end) return `${start} ~ ${end}`;
  if (start) return `${start}부터`;
  return end ? `${end}까지` : "";
}

/** Only conditions that narrow the result are summarized. */
function filtersOf({ keyword, team, period }: Criteria): FilterBarFilter[] {
  return [
    { id: "keyword", label: "검색어", value: keyword.trim() },
    { id: "team", label: "담당 팀", value: team === "all" ? "" : team },
    { id: "period", label: "마감일", value: periodText(period) },
  ].filter((filter) => filter.value);
}

function describe(criteria: Criteria) {
  const filters = filtersOf(criteria);
  return filters.length ? filters.map((filter) => `${filter.label} ${filter.value}`).join(" · ") : "전체";
}

const sameCriteria = (a: Criteria, b: Criteria) =>
  a.keyword.trim() === b.keyword.trim() && a.team === b.team &&
  a.period[0] === b.period[0] && a.period[1] === b.period[1];

function without(criteria: Criteria, id: string): Criteria {
  return {
    keyword: id === "keyword" ? defaultCriteria.keyword : criteria.keyword,
    team: id === "team" ? defaultCriteria.team : criteria.team,
    period: id === "period" ? defaultCriteria.period : criteria.period,
  };
}

function searchProjects({ keyword, team, period: [start, end] }: Criteria) {
  const needle = keyword.trim().toLocaleLowerCase();
  return projectRows.filter(
    (project) =>
      (!needle || `${project.name} ${project.id} ${project.owner}`.toLocaleLowerCase().includes(needle)) &&
      (team === "all" || project.team === team) &&
      (!start || project.due >= start) &&
      (!end || project.due <= end)
  );
}

// Example server. Replace it with the API call; the screen only needs rows and the total count.
function fetchProjects(criteria: Criteria, outcome: Outcome) {
  return new Promise<QueryResult>((resolve, reject) => {
    window.setTimeout(() => {
      if (outcome === "error") reject(new Error("일시적인 오류"));
      else if (outcome === "empty") resolve({ rows: [], total: 0 });
      else resolve({ rows: searchProjects(criteria), total: projectRows.length });
    }, outcome === "slow" ? 1500 : 400);
  });
}

// Below this width the name and status share the first screen; other columns are reached by scrolling.
const compactListWidth = 560;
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

/** Status follows the name, so they are compared without scrolling. */
function projectColumns(width: number): DataGridColumn<Project>[] {
  const compact = width > 0 && width < compactListWidth;
  return [
    {
      id: "name", header: "프로젝트", accessor: (row) => row.name,
      ...(compact
        ? { width: Math.max(140, width - compactStatusWidth), minWidth: 140 }
        : { minWidth: 200, flex: 2 }),
      cell: (row) => (
        <Box as="span" display="grid" minWidth={0} style={{ overflowWrap: "anywhere" }}>
          <span style={{ fontWeight: "var(--ids-font-weight-medium)" }}>{row.name}</span>
          <Caption as="small">{row.id}</Caption>
        </Box>
      ),
    },
    {
      id: "status", header: "상태", accessor: (row) => row.status, width: compact ? compactStatusWidth : 110,
      cell: (row) => <Chip color={statusColor(row.status)}>{row.status}</Chip>,
    },
    { id: "team", header: "담당 팀", accessor: (row) => row.team, minWidth: 140, flex: 1 },
    { id: "owner", header: "담당자", accessor: (row) => row.owner, width: 100, sortable: false },
    { id: "due", header: "마감일", accessor: (row) => row.due, width: 120 },
  ];
}

const termStyle: React.CSSProperties = { color: "var(--ids-text-secondary)" };
const detailStyle: React.CSSProperties = { margin: 0, minWidth: 0, overflowWrap: "anywhere" };
const disclosureStyle: React.CSSProperties = {
  width: "fit-content", maxWidth: "100%", paddingBlock: "var(--ids-space-01)", color: "var(--ids-text-secondary)",
  fontSize: "var(--ids-font-size-caption)", lineHeight: "var(--ids-line-height-caption)",
  fontWeight: "var(--ids-font-weight-medium)", cursor: "pointer",
};
// Read by screen readers only. The same words are already on the screen.
const spokenStyle: React.CSSProperties = {
  position: "absolute", width: 1, height: 1, margin: 0, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap",
};

/**
 * Fields share one line with the actions when there is room and wrap otherwise. The basis
 * follows the font size. Below 30rem it exceeds the bar, so every field takes a full line.
 */
const fieldFlex = (grow: number, characters: number) =>
  `${grow} 1 max(var(--ids-font-size-body) * ${characters}, (30rem - 100%) * 999)`;

/** guide is an optional note folded together with the example settings. */
export function ProjectListDemo({ guide }: { guide?: React.ReactNode }) {
  // draft is what the fields show; applied is the condition of the request on screen.
  const [draft, setDraft] = React.useState<Criteria>(defaultCriteria);
  const [applied, setApplied] = React.useState<Criteria>(defaultCriteria);
  // The first screen starts with results sent along with the page, so no request runs on mount.
  const [result, setResult] = React.useState<QueryResult>(() => ({
    rows: searchProjects(defaultCriteria), total: projectRows.length,
  }));
  const [status, setStatus] = React.useState<"loading" | "error" | "success">("success");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(5);
  const [sort, setSort] = React.useState<DataGridSort | null>(null);
  const [outcome, setOutcome] = React.useState<Outcome>("success");
  const [requests, setRequests] = React.useState<RequestLog[]>([]);
  const latest = React.useRef(0);
  const restoreFocus = React.useRef(false);
  const keywordInput = React.useRef<HTMLInputElement>(null);
  const [measureGrid, , scrollWidth] = useScrollWidth(".project-list-scroll");
  const grid = React.useRef<HTMLDivElement | null>(null);
  const gridRef = React.useCallback((node: HTMLDivElement | null) => {
    grid.current = node;
    measureGrid(node);
  }, [measureGrid]);
  const columns = projectColumns(scrollWidth);

  // The retry and reload buttons disappear while loading. Return focus to the list
  // afterwards, unless the user has already moved somewhere else.
  React.useEffect(() => {
    if (status === "loading" || !restoreFocus.current) return;
    restoreFocus.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) grid.current?.focus();
  }, [status]);

  const track = (id: number, state: RequestLog["state"]) =>
    setRequests((list) => list.map((item) => (item.id === id ? { ...item, state } : item)));

  // Every query opens the first page and keeps the sort. Only the latest request may
  // change the screen; a response that arrives after a newer request is ignored.
  const query = (criteria: Criteria) => {
    const id = ++latest.current;
    const next = outcome;
    setOutcome("success");
    setApplied(criteria);
    setPage(1);
    setStatus("loading");
    setRequests((list) => [{ id, criteria: describe(criteria), state: "pending" as const }, ...list].slice(0, 4));
    fetchProjects(criteria, next).then(
      (data) => {
        if (id !== latest.current) return track(id, "ignored");
        setResult(data);
        setStatus("success");
        track(id, "applied");
      },
      () => {
        if (id !== latest.current) return track(id, "ignored");
        setStatus("error");
        track(id, "failed");
      }
    );
  };
  const search = () => query({ ...draft, keyword: draft.keyword.trim() });
  const requery = () => {
    restoreFocus.current = true;
    query(applied);
  };
  const reset = () => {
    setDraft(defaultCriteria);
    query(defaultCriteria);
    keywordInput.current?.focus();
  };
  // Removing a summary chip queries the other applied conditions and clears the same field.
  const removeFilter = (filter: FilterBarFilter) => {
    setDraft((current) => without(current, filter.id));
    query(without(applied, filter.id));
  };

  const edited = !sameCriteria(draft, applied);
  const sortColumn = columns.find((column) => column.id === sort?.columnId);
  // No registered project and no match need different next steps, so they replace the
  // table with their own message and action instead of the generic empty row.
  const empty = status === "success" && !result.rows.length;
  const emptyTitle = result.total === 0 ? "등록된 프로젝트가 없습니다." : "조건에 맞는 프로젝트가 없습니다.";
  const sortText = sort && sortColumn
    ? `${sortColumn.header} ${sort.direction === "asc" ? "오름차순" : "내림차순"}` : "기본 순서";
  // The line beside the list title names the request on screen, never the text being typed.
  // Sort and page describe rows, so they are left out while there are none to describe.
  // The grid title keeps counting the previous rows until new ones arrive, so the line says so.
  const summaryItems = status === "loading" ? ["조회 중", describe(applied), "항목 수는 이전 조회 기준"]
    : status === "error" ? ["조회 실패", describe(applied), "항목 수는 이전 조회 기준"]
    : empty ? [describe(applied)]
    : [describe(applied), sortText, `${page}페이지`];
  const summary = (
    <Box role="group" aria-label="결과 요약" minWidth={0}>
      <Caption style={{ overflowWrap: "anywhere" }}>{summaryItems.join(" · ")}</Caption>
    </Box>
  );

  return (
    <Box display="grid" gridTemplateColumns="minmax(0, 1fr)" gap="var(--ids-space-04)" minWidth={0} color="var(--ids-text)">
      <details>
        <summary style={disclosureStyle}>{guide ? "예제 설명·설정 및 조회 상태" : "예제 설정 및 조회 상태"}</summary>
        <Box display="grid" gap="var(--ids-space-04)" paddingBlock="var(--ids-space-02)">
          {guide && <p style={{ margin: 0, color: "var(--ids-text-secondary)" }}>{guide}</p>}
          <Box display="flex" flexWrap="wrap" alignItems="flex-end" gap="var(--ids-space-03)">
            <Box width="min(100%, 16rem)">
              <Select label="다음 응답" options={outcomeOptions} value={outcome}
                onValueChange={(value) => setOutcome(value as Outcome)} />
            </Box>
            <Caption as="p" style={{ flex: "1 1 14rem" }}>
              선택한 응답은 다음 조회 한 번에만 적용됩니다.
            </Caption>
          </Box>
          <div role="group" aria-label="목록 상태">
            <Box as="dl" display="grid" gridTemplateColumns="max-content minmax(0, 1fr)"
              gap="var(--ids-space-01) var(--ids-space-04)" margin={0}>
              <dt style={termStyle}>입력 중인 조건</dt>
              <dd style={detailStyle}>{describe(draft)}{edited ? " · 아직 적용하지 않음" : ""}</dd>
              <dt style={termStyle}>적용한 조건</dt>
              <dd style={detailStyle}>{describe(applied)}</dd>
              <dt style={termStyle}>정렬</dt>
              <dd style={detailStyle}>{sortText}</dd>
              <dt style={termStyle}>페이지</dt>
              <dd style={detailStyle}>{page}페이지</dd>
            </Box>
          </div>
        </Box>
      </details>

      <div>
        <FilterBar
          label="프로젝트 조회"
          onSubmit={search}
          filters={filtersOf(applied)}
          filtersLabel="적용한 조건"
          onFilterRemove={removeFilter}
          actions={<>
            <Button variant="outline" color="secondary" onClick={reset}><RotateIcon />초기화</Button>
            <Button type="submit"><SearchIcon />조회</Button>
          </>}
        >
          <Box flex={fieldFlex(2, 11)}>
            <TextField ref={keywordInput} label="검색어" type="search" autoComplete="off"
              placeholder="프로젝트명, ID, 담당자" value={draft.keyword}
              onChange={(event) => setDraft({ ...draft, keyword: event.target.value })} />
          </Box>
          <Box flex={fieldFlex(1, 10)}>
            <Select label="담당 팀" options={teamOptions} value={draft.team}
              onValueChange={(team) => setDraft({ ...draft, team })} />
          </Box>
          <Box flex={fieldFlex(2, 20)}>
            <DateRangePicker label="마감일" startLabel="마감일 시작" endLabel="마감일 끝"
              value={draft.period} onValueChange={(period) => setDraft({ ...draft, period })} />
          </Box>
        </FilterBar>
        {/* Always mounted and outside the folded area, so the change is announced and stays visible. */}
        <Caption as="p" role="status" style={{ marginTop: edited ? "var(--ids-space-02)" : 0 }}>
          {edited ? "입력한 조건을 아직 적용하지 않았습니다. 조회를 누르면 결과에 반영합니다." : ""}
        </Caption>
        <p role="status" style={spokenStyle}>{empty ? emptyTitle : ""}</p>
      </div>

      {empty ? (
        <Box ref={grid} tabIndex={-1} role="group" aria-label="프로젝트 목록" minWidth={0}
          border="1px solid var(--ids-border)" borderRadius="var(--ids-control-radius)">
          <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between"
            gap="var(--ids-space-02) var(--ids-space-04)" padding="var(--ids-space-04)">
            <strong style={{ fontWeight: "var(--ids-font-weight-semibold)" }}>프로젝트 목록</strong>
            {summary}
          </Box>
          <Box display="grid" justifyItems="center" gap="var(--ids-space-03)"
            padding="var(--ids-space-06) var(--ids-space-04) var(--ids-space-08)" style={{ textAlign: "center" }}>
            <strong>{emptyTitle}</strong>
            {result.total === 0 ? <>
              <p style={{ margin: 0 }}>프로젝트를 등록하면 이 목록에 표시됩니다.</p>
              <Button variant="outline" onClick={requery}>다시 조회</Button>
            </> : <>
              <p style={{ margin: 0 }}>검색어나 마감일을 바꾸거나 조건을 초기화하세요.</p>
              <Button variant="outline" onClick={reset}>조건 초기화</Button>
            </>}
          </Box>
        </Box>
      ) : <DataGrid
        classNames={{ toolbar: "project-list-toolbar", tools: "project-list-tools", scroll: "project-list-scroll" }}
        ref={gridRef}
        label="프로젝트 목록"
        rows={result.rows}
        columns={columns}
        getRowId={(row) => row.id}
        searchable={false}
        showDensityToggle={false}
        showColumnVisibility={false}
        toolbarActions={summary}
        sort={sort}
        onSortChange={setSort}
        page={page}
        onPageChange={setPage}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[5, 10]}
        loading={status === "loading"}
        error={status === "error" ? "프로젝트를 조회하지 못했습니다. 같은 조건으로 다시 시도하세요." : undefined}
        onRetry={requery}
      />}

      <Box display="grid" gap="var(--ids-space-02)">
        <Caption as="p">요청 기록 (최근 4건)</Caption>
        <Box as="ul" aria-label="요청 기록" display="grid" gap="var(--ids-space-01)" margin={0} padding={0}
          style={{ listStyle: "none" }}>
          {requests.length ? requests.map((request) => (
            <li key={request.id} style={{ overflowWrap: "anywhere" }}>
              요청 {request.id} · {request.criteria} — {requestStateText[request.state]}
            </li>
          )) : <li>아직 보낸 요청이 없습니다.</li>}
        </Box>
      </Box>
    </Box>
  );
}
