import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Box, Button, Chip, Segmented,
  Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow, TextArea, TextField,
} from "@idenflu/idf-ui-react";

type RoleId = "editor" | "viewer" | "partner";
type Permission = "notice.view" | "project.view" | "project.edit";
type Project = { id: string; name: string; status: "진행 중" | "검토 중"; owner: string; memo: string };
type Route = { screen: "notices" } | { screen: "projects" } | { screen: "project"; id: string };
type Loaded<T> = { status: "loading" } | { status: "success"; data: T } | { status: "denied" } | { status: "missing" };
type Server = ReturnType<typeof createServer>;

const roles: Record<RoleId, { label: string; summary: string; permissions: readonly Permission[] }> = {
  editor: { label: "편집자", summary: "프로젝트를 조회하고 수정할 수 있습니다.", permissions: ["notice.view", "project.view", "project.edit"] },
  viewer: { label: "뷰어", summary: "프로젝트를 조회만 할 수 있습니다.", permissions: ["notice.view", "project.view"] },
  partner: { label: "외부 협력사", summary: "공지만 볼 수 있고 프로젝트에는 접근할 수 없습니다.", permissions: ["notice.view"] },
};
const roleOptions = (Object.keys(roles) as RoleId[]).map((id) => ({ value: id, label: roles[id].label }));
const initialProjects: readonly Project[] = [
  { id: "PRJ-001", name: "디자인 시스템 v2", status: "진행 중", owner: "김민수", memo: "공통 컴포넌트의 사용 규칙을 정리합니다." },
  { id: "PRJ-002", name: "모바일 앱 온보딩", status: "검토 중", owner: "이서연", memo: "검토 의견을 모으는 중입니다." },
  { id: "PRJ-003", name: "파트너 포털", status: "진행 중", owner: "박지훈", memo: "계약 자료를 공유하는 화면을 만듭니다." },
];
const notices = ["12월 27일 오전 2시부터 4시까지 서비스를 점검합니다.", "프로젝트 보관 정책이 1월부터 바뀝니다."];
const sharedLink = "PRJ-003";

const failure = (status: number, message: string) => Object.assign(new Error(message), { status });
const statusOf = (error: unknown) => (error as { status?: number } | null)?.status ?? 0;

/** Answers after a short delay. A cancelled request rejects, so a late answer cannot update the screen. */
function respond<T>(signal: AbortSignal, produce: () => T) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      try { resolve(produce()); } catch (error) { reject(error); }
    }, 400);
    signal.addEventListener("abort", () => { clearTimeout(timer); reject(failure(0, "요청 취소")); }, { once: true });
  });
}

/**
 * Stands in for the API, which is where permissions are actually enforced. The screen only
 * decides what to show; every request is checked here again.
 */
function createServer() {
  let projects = initialProjects;
  let editRevoked = false;
  const granted = (role: RoleId) => roles[role].permissions.filter((item) => !(editRevoked && item === "project.edit"));
  const allow = (role: RoleId, permission: Permission) => {
    if (!granted(role).includes(permission)) throw failure(403, "권한이 없습니다.");
  };
  return {
    revokeEdit: () => { editRevoked = true; },
    reset: () => { editRevoked = false; },
    permissions: (role: RoleId, signal: AbortSignal) => respond(signal, () => granted(role)),
    list: (role: RoleId, signal: AbortSignal) => respond(signal, () => { allow(role, "project.view"); return projects; }),
    get: (role: RoleId, id: string, signal: AbortSignal) => respond(signal, () => {
      allow(role, "project.view");
      const project = projects.find((item) => item.id === id);
      if (!project) throw failure(404, "프로젝트가 없습니다.");
      return project;
    }),
    save: (role: RoleId, next: Project, signal: AbortSignal) => respond(signal, () => {
      allow(role, "project.edit");
      if (projects.find((item) => item.id === next.id)?.status === "검토 중") throw failure(423, "검토 중에는 수정할 수 없습니다.");
      projects = projects.map((item) => (item.id === next.id ? next : item));
      return next;
    }),
  };
}

/** Loads data for the current key and cancels the previous request when the key changes. */
function useLoaded<T>(load: (signal: AbortSignal) => Promise<T>, key: string): Loaded<T> {
  const [result, setResult] = React.useState<Loaded<T>>({ status: "loading" });
  React.useEffect(() => {
    const request = new AbortController();
    setResult({ status: "loading" });
    load(request.signal).then(
      (data) => setResult({ status: "success", data }),
      (error) => { if (!request.signal.aborted) setResult({ status: statusOf(error) === 403 ? "denied" : "missing" }); },
    );
    return () => request.abort();
    // The key names the request; load is a new function on every render.
  }, [key]);
  return result;
}

function AccessDenied({ home, onHome }: { home: string; onHome: () => void }) {
  // No name, owner or other detail of the requested item is shown.
  return (
    <Alert severity="warning" action={<Button variant="outline" onClick={onHome}>{home}로 이동</Button>}>
      <AlertTitle>이 화면을 볼 권한이 없습니다</AlertTitle>
      <AlertDescription>현재 역할로는 프로젝트를 볼 수 없습니다. 필요하면 프로젝트 관리자에게 접근 권한을 요청하세요.</AlertDescription>
    </Alert>
  );
}

function ProjectList({ role, server, canEdit, onOpen }: { role: RoleId; server: Server; canEdit: boolean; onOpen: (id: string) => void }) {
  const list = useLoaded((signal) => server.list(role, signal), "list");
  if (list.status === "loading") return <p role="status" style={{ margin: 0 }}>프로젝트 목록을 불러오는 중입니다.</p>;
  if (list.status !== "success") return <p role="status" style={{ margin: 0 }}>프로젝트 목록을 볼 권한이 없습니다.</p>;
  return (
    <>
      {!canEdit && <p style={{ margin: 0, color: "var(--ids-text-secondary)" }}>조회 전용 역할이라 행에는 보기 작업만 표시합니다.</p>}
      <TableContainer label="프로젝트 목록">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
              <TableHeaderCell scope="col">상태</TableHeaderCell>
              <TableHeaderCell scope="col">작업</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.data.map((project) => (
              <TableRow key={project.id}>
                <TableCell>{project.name}</TableCell>
                <TableCell style={{ whiteSpace: "nowrap" }}><Chip color="info">{project.status}</Chip></TableCell>
                <TableCell>
                  {/* Without the edit permission the action is not offered at all. */}
                  <Button size="sm" variant="outline" aria-label={`${project.name} ${canEdit ? "수정" : "보기"}`} onClick={() => onOpen(project.id)}>
                    {canEdit ? "수정" : "보기"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}

function ProjectDetail({ id, role, server, canEdit, onDenied, onBack }: {
  id: string; role: RoleId; server: Server; canEdit: boolean; onDenied: () => void; onBack: () => void;
}) {
  const loaded = useLoaded((signal) => server.get(role, id, signal), id);
  const [project, setProject] = React.useState<Project | null>(null);
  const [draft, setDraft] = React.useState({ owner: "", memo: "" });
  const [status, setStatus] = React.useState<"idle" | "saving" | "saved" | "denied" | "failed">("idle");
  const pending = React.useRef<AbortController | null>(null);
  const deniedAlert = React.useRef<HTMLDivElement>(null);
  const reasonId = React.useId();
  React.useEffect(() => () => pending.current?.abort(), []);
  // The save button goes away with the permission, so the refusal takes focus.
  React.useEffect(() => { if (status === "denied") deniedAlert.current?.focus(); }, [status]);
  React.useEffect(() => {
    if (loaded.status !== "success") return;
    setProject(loaded.data);
    setDraft({ owner: loaded.data.owner, memo: loaded.data.memo });
  }, [loaded]);

  if (loaded.status === "loading" || (loaded.status === "success" && !project)) return <p role="status" style={{ margin: 0 }}>프로젝트를 불러오는 중입니다.</p>;
  if (loaded.status === "missing") return <p role="status" style={{ margin: 0 }}>프로젝트를 찾을 수 없습니다.</p>;
  if (loaded.status === "denied" || !project) return <p role="status" style={{ margin: 0 }}>이 프로젝트를 볼 권한이 없습니다.</p>;

  // After a refusal the screen stays read-only even before the new permissions arrive.
  const mayEdit = canEdit && status !== "denied";
  const locked = project.status === "검토 중";
  const editable = mayEdit && !locked;
  const saving = status === "saving";
  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current || !editable) return;
    const request = new AbortController();
    pending.current = request;
    setStatus("saving");
    try {
      const saved = await server.save(role, { ...project, owner: draft.owner.trim(), memo: draft.memo.trim() }, request.signal);
      setProject(saved);
      setDraft({ owner: saved.owner, memo: saved.memo });
      setStatus("saved");
    } catch (error) {
      if (request.signal.aborted) return;
      if (statusOf(error) === 403) {
        // Never report success: the fields go back to the saved values and the screen re-reads the permissions.
        setDraft({ owner: project.owner, memo: project.memo });
        setStatus("denied");
        onDenied();
      } else setStatus("failed");
    } finally {
      if (pending.current === request) pending.current = null;
    }
  };

  return (
    <form noValidate onSubmit={save} aria-busy={saving || undefined} style={{ display: "grid", gap: "var(--ids-space-04)", minWidth: 0 }}>
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
        <strong style={{ overflowWrap: "anywhere" }}>{project.name}</strong>
        <span style={{ color: "var(--ids-text-secondary)" }}>{project.id}</span>
        <Chip color="info">{project.status}</Chip>
      </Box>
      {status === "denied" && (
        <Alert ref={deniedAlert} tabIndex={-1} severity="danger" role="alert">
          <AlertTitle>권한이 변경되어 저장하지 못했습니다</AlertTitle>
          <AlertDescription>서버가 편집 권한이 없다고 응답했습니다. 변경한 내용은 저장되지 않았고, 화면을 조회 전용으로 바꿨습니다.</AlertDescription>
        </Alert>
      )}
      {/* The reason sits in the reading order and every read-only field points to it. */}
      {!mayEdit && (
        <Alert id={reasonId} severity="info">
          <AlertTitle>조회 전용</AlertTitle>
          <AlertDescription>현재 역할은 프로젝트를 수정할 수 없습니다. 수정이 필요하면 프로젝트 관리자에게 편집 권한을 요청하세요.</AlertDescription>
        </Alert>
      )}
      {mayEdit && locked && (
        <Alert id={reasonId} severity="warning">
          <AlertTitle>지금은 수정할 수 없습니다</AlertTitle>
          <AlertDescription>검토 중인 프로젝트는 검토가 끝나면 다시 수정할 수 있습니다.</AlertDescription>
        </Alert>
      )}
      <TextField label="담당자" value={draft.owner} readOnly={!editable || saving} aria-describedby={editable ? undefined : reasonId}
        onChange={(event) => { setDraft({ ...draft, owner: event.target.value }); setStatus("idle"); }} />
      <TextArea label="메모" rows={3} value={draft.memo} readOnly={!editable || saving} aria-describedby={editable ? undefined : reasonId}
        onChange={(event) => { setDraft({ ...draft, memo: event.target.value }); setStatus("idle"); }} />
      {status === "failed" && <p role="alert" style={{ margin: 0, color: "var(--ids-text-danger)" }}>저장하지 못했습니다. 다시 시도해주세요.</p>}
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
        {/* A lasting lack of permission hides the action; a temporary lock keeps it with the reason. */}
        {mayEdit && <Button type="submit" loading={saving} disabled={locked} aria-describedby={locked ? reasonId : undefined}>저장</Button>}
        <Button type="button" variant="outline" onClick={onBack}>목록으로</Button>
        <p role="status" style={{ margin: 0, color: "var(--ids-success)" }}>{status === "saved" ? "저장했습니다." : ""}</p>
      </Box>
    </form>
  );
}

/** One signed-in session. Switching roles mounts a new one, so no data or action of the previous role remains. */
function PermissionsApp({ role, server }: { role: RoleId; server: Server }) {
  const [permissions, setPermissions] = React.useState<readonly Permission[]>(roles[role].permissions);
  const canView = permissions.includes("project.view");
  const canEdit = permissions.includes("project.edit");
  const home = canView ? { route: { screen: "projects" } as Route, label: "프로젝트 목록" } : { route: { screen: "notices" } as Route, label: "공지" };
  const [route, setRoute] = React.useState<Route>(home.route);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const navigated = React.useRef(false);
  React.useEffect(() => {
    if (!navigated.current) return;
    navigated.current = false;
    heading.current?.focus();
  }, [route]);
  const go = (next: Route) => { navigated.current = true; setRoute(next); };
  const refresh = () => {
    // Remove the action immediately even if the user goes back before the refresh completes.
    setPermissions((current) => current.filter((permission) => permission !== "project.edit"));
    void server.permissions(role, new AbortController().signal).then(setPermissions);
  };
  const address = route.screen === "project" ? `/projects/${route.id}` : `/${route.screen}`;
  const title = route.screen === "notices" ? "공지" : route.screen === "projects" ? "프로젝트 목록" : "프로젝트 상세";
  // Direct links are checked too: the address alone never shows a screen the role cannot use.
  const denied = route.screen !== "notices" && !canView;
  const section = route.screen === "project" ? "projects" : route.screen;
  const menu: { route: Route; label: string; allowed: boolean }[] = [
    { route: { screen: "notices" }, label: "공지", allowed: permissions.includes("notice.view") },
    { route: { screen: "projects" }, label: "프로젝트", allowed: canView },
  ];

  return (
    <Box display="grid" gap="var(--ids-space-04)" padding="var(--ids-space-05)"
      border="1px solid var(--ids-border)" borderRadius="var(--ids-control-radius)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-03)">
        {/* Menus the role can never open are hidden rather than shown disabled. */}
        <Box as="nav" aria-label="예제 메뉴" display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
          {menu.filter((item) => item.allowed).map((item) => (
            <Button key={item.label} size="sm" variant={item.route.screen === section ? "default" : "ghost"}
              aria-current={item.route.screen === section ? "page" : undefined} onClick={() => go(item.route)}>
              {item.label}
            </Button>
          ))}
        </Box>
        <Button size="sm" variant="outline" onClick={() => go({ screen: "project", id: sharedLink })}>공유받은 링크 열기</Button>
      </Box>
      <p style={{ margin: 0, color: "var(--ids-text-secondary)", overflowWrap: "anywhere" }}>주소: <code>{address}</code></p>
      <h3 ref={heading} tabIndex={-1} style={{ margin: 0 }}>{title}</h3>
      {denied ? (
        <AccessDenied home={home.label} onHome={() => go(home.route)} />
      ) : route.screen === "notices" ? (
        <ul style={{ margin: 0, paddingInlineStart: "var(--ids-space-05)" }}>{notices.map((notice) => <li key={notice}>{notice}</li>)}</ul>
      ) : route.screen === "projects" ? (
        <ProjectList role={role} server={server} canEdit={canEdit} onOpen={(id) => go({ screen: "project", id })} />
      ) : (
        <ProjectDetail key={route.id} id={route.id} role={role} server={server} canEdit={canEdit} onDenied={refresh} onBack={() => go({ screen: "projects" })} />
      )}
    </Box>
  );
}

export function PermissionsDemo() {
  const [server] = React.useState(createServer);
  const [role, setRole] = React.useState<RoleId>("editor");
  const [session, setSession] = React.useState(0);
  const [revoked, setRevoked] = React.useState(false);
  const switchRole = (next: RoleId) => {
    // Signing in again starts from the role's default permissions.
    server.reset();
    setRevoked(false);
    setRole(next);
    setSession((value) => value + 1);
  };
  const revoke = () => { server.revokeEdit(); setRevoked(true); };

  return (
    <Box display="grid" gap="var(--ids-space-04)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="end" gap="var(--ids-space-03)">
        <Segmented label="로그인한 역할" value={role} options={roleOptions} onValueChange={(value) => switchRole(value as RoleId)} />
        <Button variant="outline" color="danger" disabled={role !== "editor" || revoked} onClick={revoke}>편집 권한 회수</Button>
      </Box>
      <p role="status" style={{ margin: 0, color: "var(--ids-text-secondary)" }}>
        {revoked ? "관리자가 서버에서 편집 권한을 회수했습니다. 화면은 다음 요청의 응답으로 변경을 알게 됩니다." : `${roles[role].label} · ${roles[role].summary}`}
      </p>
      <PermissionsApp key={session} role={role} server={server} />
    </Box>
  );
}
