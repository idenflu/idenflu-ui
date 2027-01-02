import * as React from "react";
import {
  Alert,
  Box,
  Button,
  Caption,
  Chip,
  DataGrid,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FilterBar,
  Heading,
  Radio,
  RadioGroup,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TextArea,
  TextField,
  type DataGridColumn,
  type DataGridSort,
  type FilterBarFilter,
} from "@idenflu/idf-ui-react";
import { ArrowLeftIcon, FilterClearIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";

/* 1. 데이터와 API — createMockServer를 실제 API 호출로 바꾸세요. 화면은 ProjectApi만 사용합니다. */

type Project = {
  id: string; name: string; team: string; status: string; owner: string; due: string; budget: number; note: string;
  /** 서버가 현재 사용자의 권한으로 정합니다. */
  canEdit: boolean;
  /** 저장할 때마다 서버가 바꿉니다. 화면은 값을 해석하지 않고 저장할 때 그대로 돌려보냅니다. */
  version: number;
};
type ProjectEdit = Pick<Project, "owner" | "status" | "note">;
type Criteria = { keyword: string; team: string; status: string };
/** latest는 다른 사용자가 먼저 저장한 현재 자료입니다. */
type SaveResult = { ok: true; project: Project } | { ok: false; latest: Project };
type ListQuery = Criteria & { sort: DataGridSort[]; page: number; size: number };
type ProjectApi = {
  list: (query: ListQuery) => Promise<{ rows: Project[]; total: number }>;
  /** 없는 ID이면 null을 반환합니다. */
  get: (id: string) => Promise<Project | null>;
  /**
   * version은 입력의 바탕이 된 자료의 버전입니다. 서버는 현재 버전과 같을 때만 저장합니다. 다르면
   * 아무것도 바꾸지 않고 최신 자료를 돌려줍니다(HTTP 409나 412). 통신 실패는 오류로 던집니다.
   */
  save: (id: string, edit: ProjectEdit, version: number) => Promise<SaveResult>;
};

// 주소에는 표시 이름이 아니라 바뀌지 않는 코드를 적습니다.
const teams: Record<string, string> = { design: "프로덕트 디자인", platform: "플랫폼 개발", brand: "브랜드 디자인" };
const statuses: Record<string, string> = { ready: "준비 중", active: "진행 중", review: "검토 중", done: "완료" };
const statusColors = { ready: "neutral", active: "info", review: "warning", done: "success" } as const;
const toOptions = (names: Record<string, string>) => Object.entries(names).map(([value, label]) => ({ value, label }));

type Outcome = "normal" | "slowList" | "listError" | "saveError" | "conflict" | "conflictTwice";
const outcomesOf: Record<"list" | "save" | "get", Outcome[]> = {
  list: ["slowList", "listError"], save: ["saveError", "conflict", "conflictTwice"], get: [],
};
const users: Record<string, { name: string; team: string }> = {
  kim: { name: "김민수", team: "design" },
  park: { name: "박지훈", team: "platform" },
};

function createMockServer(onRequest: (text: string) => void) {
  const subjects = ["디자인 시스템", "모바일 온보딩", "파트너 포털", "브랜드 가이드", "피드백 분석", "파일 공유", "접근성 점검", "결제 흐름"];
  const teamIds = Object.keys(teams), statusIds = Object.keys(statuses), owners = ["김민수", "박지훈", "정수빈", "이서연"];
  let projects: Omit<Project, "canEdit">[] = Array.from({ length: 47 }, (_, index) => ({
    id: `PRJ-${String(index + 1).padStart(3, "0")}`,
    name: `${subjects[index % subjects.length]} ${Math.floor(index / subjects.length) + 1}차`,
    team: teamIds[index % 3], status: statusIds[index % 4], owner: owners[index % 4],
    due: new Date(Date.UTC(2027, 0, 4 + index * 3)).toISOString().slice(0, 10),
    budget: ((index * 7) % 23 + 2) * 1000000, note: "", version: 1,
  }));
  const update = (id: string, edit: Partial<ProjectEdit>) => {
    projects = projects.map((project) => (project.id === id ? { ...project, ...edit, version: project.version + 1 } : project));
  };
  /** 요청이 오는 사이 다른 사용자가 저장한 상황을 만듭니다. 처음에는 상태를, 그다음에는 메모를 함께 바꿉니다. */
  let rivalSaves = 0;
  const saveAsRival = (id: string) => {
    const project = projects.find((item) => item.id === id)!;
    const others = owners.filter((owner) => owner !== project.owner);
    const owner = others[rivalSaves % others.length];
    update(id, rivalSaves % 2 ? { owner, note: "일정을 확인한 뒤 다시 안내합니다." }
      : { owner, status: statusIds[(statusIds.indexOf(project.status) + 1) % statusIds.length] });
    rivalSaves += 1;
  };
  const server = {
    /** 다음에 해당하는 요청 한 번에만 적용합니다. */
    next: "normal" as Outcome,
    as(userId: string): ProjectApi {
      const visible = (project: Omit<Project, "canEdit">): Project => ({ ...project, canEdit: project.team === users[userId]?.team });
      const answer = async <T,>(kind: "list" | "save" | "get", work: (outcome: Outcome) => T): Promise<T> => {
        const outcome = outcomesOf[kind].includes(server.next) ? server.next : "normal";
        if (outcome !== "normal") server.next = outcome === "conflictTwice" ? "conflict" : "normal";
        await new Promise((resolve) => setTimeout(resolve, outcome === "slowList" ? 1500 : 250));
        if (outcome === "listError" || outcome === "saveError") throw new Error("일시적인 오류");
        return work(outcome);
      };
      return {
        list(query) {
          onRequest(`목록 ${query.page}페이지${query.keyword ? ` · ${query.keyword}` : ""}`);
          return answer("list", () => {
            const found = projects.filter((project) =>
              `${project.id} ${project.name} ${project.owner}`.includes(query.keyword) &&
              (query.team === "all" || project.team === query.team) && (query.status === "all" || project.status === query.status));
            found.sort((a, b) => {
              for (const { columnId, direction } of query.sort) {
                const key = columnId as "name";
                const order = a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0;
                if (order) return direction === "asc" ? order : -order;
              }
              return 0;
            });
            return { rows: found.slice((query.page - 1) * query.size, query.page * query.size).map(visible), total: found.length };
          });
        },
        get(id) {
          onRequest(`상세 ${id}`);
          return answer("get", () => {
            const project = projects.find((item) => item.id === id);
            return project ? visible(project) : null;
          });
        },
        save(id, edit, version) {
          onRequest(`저장 ${id}`);
          return answer("save", (outcome): SaveResult => {
            if (outcome !== "normal") saveAsRival(id);
            const find = () => visible(projects.find((project) => project.id === id)!);
            // 실제 서버에서는 버전 비교와 저장을 한 번의 갱신으로 처리해야 그 사이의 저장도 놓치지 않습니다.
            if (find().version !== version) return { ok: false, latest: find() };
            update(id, edit);
            return { ok: true, project: find() };
          });
        },
      };
    },
  };
  return server;
}

/* 2. 주소와 방문 기록 — 라우터를 쓰는 앱은 readAddress와 writeEntry만 라우터의 함수로 바꾸세요. */

/** 주소로 공유하는 목록 상태입니다. keyword는 예외로 주소에 적지 않습니다. */
type Address = ListQuery & { id: string | null };
type Position = { id: string; top: number; left: number; windowTop: number };
/** 이 탭의 방문 기록에만 남깁니다. 새로고침과 뒤로 가기에는 남고 주소를 복사해도 전달되지 않습니다. */
type Entry = { user: string; keyword: string; fromList?: boolean; position?: Position };

const prefix = "projects."; // 같은 화면의 다른 URL 파라미터와 구분합니다.
const entryKey = "projectWorkflow";
const pageSizes = [10, 20];
const sortableColumns = ["name", "status", "team", "owner", "due", "budget"];
const defaultCriteria: Criteria = { keyword: "", team: "all", status: "all" };
const defaultAddress: Address = { ...defaultCriteria, sort: [], page: 1, size: 10, id: null };

function readEntry(userId: string): Entry | undefined {
  const entry = typeof window === "undefined" ? undefined : window.history.state?.[entryKey];
  // 같은 탭에서 다른 사용자로 로그인하면 이전 사용자의 검색어와 위치를 쓰지 않습니다.
  return entry?.user === userId ? entry : undefined;
}

/** 모르는 열과 값, 잘못된 숫자는 기본값으로 바꿉니다. 범위를 넘은 페이지는 전체 건수를 받은 DataGrid가 고칩니다. */
function readAddress(userId: string): Address {
  if (typeof window === "undefined") return defaultAddress;
  const params = new URLSearchParams(window.location.search);
  const read = (name: string) => params.get(prefix + name) ?? "";
  const page = Number(read("page")), size = Number(read("size"));
  return {
    keyword: readEntry(userId)?.keyword ?? "",
    team: read("team") in teams ? read("team") : "all",
    status: read("status") in statuses ? read("status") : "all",
    sort: read("sort").split(",").flatMap((item): DataGridSort[] => {
      const [columnId, direction] = item.split(".");
      return sortableColumns.includes(columnId) && (direction === "asc" || direction === "desc") ? [{ columnId, direction }] : [];
    }),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    size: pageSizes.includes(size) ? size : defaultAddress.size,
    id: read("id") || null,
  };
}

/** 기본값과 다른 값만 적습니다. */
const toParams = ({ team, status, sort, page, size, id }: Address): [string, string][] => ([
  ["team", team === "all" ? "" : team],
  ["status", status === "all" ? "" : status],
  ["sort", sort.map((item) => `${item.columnId}.${item.direction}`).join(",")],
  ["page", page === 1 ? "" : String(page)],
  ["size", size === defaultAddress.size ? "" : String(size)],
  ["id", id ?? ""],
] as [string, string][]).filter(([, value]) => value);

function urlWith(params: [string, string][]) {
  const url = new URL(window.location.href);
  Array.from(url.searchParams.keys()).filter((name) => name.startsWith(prefix)).forEach((name) => url.searchParams.delete(name));
  params.forEach(([name, value]) => url.searchParams.set(prefix + name, value));
  return url;
}

function writeEntry(address: Address, userId: string, mode: "push" | "replace", extra: Partial<Entry> = {}) {
  const kept = mode === "replace" ? readEntry(userId) : undefined;
  const state = { ...window.history.state, [entryKey]: { ...kept, ...extra, user: userId, keyword: address.keyword } };
  if (mode === "push") window.history.pushState(state, "", urlWith(toParams(address)));
  else window.history.replaceState(state, "", urlWith(toParams(address)));
}

/** blocks가 true를 반환하면 뒤로 가기를 되돌려 상세에 머뭅니다. */
function useAddress(userId: string, blocks: (next: Address) => boolean) {
  const [address, setAddress] = React.useState(() => readAddress(userId));
  const latest = React.useRef(address);
  const guard = React.useRef(blocks);
  const [opened] = React.useState(() => readEntry(userId));
  React.useEffect(() => { guard.current = blocks; });
  React.useEffect(() => {
    writeEntry(latest.current, userId, "replace", opened);
    const onPop = () => {
      const current = latest.current;
      let next = readAddress(userId);
      if (!window.history.state?.[entryKey]) {
        // 이 화면이 만들지 않은 방문 기록입니다. 화면 안의 #링크로 옮긴 때에만 현재 상태를 적습니다.
        if (String(toParams(next)) === String(toParams(current))) writeEntry(current, userId, "replace");
        return;
      }
      if (guard.current(next)) {
        writeEntry(current, userId, "push", { fromList: true });
        return;
      }
      if (current.id && !next.id) {
        // 상세를 연 채 바꾼 정렬과 페이지를 목록에서도 유지합니다.
        next = { ...current, id: null };
        writeEntry(next, userId, "replace");
      }
      latest.current = next;
      setAddress(next);
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // 다른 화면으로 옮기면 그 화면의 주소에 목록 상태를 남기지 않습니다.
      if (!window.history.state?.[entryKey]) return;
      const { [entryKey]: _, ...others } = window.history.state;
      window.history.replaceState(others, "", urlWith([]));
    };
  }, [userId, opened]);
  const navigate = (change: Partial<Address>, mode: "push" | "replace" = "replace", extra?: Partial<Entry>) => {
    latest.current = { ...latest.current, ...change };
    setAddress(latest.current);
    writeEntry(latest.current, userId, mode, extra);
  };
  return [address, navigate] as const;
}

/* 3. 사용자별 보기 설정 — 여러 기기에서 같은 설정을 쓰려면 localStorage 대신 서버에 저장하세요. */

type ColumnSettings = { hidden: string[]; widths: Record<string, number> };
const defaultColumns: ColumnSettings = { hidden: ["budget"], widths: {} };
const settingsKey = (userId: string) => `project-workflow:columns:v1:${encodeURIComponent(userId)}`;

function readColumns(userId: string): ColumnSettings {
  try {
    const { hidden, widths } = JSON.parse(window.localStorage.getItem(settingsKey(userId)) ?? "null") ?? defaultColumns;
    // 저장한 뒤 없어진 열과 깨진 값은 버립니다.
    return {
      hidden: Array.isArray(hidden) ? hidden.filter((id) => sortableColumns.includes(id)) : defaultColumns.hidden,
      widths: Object.fromEntries(Object.entries(widths ?? {}).filter((item): item is [string, number] =>
        sortableColumns.includes(item[0]) && Number.isFinite(item[1]))),
    };
  } catch {
    return defaultColumns;
  }
}

/** 저장하지 못해도 이 화면에는 적용하고 stored를 false로 알립니다. */
function useColumns(userId: string) {
  const [columns, setColumns] = React.useState(() => readColumns(userId));
  const [stored, setStored] = React.useState(true);
  const save = (next: ColumnSettings) => {
    setColumns(next);
    try {
      window.localStorage.setItem(settingsKey(userId), JSON.stringify(next));
      setStored(true);
    } catch {
      setStored(false);
    }
  };
  return [columns, save, stored] as const;
}

/* 4. 충돌 비교 — 편집을 시작한 값, 내 입력과 서버의 최신 값을 항목별로 비교합니다. */

const editFields = ["owner", "status", "note"] as const;
type EditField = (typeof editFields)[number];
type Choice = "mine" | "latest";
type Conflict = {
  latest: Project;
  /** 두 사람이 서로 다른 값으로 바꾼 항목에서 사용자가 고른 값입니다. */
  choices: Partial<Record<EditField, Choice>>;
  /** 비교하고 저장하는 사이 다른 사용자가 또 저장했습니다. */
  again: boolean;
};
const fieldLabels: Record<EditField, string> = { owner: "담당자", status: "진행 상태", note: "메모" };
const display = (name: EditField, value: string) => (name === "status" ? statuses[value] : value) || "비어 있음";

/** 바뀐 항목만 비교합니다. 한쪽만 바꾼 항목은 그 값을 쓰고, 양쪽이 다르게 바꾼 항목은 고르게 합니다. */
const compare = (base: ProjectEdit, mine: ProjectEdit, latest: ProjectEdit) =>
  editFields.filter((name) => mine[name] !== base[name] || latest[name] !== base[name]).map((name) => ({
    name,
    changedBy: mine[name] === latest[name] ? "same" as const : mine[name] === base[name] ? "latest" as const
      : latest[name] === base[name] ? "mine" as const : "both" as const,
  }));
const keptReasons = { same: "두 사람이 같은 값으로 변경", latest: "다른 사용자가 변경", mine: "내가 변경" };
const valueStyle: React.CSSProperties = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" };
/** 저장 결과가 창의 스크롤 밖에 나타나면 보이는 곳으로 옮깁니다. */
const reveal = (node: HTMLElement | null) => node?.scrollIntoView({ block: "nearest" });

type ConflictDialogProps = {
  open: boolean; base: Project; mine: ProjectEdit; conflict: Conflict; saving: boolean; failed: boolean;
  onChoose: (name: EditField, choice: Choice) => void;
  onEdit: () => void;
  onUseLatest: () => void;
  onSave: (edit: ProjectEdit) => void;
};

function ConflictDialog({ open, base, mine, conflict, saving, failed, onChoose, onEdit, onUseLatest, onSave }: ConflictDialogProps) {
  const { latest, choices, again } = conflict;
  const [checked, setChecked] = React.useState(false);
  const choiceArea = React.useRef<HTMLDivElement>(null);
  const descriptionId = React.useId();
  const changes = compare(base, mine, latest);
  const undecided = changes.filter(({ name, changedBy }) => changedBy === "both" && !choices[name]);
  const source = ({ name, changedBy }: (typeof changes)[number]) =>
    (changedBy === "both" ? choices[name] : changedBy) === "mine" ? mine : latest;
  const save = () => {
    setChecked(true);
    if (undecided.length) {
      choiceArea.current?.querySelector<HTMLElement>(`[data-choice="${undecided[0].name}"] input`)?.focus();
      return;
    }
    // 비교한 항목만 고른 값으로 바꾸고 나머지는 서버의 최신 값을 그대로 둡니다.
    const edit: ProjectEdit = { owner: latest.owner, status: latest.status, note: latest.note };
    for (const change of changes) edit[change.name] = source(change)[change.name];
    setChecked(false);
    onSave(edit);
  };
  const returnToEdit = () => {
    setChecked(false);
    onEdit();
  };
  return (
    <Dialog open={open} size="lg" aria-describedby={descriptionId} onOpenChange={(next) => { if (!next && !saving) returnToEdit(); }}>
      <DialogTitle>다른 사용자가 먼저 저장했습니다</DialogTitle>
      <DialogContent>
        <Box display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
          <p id={descriptionId} style={{ margin: 0 }}>
            내 입력은 저장하지 않았습니다. 바뀐 항목을 비교하고 저장할 값을 정하세요.
          </p>
          <TableContainer label="변경 내용 비교">
            <Table size="sm">
              <TableHeader><TableRow>
                {["항목", "편집 시작 값", "내 입력", "서버 최신 값"].map((name) => <TableHeaderCell key={name} scope="col">{name}</TableHeaderCell>)}
              </TableRow></TableHeader>
              <TableBody>{changes.map(({ name }) => (
                <TableRow key={name}>
                  <TableHeaderCell scope="row">{fieldLabels[name]}</TableHeaderCell>
                  {[base, mine, latest].map((values, index) => <TableCell key={index} style={valueStyle}>{display(name, values[name])}</TableCell>)}
                </TableRow>
              ))}</TableBody>
            </Table>
          </TableContainer>
          <Box ref={choiceArea} display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
            <Heading as="h3" size="sm">저장할 값</Heading>
            {changes.map((change) => {
              const { name, changedBy } = change;
              if (changedBy !== "both") return (
                <p key={name} style={{ margin: 0, ...valueStyle }}>
                  {fieldLabels[name]}: {display(name, source(change)[name])} <Caption>({keptReasons[changedBy]})</Caption>
                </p>
              );
              return (
                <div key={name} data-choice={name}>
                  <RadioGroup label={fieldLabels[name]} required value={choices[name] ?? null}
                    error={checked && !choices[name] ? "저장할 값을 고르세요." : undefined}
                    onValueChange={(choice) => onChoose(name, choice as Choice)}>
                    <Radio value="mine" disabled={saving} label={<span style={valueStyle}>내 입력: {display(name, mine[name])}</span>} />
                    <Radio value="latest" disabled={saving} label={<span style={valueStyle}>최신 값: {display(name, latest[name])}</span>} />
                  </RadioGroup>
                </div>
              );
            })}
          </Box>
          {failed ? (
            <Alert ref={reveal} severity="danger" role="alert">서버와 통신하지 못해 저장하지 않았습니다. 고른 값은 그대로 있으니 다시 저장하세요.</Alert>
          ) : again && !saving && (
            <Alert ref={reveal} severity="warning" role="alert">비교하는 동안 다른 사용자가 또 저장했습니다. 바뀐 최신 값을 다시 확인하세요.</Alert>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Caption role="status" style={{ marginInlineEnd: "auto" }}>{saving ? "저장하는 중입니다." : ""}</Caption>
        <Button variant="ghost" color="secondary" disabled={saving} onClick={returnToEdit}>편집으로 돌아가기</Button>
        <Button variant="outline" color="secondary" disabled={saving} onClick={onUseLatest}>최신 값 사용</Button>
        <Button loading={saving} onClick={save}>검토한 내용 저장</Button>
      </DialogActions>
    </Dialog>
  );
}

/* 5. 화면 */

const linkStyle: React.CSSProperties = {
  padding: 0, border: 0, background: "transparent", color: "var(--ids-text-accent)", font: "inherit",
  textAlign: "start", textDecoration: "underline", textUnderlineOffset: 2, cursor: "pointer",
};
const fieldFlex = (grow: number) => `${grow} 1 max(11rem, (30rem - 100%) * 999)`;
const splitWidth = 720;

function useWidth() {
  const [element, setElement] = React.useState<HTMLDivElement | null>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    if (!element || typeof ResizeObserver === "undefined") return;
    const update = () => setWidth(element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, element, width] as const;
}

const filtersOf = ({ keyword, team, status }: Criteria): FilterBarFilter[] => [
  { id: "keyword", label: "검색어", value: keyword },
  { id: "team", label: "담당 팀", value: teams[team] ?? "" },
  { id: "status", label: "상태", value: statuses[status] ?? "" },
].filter((filter) => filter.value);

const matches = (project: Project, { team, status }: Criteria) =>
  (team === "all" || project.team === team) && (status === "all" || project.status === status);

/** 목록에서 상세를 고치고 보던 자리로 돌아옵니다. 사용자가 바뀌면 key={userId}로 새로 시작하세요. */
export function ProjectWorkflow({ api, userId }: { api: ProjectApi; userId: string }) {
  const [setRoot, root, width] = useWidth();
  const split = width >= splitWidth;
  const [draft, setDraft] = React.useState<ProjectEdit | null>(null);
  const [detail, setDetail] = React.useState<{ key: string; project: Project | null; failed: boolean }>({ key: "", project: null, failed: false });
  const [saving, setSaving] = React.useState(false);
  const [saveFailed, setSaveFailed] = React.useState(false);
  // 비교 창을 닫고 편집으로 돌아가도 충돌은 남아 있습니다. 저장하거나 최신 값을 쓰면 사라집니다.
  const [conflict, setConflict] = React.useState<Conflict | null>(null);
  const [comparing, setComparing] = React.useState(false);
  const [ownerError, setOwnerError] = React.useState("");
  const [leaving, setLeaving] = React.useState<{ id: string | null } | null>(null);
  const [message, setMessage] = React.useState("");
  const leaveAllowed = React.useRef(false);

  const project = detail.project;
  const values: ProjectEdit = draft ?? { owner: project?.owner ?? "", status: project?.status ?? "", note: project?.note ?? "" };
  const dirty = !!draft && !!project && editFields.some((name) => draft[name] !== project[name]);

  const [address, navigate] = useAddress(userId, (next) => {
    const allowed = leaveAllowed.current;
    leaveAllowed.current = false;
    if (allowed || next.id === address.id) return false;
    if (dirty && !saving) setLeaving({ id: next.id });
    return dirty || saving;
  });
  const [columnSettings, saveColumns, stored] = useColumns(userId);
  const { id: openId, sort, page, size } = address;
  const criteria: Criteria = { keyword: address.keyword, team: address.team, status: address.status };

  // 입력 중인 조건입니다. 조회하거나 방문 기록이 바뀔 때만 적용한 조건과 맞춥니다.
  const criteriaKey = JSON.stringify(criteria);
  const [fields, setFields] = React.useState(criteria);
  const keywordInput = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => setFields(JSON.parse(criteriaKey)), [criteriaKey]);
  const edited = JSON.stringify({ ...fields, keyword: fields.keyword.trim() }) !== criteriaKey;

  // 목록 요청은 조건, 정렬, 페이지가 실제로 바뀔 때만 보냅니다. 상세를 열고 닫아도 다시 보내지 않습니다.
  const [reload, setReload] = React.useState(0);
  const query = JSON.stringify({ ...criteria, sort, page, size });
  const listKey = `${reload}:${query}`;
  const [list, setList] = React.useState({ key: "", rows: [] as Project[], total: 0, failed: false });
  const loading = list.key !== listKey;
  React.useEffect(() => {
    let current = true;
    api.list(JSON.parse(query)).then(
      (result) => { if (current) setList({ ...result, key: listKey, failed: false }); },
      () => { if (current) setList((previous) => ({ ...previous, key: listKey, failed: true })); },
    );
    // 조건이 바뀐 뒤 도착한 이전 응답은 버립니다.
    return () => { current = false; };
  }, [api, query, listKey]);

  const [detailReload, setDetailReload] = React.useState(0);
  const detailKey = `${detailReload}:${openId ?? ""}`;
  React.useEffect(() => {
    if (!openId) return;
    let current = true;
    // 다시 열면 이전에 받은 자료로 편집을 시작하지 않게 새 응답을 기다립니다.
    setDetail((previous) => ({ ...previous, key: "" }));
    setDraft(null);
    setSaveFailed(false);
    setConflict(null);
    setComparing(false);
    setOwnerError("");
    api.get(openId).then(
      (result) => { if (current) setDetail({ key: detailKey, project: result, failed: false }); },
      () => { if (current) setDetail({ key: detailKey, project: null, failed: true }); },
    );
    return () => { current = false; };
  }, [api, openId, detailKey]);

  // 상세를 열면 상세 제목으로, 닫으면 열었던 행으로 포커스를 옮깁니다. 처음 열 때는 옮기지 않습니다.
  const heading = React.useRef<HTMLHeadingElement>(null);
  const listHeading = React.useRef<HTMLHeadingElement>(null);
  const ownerInput = React.useRef<HTMLInputElement>(null);
  const statusSelect = React.useRef<HTMLButtonElement>(null);
  const noteInput = React.useRef<HTMLTextAreaElement>(null);
  const previousId = React.useRef(openId);
  const returning = React.useRef<{ id: string; position?: Position } | null>(null);
  const scroller = () => root?.querySelector<HTMLElement>(".project-workflow-scroll");
  React.useEffect(() => {
    const closed = previousId.current;
    previousId.current = openId;
    if (openId) {
      returning.current = null;
      if (closed !== openId) heading.current?.focus();
      return;
    }
    const position = readEntry(userId)?.position;
    // 나란히 볼 때는 목록이 남아 있으므로 스크롤 위치를 되돌리지 않습니다.
    if (closed) returning.current = { id: closed, position: split ? undefined : position };
    else if (position && !returning.current) returning.current = { id: position.id, position };
    if (!returning.current || loading) return;
    const target = returning.current;
    returning.current = null;
    writeEntry(address, userId, "replace", { position: undefined });
    requestAnimationFrame(() => {
      if (target.position) {
        scroller()?.scrollTo(target.position.left, target.position.top);
        window.scrollTo(window.scrollX, target.position.windowTop);
      }
      const row = Array.from(root?.querySelectorAll<HTMLElement>("[data-project-id]") ?? [])
        .find((element) => element.dataset.projectId === target.id);
      (row ?? listHeading.current)?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  });

  React.useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const go = (id: string | null) => {
    if (id) navigate({ id });
    else if (readEntry(userId)?.fromList) {
      // 목록에서 열었으면 뒤로 가기와 같은 방문 기록으로 돌아갑니다.
      leaveAllowed.current = true;
      window.history.back();
    } else navigate({ id: null }); // 공유한 주소로 바로 열었습니다.
  };
  const leave = (id: string | null) => {
    if (saving || id === openId) return;
    if (dirty) setLeaving({ id });
    else go(id);
  };
  const open = (id: string) => {
    setMessage("");
    if (openId) return leave(id);
    const area = scroller();
    navigate({}, "replace", { position: { id, top: area?.scrollTop ?? 0, left: area?.scrollLeft ?? 0, windowTop: window.scrollY } });
    navigate({ id }, "push", { fromList: true });
  };

  const search = (next: Criteria) => {
    setMessage("");
    const applied = { ...next, keyword: next.keyword.trim() };
    if (JSON.stringify(applied) === criteriaKey && page === 1) setReload((value) => value + 1);
    // 조회할 때마다 방문 기록을 남겨 뒤로 가기로 이전 조건을 다시 봅니다. 정렬과 페이지는 남기지 않습니다.
    else navigate({ ...applied, page: 1 }, openId ? "replace" : "push");
  };
  const resetCriteria = () => {
    setFields(defaultCriteria);
    search(defaultCriteria);
    keywordInput.current?.focus();
  };
  const resetView = () => {
    setFields(defaultCriteria);
    navigate({ ...defaultAddress, id: openId });
    saveColumns(defaultColumns);
  };

  // 비교 창이 닫히면 열었던 버튼이 없거나 비활성일 수 있어, 이어서 볼 곳으로 포커스를 옮깁니다.
  const afterComparing = React.useRef<EditField | "heading" | null>(null);
  React.useEffect(() => {
    if (comparing || !afterComparing.current) return;
    const target = afterComparing.current;
    afterComparing.current = null;
    ({ owner: ownerInput, status: statusSelect, note: noteInput, heading }[target]).current?.focus();
  }, [comparing]);

  const showProject = (next: Project) => {
    setDetail((previous) => ({ ...previous, project: next }));
    // 저장한 행만 바꿔 보던 순서와 페이지를 유지합니다.
    setList((previous) => ({ ...previous, rows: previous.rows.map((row) => (row.id === next.id ? next : row)) }));
    setDraft(null);
    setConflict(null);
    setComparing(false);
    setSaveFailed(false);
  };
  const edit: ProjectEdit = { ...values, owner: values.owner.trim() };

  // 버튼이 로딩으로 바뀌기 전에 다시 눌러도 요청은 한 번만 보냅니다.
  const submitting = React.useRef(false);
  const mounted = React.useRef(false);
  React.useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const send = async (next: ProjectEdit, version: number) => {
    if (!project || submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setSaveFailed(false);
    const result = await api.save(project.id, next, version).catch(() => null);
    submitting.current = false;
    // 저장하는 사이 화면을 떠났으면 방문 기록과 포커스를 옮기지 않습니다.
    if (!mounted.current) return;
    setSaving(false);
    // 통신에 실패했습니다. 입력은 draft에, 비교 창에서 고른 값은 conflict에 그대로 있습니다.
    if (!result) return setSaveFailed(true);
    if (!result.ok) {
      const { latest } = result;
      // 최신 값이 그대로인 항목의 선택만 남깁니다. 다시 바뀐 항목은 새 값을 보고 고르게 합니다.
      setConflict((previous) => ({
        latest, again: comparing,
        choices: Object.fromEntries(Object.entries(previous?.choices ?? {})
          .filter(([name]) => previous?.latest[name as EditField] === latest[name as EditField])),
      }));
      setComparing(true);
      return;
    }
    const saved = result.project;
    showProject(saved);
    setMessage(`${saved.name}의 변경 내용을 저장했습니다.${matches(saved, criteria) ? "" : " 현재 조건에 맞지 않아 다음 조회부터 목록에서 빠집니다."}`);
    go(null);
  };
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!project) return;
    if (!edit.owner) {
      setOwnerError("담당자를 입력하세요.");
      ownerInput.current?.focus();
      return;
    }
    // 편집을 시작한 버전을 보냅니다. 비교하지 않고 다시 저장하면 최신 버전과 달라 또 충돌로 돌아옵니다.
    void send(edit, project.version);
  };
  const showLatest = (text: string) => {
    if (!conflict) return;
    afterComparing.current = "heading";
    showProject(conflict.latest);
    setMessage(text);
  };
  const saveReviewed = (reviewed: ProjectEdit) => {
    if (!conflict) return;
    const { latest } = conflict;
    if (editFields.every((name) => reviewed[name] === latest[name])) showLatest("최신 값과 같아 저장하지 않고 상세에 표시합니다.");
    // 방금 비교한 버전을 보내므로 그사이 다른 사용자가 저장하면 덮어쓰지 않고 다시 비교합니다.
    else void send(reviewed, latest.version);
  };
  const backToEdit = () => {
    if (!project) return;
    afterComparing.current = editFields.find((name) => edit[name] !== project[name]) ?? "heading";
    setConflict((previous) => previous && { ...previous, choices: {} });
    setSaveFailed(false);
    setComparing(false);
  };
  const change = (part: Partial<ProjectEdit>) => { setDraft({ ...values, ...part }); setOwnerError(""); };

  const columns = React.useMemo<DataGridColumn<Project>[]>(() => [
    {
      id: "name", header: "프로젝트", accessor: (row) => row.name, minWidth: 180, flex: 2,
      cell: (row) => (
        <Box as="span" display="grid" justifyItems="start">
          <button type="button" style={linkStyle} data-project-id={row.id} aria-current={row.id === openId || undefined}
            onClick={() => openRow.current(row.id)}>{row.name}</button>
          <Caption as="small">{row.id}</Caption>
        </Box>
      ),
    },
    { id: "status", header: "상태", accessor: (row) => statuses[row.status], width: 110, cell: (row) => <Chip color={statusColors[row.status as "ready"]}>{statuses[row.status]}</Chip> },
    { id: "team", header: "담당 팀", accessor: (row) => teams[row.team], minWidth: 130, flex: 1 },
    { id: "owner", header: "담당자", accessor: (row) => row.owner, width: 110 },
    { id: "due", header: "마감일", accessor: (row) => row.due, width: 120 },
    { id: "budget", header: "예산", accessor: (row) => row.budget, width: 140, align: "end", cell: (row) => `${row.budget.toLocaleString("ko-KR")}원` },
  ], [openId]);
  const openRow = React.useRef(open);
  React.useEffect(() => { openRow.current = open; });

  const listPane = (
    <Box display="grid" gap="var(--ids-space-03)" gridTemplateColumns="minmax(0, 1fr)" style={{ alignContent: "start" }}>
      <Heading as="h3" size="sm" ref={listHeading} tabIndex={-1}>프로젝트</Heading>
      <FilterBar
        label="프로젝트 조회" onSubmit={() => search(fields)}
        filters={filtersOf(criteria)} filtersLabel="적용한 조건"
        onFilterRemove={(filter) => search({ ...criteria, [filter.id]: defaultCriteria[filter.id as keyof Criteria] })}
        actions={<>
          <Button variant="outline" color="secondary" onClick={resetCriteria}><FilterClearIcon />조건 초기화</Button>
          <Button type="submit"><SearchIcon />조회</Button>
        </>}
      >
        <Box flex={fieldFlex(2)}>
          <TextField ref={keywordInput} label="검색어" type="search" autoComplete="off" placeholder="프로젝트명, ID, 담당자"
            value={fields.keyword} onChange={(event) => setFields({ ...fields, keyword: event.target.value })} />
        </Box>
        <Box flex={fieldFlex(1)}>
          <Select label="담당 팀" options={[{ value: "all", label: "전체 팀" }, ...toOptions(teams)]} value={fields.team}
            onValueChange={(team) => setFields({ ...fields, team })} />
        </Box>
        <Box flex={fieldFlex(1)}>
          <Select label="상태" options={[{ value: "all", label: "전체 상태" }, ...toOptions(statuses)]} value={fields.status}
            onValueChange={(status) => setFields({ ...fields, status })} />
        </Box>
      </FilterBar>
      <Caption as="p" role="status">{edited ? "입력한 조건을 아직 적용하지 않았습니다. 조회를 누르면 결과에 반영합니다." : ""}</Caption>
      <DataGrid
        label="프로젝트 목록" classNames={{ scroll: "project-workflow-scroll" }} maxHeight={420}
        rows={list.rows} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.name}
        searchable={false} showDensityToggle={false} pageSizeOptions={pageSizes}
        server={{
          request: { query: "", filters: {}, sortModel: sort, page, pageSize: size }, rowCount: list.total,
          onRequestChange: (next) => navigate({ sort: [...next.sortModel], page: next.page, size: next.pageSize }),
        }}
        defaultHiddenColumnIds={defaultColumns.hidden}
        hiddenColumnIds={columnSettings.hidden} onHiddenColumnIdsChange={(hidden) => saveColumns({ ...columnSettings, hidden })}
        columnWidths={columnSettings.widths} onColumnWidthsChange={(widths) => saveColumns({ ...columnSettings, widths })}
        toolbarActions={<Button size="sm" variant="outline" color="secondary" onClick={resetView}>조건과 보기 초기화</Button>}
        loading={loading} error={list.failed ? "프로젝트를 조회하지 못했습니다. 같은 조건으로 다시 시도하세요." : undefined}
        onRetry={() => setReload((value) => value + 1)}
        emptyMessage="등록된 프로젝트가 없습니다."
        externalConditions={{ active: filtersOf(criteria).length > 0, onReset: resetCriteria }}
      />
      {!stored && <Caption as="p">이 브라우저에 보기 설정을 저장할 수 없어 새로 고치면 처음 열 구성으로 돌아갑니다.</Caption>}
    </Box>
  );

  const detailLoading = detail.key !== detailKey;
  const readOnly = !project?.canEdit;
  const detailPane = openId && (
    <Box as="section" aria-label="프로젝트 상세" display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)"
      padding="var(--ids-space-04)" border="1px solid var(--ids-border)" borderRadius="var(--ids-control-radius)" style={{ alignContent: "start" }}>
      <Box display="grid" gap="var(--ids-space-02)" justifyItems="start">
        <Button variant="ghost" size="sm" disabled={saving} onClick={() => leave(null)}><ArrowLeftIcon />목록으로</Button>
        <Heading as="h3" size="sm" ref={heading} tabIndex={-1}>
          {!detailLoading && project ? project.name : `프로젝트 ${openId}`}
        </Heading>
      </Box>
      {detailLoading ? <Caption as="p" role="status">상세를 불러오는 중입니다.</Caption>
        : detail.failed ? <>
          <Alert severity="danger" role="alert">상세를 불러오지 못했습니다.</Alert>
          <Button variant="outline" onClick={() => { heading.current?.focus(); setDetailReload((value) => value + 1); }}>다시 시도</Button>
        </> : !project ? <Alert severity="warning" role="alert">프로젝트를 찾을 수 없습니다. 삭제되었거나 주소가 잘못되었습니다. 목록에서 다시 고르세요.</Alert>
        : (
          <Box as="form" noValidate onSubmit={save} display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
            <Caption as="p">{project.id} · {teams[project.team]} · 마감일 {project.due}</Caption>
            {readOnly && <Alert severity="info">{teams[project.team]} 팀만 수정할 수 있습니다. 변경이 필요하면 담당자 {project.owner}에게 요청하세요.</Alert>}
            {saveFailed && !comparing && <Alert severity="danger" role="alert">저장하지 못했습니다. 입력한 내용은 그대로 있으니 다시 저장하세요.</Alert>}
            {conflict && !comparing && (
              <Alert severity="warning" action={<Button size="sm" variant="outline" disabled={saving} onClick={() => setComparing(true)}>변경 내용 비교</Button>}>
                다른 사용자가 먼저 저장해 내 입력을 저장하지 않았습니다. 최신 값과 비교한 뒤 저장하세요.
              </Alert>
            )}
            <TextField ref={ownerInput} label="담당자" required={!readOnly} readOnly={readOnly || saving} value={values.owner} error={ownerError || undefined}
              onChange={(event) => change({ owner: event.target.value })} />
            <Select ref={statusSelect} label="진행 상태" readOnly={readOnly || saving} options={toOptions(statuses)} value={values.status} onValueChange={(status) => change({ status })} />
            <TextArea ref={noteInput} label="메모" rows={3} readOnly={readOnly || saving} value={values.note} onChange={(event) => change({ note: event.target.value })} />
            {!readOnly && (
              <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
                <Button type="submit" loading={saving} disabled={!dirty}>{saveFailed ? "다시 저장" : "저장"}</Button>
                <Caption role="status">{comparing ? "" : saving ? "저장하는 중입니다." : dirty ? "저장하지 않은 변경이 있습니다." : ""}</Caption>
              </Box>
            )}
          </Box>
        )}
    </Box>
  );

  return (
    <Box ref={setRoot} display="grid" gap="var(--ids-space-03)" gridTemplateColumns="minmax(0, 1fr)" minWidth={0} color="var(--ids-text)">
      <Caption as="p" role="status">{message}</Caption>
      {/* 넓으면 나란히, 좁으면 목록과 상세를 번갈아 표시합니다. 화면이 아니라 이 영역의 너비를 기준으로 합니다. */}
      <Box display="grid" gap="var(--ids-space-05)" gridTemplateColumns={split && openId ? "minmax(0, 1fr) 280px" : "minmax(0, 1fr)"}>
        {(split || !openId) && listPane}
        {detailPane}
      </Box>
      <Dialog open={!!leaving} onOpenChange={(next) => { if (!next) setLeaving(null); }} size="sm">
        <DialogTitle>저장하지 않은 변경이 있습니다</DialogTitle>
        <DialogContent>계속 수정하거나 변경 내용을 버리고 이동할 수 있습니다.</DialogContent>
        <DialogActions>
          <Button variant="outline" onClick={() => setLeaving(null)}>계속 수정</Button>
          <Button color="danger" onClick={() => {
            const id = leaving?.id ?? null;
            setLeaving(null);
            setDraft(null);
            go(id);
          }}>변경 버리기</Button>
        </DialogActions>
      </Dialog>
      {conflict && project && (
        <ConflictDialog open={comparing} base={project} mine={edit} conflict={conflict} saving={saving} failed={saveFailed}
          onChoose={(name, choice) => setConflict({ ...conflict, choices: { ...conflict.choices, [name]: choice } })}
          onEdit={backToEdit} onUseLatest={() => showLatest("내 입력을 버리고 최신 값을 표시합니다.")} onSave={saveReviewed} />
      )}
    </Box>
  );
}

/* 6. 예제 제어 — 응답과 사용자를 바꿔 보는 부분입니다. 앱에는 복사하지 않아도 됩니다. */

export function ProjectWorkflowDemo() {
  const [requests, setRequests] = React.useState<string[]>([]);
  const [server] = React.useState(() => createMockServer((text) => {
    setRequests((items) => [text, ...items].slice(0, 5));
    // 선택한 응답은 요청 한 번에 쓰고 '정상'으로 돌아갑니다.
    setTimeout(() => setOutcome(server.next));
  }));
  const [outcome, setOutcome] = React.useState<Outcome>("normal");
  const [userId, setUserId] = React.useState("kim");
  const api = React.useMemo(() => server.as(userId), [server, userId]);
  return (
    <Box display="grid" gap="var(--ids-space-05)" gridTemplateColumns="minmax(0, 1fr)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" gap="var(--ids-space-03)" padding="var(--ids-space-03)"
        border="1px dashed var(--ids-border)" borderRadius="var(--ids-control-radius)">
        <Box flex="1 1 12rem">
          <Select label="다음 응답" value={outcome} options={[
            { value: "normal", label: "정상" }, { value: "slowList", label: "느린 목록 조회" },
            { value: "listError", label: "목록 조회 실패" }, { value: "saveError", label: "저장 실패" },
            { value: "conflict", label: "다른 사용자가 먼저 저장" }, { value: "conflictTwice", label: "다른 사용자가 두 번 저장" },
          ]} onValueChange={(value) => { server.next = value as Outcome; setOutcome(server.next); }} />
        </Box>
        <Box flex="1 1 12rem">
          <Select label="로그인한 사용자" value={userId} onValueChange={setUserId}
            options={Object.entries(users).map(([value, user]) => ({ value, label: `${user.name} · ${teams[user.team]}` }))} />
        </Box>
        <Caption as="p" style={{ flex: "1 1 100%" }}>최근 요청: {requests.join(" → ") || "없음"}</Caption>
      </Box>
      <ProjectWorkflow key={userId} api={api} userId={userId} />
    </Box>
  );
}
