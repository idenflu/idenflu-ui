import * as React from "react";
import {
  Alert,
  Box,
  Button,
  Caption,
  Checkbox,
  Chip,
  DataGrid,
  Drawer,
  DrawerActions,
  DrawerContent,
  DrawerTitle,
  Heading,
  SearchSelect,
  Select,
  TextArea,
  TextField,
  type DataGridColumn,
} from "@idenflu/idf-ui-react";
import { XIcon, EditIcon } from "@idenflu/idf-ui-react/icons";
import { sampleProjects, statusColor, statusOptions, type Project } from "../project-data";

type ProjectRecord = Project & { note: string };
type ProjectDraft = Pick<ProjectRecord, "owner" | "status" | "note">;
/** Where focus returns after the detail closes: the row with this ID, else its position. */
type ListReturn = { id: string; index: number; savedName?: string };

const projectRows: ProjectRecord[] = sampleProjects.map((project) => ({
  ...project, note: `${project.name}의 일정과 담당 업무를 정리합니다.`,
}));

// Example company directory. The search matches the label, so it finds a name or a team.
const memberOptions = [
  ["김민수", "프로덕트 디자인"], ["이서연", "프로덕트 디자인"], ["박지훈", "플랫폼 개발"], ["최유진", "플랫폼 개발"],
  ["한도윤", "플랫폼 개발"], ["정수빈", "브랜드 디자인"], ["오지민", "브랜드 디자인"],
].map(([name, team]) => ({ value: name, label: `${name} · ${team}` }));
const filterOptions = [{ value: "all", label: "전체 상태" }, ...statusOptions];

// Example server. The next save fails once when the example control asks for it.
function saveProject(fail: boolean) {
  return new Promise<void>((resolve, reject) => {
    window.setTimeout(() => (fail ? reject(new Error("일시적인 오류")) : resolve()), 500);
  });
}

const linkStyle: React.CSSProperties = {
  padding: 0, border: 0, background: "transparent", color: "var(--ids-text-accent)", font: "inherit",
  textAlign: "start", textDecoration: "underline", textUnderlineOffset: 2, cursor: "pointer",
};

export function ProjectDetailDemo() {
  // projects holds saved values. The form edits a separate draft until the save succeeds.
  const [projects, setProjects] = React.useState(projectRows);
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  // The project is kept after closing, so the panel shows it while it leaves the screen.
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"read" | "edit">("read");
  const [draft, setDraft] = React.useState<ProjectDraft>({ owner: "", status: "", note: "" });
  const [ownerError, setOwnerError] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saveFailed, setSaveFailed] = React.useState(false);
  const [failNextSave, setFailNextSave] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [listReturn, setListReturn] = React.useState<ListReturn | null>(null);
  const grid = React.useRef<HTMLDivElement>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const editButton = React.useRef<HTMLButtonElement>(null);
  const ownerInput = React.useRef<HTMLInputElement>(null);
  const moveFocus = React.useRef(false);
  const [finding, setFinding] = React.useState(false);
  const ownerSearch = React.useRef<HTMLInputElement>(null);
  const searchOpener = React.useRef<HTMLButtonElement>(null);
  const findingFocus = React.useRef<"search" | "owner" | "opener" | null>(null);
  const formId = React.useId();

  const opened = projects.find((project) => project.id === openId);
  const rows = projects.filter((project) => statusFilter === "all" || project.status === statusFilter);
  const openers = () =>
    Array.from(grid.current?.querySelectorAll<HTMLButtonElement>("button[data-project-id]") ?? []);

  // Switching between reading and editing moves focus to the first control of the new view.
  React.useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (mode === "edit" ? ownerInput.current : editButton.current)?.focus();
  }, [mode]);

  // Opening the member search focuses it. Choosing returns to the owner field, closing to the button.
  React.useEffect(() => {
    const target = findingFocus.current;
    if (!target) return;
    findingFocus.current = null;
    ({ search: ownerSearch, owner: ownerInput, opener: searchOpener })[target].current?.focus();
  }, [finding]);

  // After the detail closes, focus the row by its ID. A row that no longer matches the
  // list conditions is gone, so focus the row now in its place or the list heading.
  React.useEffect(() => {
    if (!listReturn) return;
    const buttons = openers();
    const row = buttons.find((button) => button.dataset.projectId === listReturn.id);
    if (row) {
      row.focus();
      if (listReturn.savedName) setMessage(`${listReturn.savedName}의 변경 내용을 저장했습니다.`);
    } else {
      (buttons[Math.min(listReturn.index, buttons.length - 1)] ?? heading.current)?.focus();
      if (listReturn.savedName) {
        setMessage(`${listReturn.savedName}의 변경 내용을 저장했습니다. 현재 조건에 맞지 않아 목록에서 제외했습니다.`);
      }
    }
    setListReturn(null);
  }, [listReturn]);

  const showSearch = (next: boolean, focus: "search" | "owner" | "opener") => {
    findingFocus.current = focus;
    setFinding(next);
  };
  const open = (id: string) => {
    setOpenId(id);
    setDetailOpen(true);
    setMode("read");
    setSaveFailed(false);
    setMessage("");
  };
  const close = (savedName?: string) => {
    if (!openId || !detailOpen) return;
    const index = openers().findIndex((button) => button.dataset.projectId === openId);
    setListReturn({ id: openId, index: Math.max(0, index), savedName });
    setDetailOpen(false);
  };
  const startEdit = () => {
    if (!opened) return;
    setDraft({ owner: opened.owner, status: opened.status, note: opened.note });
    setOwnerError("");
    setSaveFailed(false);
    setFinding(false);
    moveFocus.current = true;
    setMode("edit");
  };
  // Cancel drops the draft. The saved values on the list and in the detail stay as they were.
  const cancelEdit = () => {
    setSaveFailed(false);
    moveFocus.current = true;
    setMode("read");
  };
  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!opened || saving) return;
    const owner = draft.owner.trim();
    if (!owner) {
      setOwnerError("담당자를 입력하세요.");
      ownerInput.current?.focus();
      return;
    }
    const fail = failNextSave;
    setFailNextSave(false);
    setFinding(false);
    setSaving(true);
    setSaveFailed(false);
    saveProject(fail).then(
      () => {
        // Replace only the saved row. Other rows keep their values and order.
        setProjects((list) => list.map((project) => (
          project.id === opened.id ? { ...project, ...draft, owner } : project
        )));
        setSaving(false);
        close(opened.name);
      },
      () => {
        // The draft stays in the form so the same input can be saved again.
        setSaving(false);
        setSaveFailed(true);
      }
    );
  };

  const columns: DataGridColumn<ProjectRecord>[] = [
    {
      id: "name", header: "프로젝트", accessor: (row) => row.name, minWidth: 200, flex: 2,
      searchAccessor: (row) => row.id,
      cell: (row) => (
        <Box as="span" display="grid" justifyItems="start">
          <button type="button" style={linkStyle} data-project-id={row.id} onClick={() => open(row.id)}>
            {row.name}
          </button>
          <small style={{ color: "var(--ids-text-secondary)" }}>{row.id}</small>
        </Box>
      ),
    },
    {
      id: "status", header: "상태", accessor: (row) => row.status, width: 110, sortable: false,
      cell: (row) => <Chip color={statusColor(row.status)}>{row.status}</Chip>,
    },
    { id: "owner", header: "담당자", accessor: (row) => row.owner, minWidth: 100, flex: 1, sortable: false },
    { id: "due", header: "마감일", accessor: (row) => row.due, width: 120 },
  ];

  return (
    <Box display="grid" gap="var(--ids-space-04)" minWidth={0} color="var(--ids-text)">
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)"
        padding="var(--ids-space-03)" border="1px dashed var(--ids-border)" borderRadius="var(--ids-control-radius)">
        <Checkbox label="다음 저장 1회 실패" checked={failNextSave}
          onChange={(event) => setFailNextSave(event.target.checked)} />
        <Caption as="p" style={{ flex: "1 1 14rem" }}>저장 실패와 재시도를 확인하려면 상세를 열기 전에 선택하세요.</Caption>
      </Box>

      <Box display="grid" gap="var(--ids-space-01)">
        <Heading as="h3" size="sm" ref={heading} tabIndex={-1}>프로젝트 목록</Heading>
        <Caption as="p" role="status">{message}</Caption>
      </Box>

      <DataGrid
        ref={grid}
        label="프로젝트 검색 결과"
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        searchLabel="프로젝트 검색"
        showDensityToggle={false}
        showColumnVisibility={false}
        page={page}
        onPageChange={setPage}
        defaultPageSize={5}
        pageSizeOptions={[5, 10]}
        toolbarActions={
          <Select hideLabel label="상태 필터" options={filterOptions} value={statusFilter}
            popupStrategy="fixed"
            onValueChange={(value) => { setStatusFilter(value); setPage(1); }} />
        }
      />

      <Drawer
        variant="divided"
        open={detailOpen}
        // Saving cannot be interrupted. Escape and the backdrop close only when idle.
        onOpenChange={(next) => { if (!next && !saving) close(); }}
        initialFocusRef={editButton}
      >
        {opened && <>
          <header>
            <div>
              <DrawerTitle>{opened.name}</DrawerTitle>
              <p>{opened.id} · {opened.team} · 마감일 {opened.due}</p>
            </div>
            <Button variant="ghost" iconOnly aria-label="상세 닫기" disabled={saving} onClick={() => close()}>
              <XIcon />
            </Button>
          </header>
          <DrawerContent>
            {mode === "read" ? (
              <Box as="dl" display="grid" gridTemplateColumns="max-content minmax(0, 1fr)"
                gap="var(--ids-space-03) var(--ids-space-05)" margin={0}>
                <dt>상태</dt>
                <dd style={{ margin: 0 }}><Chip color={statusColor(opened.status)}>{opened.status}</Chip></dd>
                <dt>담당자</dt>
                <dd style={{ margin: 0 }}>{opened.owner}</dd>
                <dt>메모</dt>
                <dd style={{ margin: 0, overflowWrap: "anywhere" }}>{opened.note}</dd>
              </Box>
            ) : (
              <Box as="form" id={formId} noValidate onSubmit={save} display="grid" gap="var(--ids-space-05)">
                {saveFailed && (
                  <Alert severity="danger" role="alert">
                    저장하지 못했습니다. 입력한 내용은 그대로 있으니 다시 저장하세요.
                  </Alert>
                )}
                <TextField ref={ownerInput} label="담당자" required readOnly={saving} value={draft.owner} error={ownerError || undefined}
                  onChange={(event) => { setDraft({ ...draft, owner: event.target.value }); setOwnerError(""); }} />
                {/* The search opens only on request and starts empty. Its text is never the owner. */}
                {finding ? (
                  <Box display="grid" gap="var(--ids-space-02)">
                    <SearchSelect ref={ownerSearch} label="사내 담당자 검색" readOnly={saving} options={memberOptions}
                      value="" placeholder="이름 또는 팀으로 검색" helperText="목록에 없으면 닫고 담당자 칸에 직접 입력하세요."
                      onValueChange={(owner) => { setDraft({ ...draft, owner }); setOwnerError(""); showSearch(false, "owner"); }} />
                    <Button variant="ghost" size="sm" style={{ justifySelf: "end" }} onClick={() => showSearch(false, "opener")}>
                      선택 없이 닫기
                    </Button>
                  </Box>
                ) : (
                  <Button ref={searchOpener} variant="outline" size="sm" disabled={saving} style={{ justifySelf: "start" }}
                    onClick={() => showSearch(true, "search")}>
                    사내 담당자 찾기
                  </Button>
                )}
                <Select label="상태" readOnly={saving} options={statusOptions} value={draft.status} popupStrategy="fixed"
                  onValueChange={(status) => setDraft({ ...draft, status })} />
                <TextArea label="메모" rows={3} readOnly={saving} value={draft.note}
                  onChange={(event) => setDraft({ ...draft, note: event.target.value })} />
              </Box>
            )}
          </DrawerContent>
          {/* Remount the actions so the edit click cannot submit the newly displayed form. */}
          <DrawerActions key={mode}>
            {mode === "read" ? <>
              <Button variant="outline" onClick={() => close()}>닫기</Button>
              <Button ref={editButton} onClick={startEdit}><EditIcon />수정</Button>
            </> : <>
              <Button variant="outline" disabled={saving} onClick={cancelEdit}>취소</Button>
              <Button type="submit" form={formId} loading={saving}>{saveFailed ? "다시 저장" : "저장"}</Button>
            </>}
          </DrawerActions>
        </>}
      </Drawer>
    </Box>
  );
}
