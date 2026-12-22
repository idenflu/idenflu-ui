import * as React from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  DataGrid,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
  type ChipColor,
  type DataGridColumn,
} from "@idenflu/idf-ui-react";

type Project = { id: string; name: string; team: string; owner: string; status: string };
type ItemResult = { id: string; reason?: string };
type BatchResult = {
  request: number;
  status: string;
  requestedIds: string[];
  succeeded: string[];
  failed: { id: string; reason: string }[];
};

const projectRows: Project[] = [
  { id: "PRJ-001", name: "디자인 시스템 v2", team: "프로덕트 디자인", owner: "김민수", status: "진행 중" },
  { id: "PRJ-002", name: "모바일 앱 온보딩", team: "프로덕트 디자인", owner: "이서연", status: "검토 중" },
  { id: "PRJ-003", name: "파트너 포털", team: "플랫폼 개발", owner: "박지훈", status: "진행 중" },
  { id: "PRJ-004", name: "브랜드 가이드 개편", team: "브랜드 디자인", owner: "정수빈", status: "준비 중" },
  { id: "PRJ-005", name: "고객 피드백 분석", team: "프로덕트 디자인", owner: "이서연", status: "완료" },
  { id: "PRJ-006", name: "파일 공유 개선", team: "플랫폼 개발", owner: "박지훈", status: "진행 중" },
  { id: "PRJ-007", name: "접근성 점검", team: "프로덕트 디자인", owner: "김민수", status: "검토 중" },
  { id: "PRJ-008", name: "연간 캠페인 준비", team: "브랜드 디자인", owner: "정수빈", status: "준비 중" },
  { id: "PRJ-009", name: "결제 흐름 개선", team: "플랫폼 개발", owner: "박지훈", status: "검토 중" },
  { id: "PRJ-010", name: "알림 센터 정비", team: "플랫폼 개발", owner: "최유진", status: "준비 중" },
  { id: "PRJ-011", name: "운영 대시보드", team: "플랫폼 개발", owner: "최유진", status: "진행 중" },
  { id: "PRJ-012", name: "검색 경험 개선", team: "프로덕트 디자인", owner: "김민수", status: "준비 중" },
];

const statusOptions = ["준비 중", "진행 중", "검토 중", "완료"].map((value) => ({ value, label: value }));

const statusColor = (status: string): ChipColor =>
  status === "완료" ? "success" : status === "준비 중" ? "neutral" : "info";

const columns: DataGridColumn<Project>[] = [
  {
    id: "name", header: "프로젝트", accessor: (row) => row.name, minWidth: 200, flex: 2, searchAccessor: (row) => row.id,
    cell: (row) => (
      <Box as="span" display="grid">
        <span>{row.name}</span>
        <small style={{ color: "var(--text-secondary)" }}>{row.id}</small>
      </Box>
    ),
  },
  { id: "team", header: "담당 팀", accessor: (row) => row.team, minWidth: 140, flex: 1 },
  { id: "owner", header: "담당자", accessor: (row) => row.owner, width: 100 },
  {
    id: "status", header: "상태", accessor: (row) => row.status, width: 110,
    cell: (row) => <Chip color={statusColor(row.status)}>{row.status}</Chip>,
  },
];

// Example server. It answers per item; failFirst rejects the first item once.
function updateStatuses(ids: string[], failFirst: boolean) {
  return new Promise<ItemResult[]>((resolve) => {
    window.setTimeout(() => resolve(ids.map((id, index) => (
      failFirst && index === 0 ? { id, reason: "다른 사용자가 먼저 수정했습니다. 최신 상태를 확인한 뒤 다시 처리하세요." } : { id }
    ))), 700);
  });
}

const captionStyle: React.CSSProperties = {
  margin: 0, color: "var(--text-secondary)",
  fontSize: "var(--font-size-caption)", lineHeight: "var(--line-height-caption)",
};
const listStyle: React.CSSProperties = { margin: 0, paddingInlineStart: "var(--space-05)" };

export function BulkActionsDemo() {
  const [projects, setProjects] = React.useState(projectRows);
  // Selection is a list of project IDs. It keeps rows on other pages and rows the search hides.
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [targetStatus, setTargetStatus] = React.useState("완료");
  const [processing, setProcessing] = React.useState(false);
  const [failNext, setFailNext] = React.useState(false);
  const [result, setResult] = React.useState<BatchResult | null>(null);
  const [message, setMessage] = React.useState("");
  const requestCount = React.useRef(0);
  const running = React.useRef(false);
  const grid = React.useRef<HTMLDivElement>(null);
  const resultHeading = React.useRef<HTMLHeadingElement>(null);
  const resultTitleId = React.useId();

  const nameOf = (id: string) => projects.find((project) => project.id === id)?.name ?? id;
  const selected = projects.filter((project) => selectedIds.includes(project.id));
  // Rows already in the chosen status are excluded and shown as such before running.
  const targets = selected.filter((project) => project.status !== targetStatus);
  const excluded = selected.filter((project) => project.status === targetStatus);

  // Each finished run moves focus to its result so the outcome is read first.
  React.useEffect(() => {
    if (result) resultHeading.current?.focus();
  }, [result]);

  // One run at a time. Succeeded rows change and leave the selection; failed rows stay
  // selected with their reason so that only they can be sent again.
  const run = async (ids: string[], status: string, retry = false) => {
    if (running.current || !ids.length) return;
    running.current = true;
    const request = ++requestCount.current;
    const fail = failNext;
    setFailNext(false);
    setProcessing(true);
    setMessage(`${ids.length}건을 처리하는 중입니다.`);
    const items = await updateStatuses(ids, fail);
    const failed = items.flatMap((item) => (item.reason ? [{ id: item.id, reason: item.reason }] : []));
    const succeeded = items.filter((item) => !item.reason).map((item) => item.id);
    setProjects((list) => list.map((project) => (succeeded.includes(project.id) ? { ...project, status } : project)));
    // A retry must not clear rows the user has selected since the previous request.
    const remaining = retry ? selectedIds.filter((id) => !ids.includes(id)) : [];
    const nextSelection = [...remaining, ...failed.map((item) => item.id)];
    setSelectedIds(nextSelection);
    setResult({ request, status, requestedIds: ids, succeeded, failed });
    setMessage(`처리를 마쳤습니다. 성공 ${succeeded.length}건, 실패 ${failed.length}건. 남은 선택 ${nextSelection.length}건.`);
    setProcessing(false);
    setConfirmOpen(false);
    running.current = false;
  };
  const openConfirm = () => {
    setResult(null);
    setConfirmOpen(true);
  };
  const finish = () => {
    setSelectedIds([]);
    setResult(null);
    setMessage("선택을 해제했습니다.");
    grid.current?.focus();
  };

  return (
    <Box display="grid" gap="var(--space-04)" minWidth={0} color="var(--text)">
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--space-03)"
        padding="var(--space-03)" border="1px dashed var(--border)">
        <Checkbox label="다음 처리에서 첫 대상 1건 실패" checked={failNext} disabled={processing}
          onChange={(event) => setFailNext(event.target.checked)} />
        <p style={{ ...captionStyle, flex: "1 1 14rem" }}>예제 제어입니다. 상태 변경을 열기 전에 선택하세요.</p>
      </Box>

      <p role="status" style={captionStyle}>{message}</p>

      <DataGrid
        ref={grid}
        label="프로젝트 목록"
        rows={projects}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        selectable
        selectedRowIds={selectedIds}
        onSelectedRowIdsChange={(ids) => {
          if (processing) return;
          setSelectedIds(ids);
          setMessage("");
        }}
        showSelectAllResults
        searchLabel="프로젝트 검색"
        showDensityToggle={false}
        showColumnVisibility={false}
        defaultPageSize={5}
        pageSizeOptions={[5, 10]}
        selectionActions={<Button disabled={processing} onClick={openConfirm}>상태 변경</Button>}
      />

      {result && (
        <Box as="section" aria-labelledby={resultTitleId} display="grid" gap="var(--space-03)"
          padding="var(--space-04)" border="1px solid var(--border)" minWidth={0}>
          <h3 ref={resultHeading} id={resultTitleId} tabIndex={-1} style={{ margin: 0, fontSize: "var(--font-size-title)" }}>
            처리 결과
          </h3>
          <Alert severity={result.failed.length ? "warning" : "success"}>
            ‘{result.status}’ 변경: 성공 {result.succeeded.length}건 · 실패 {result.failed.length}건.
            남은 선택 {selectedIds.length}건.
          </Alert>
          <p style={captionStyle}>요청 {result.request}에 보낸 항목: {result.requestedIds.join(", ")}</p>
          {result.failed.length > 0 && (
            <TableContainer label="실패한 항목">
              <Table size="sm">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
                    <TableHeaderCell scope="col">실패 사유</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.failed.map((item) => (
                    <TableRow key={item.id}>
                      <TableHeaderCell scope="row">{nameOf(item.id)} ({item.id})</TableHeaderCell>
                      <TableCell>{item.reason}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
          <Box display="flex" flexWrap="wrap" gap="var(--space-02)">
            {result.failed.length > 0 && (
              <Button loading={processing} onClick={() => void run(result.failed.map((item) => item.id), result.status, true)}>
                실패한 {result.failed.length}건 다시 처리
              </Button>
            )}
            <Button variant="outline" disabled={processing} onClick={finish}>선택 해제하고 목록으로</Button>
          </Box>
        </Box>
      )}

      <Dialog
        variant="divided"
        open={confirmOpen}
        // A running change cannot be dismissed; it closes when the result arrives.
        onOpenChange={(open) => { if (!open && !processing) setConfirmOpen(false); }}
      >
        <DialogTitle>상태 일괄 변경</DialogTitle>
        <DialogContent>
          <Box display="grid" gap="var(--space-04)">
            <Select label="변경할 상태" options={statusOptions} value={targetStatus} disabled={processing}
              popupStrategy="fixed" onValueChange={setTargetStatus} />
            <p style={{ margin: 0 }}>
              선택한 {selected.length}건 중 {targets.length}건을 ‘{targetStatus}’(으)로 변경합니다.
              다른 페이지와 현재 검색 결과 밖에서 선택한 항목도 포함합니다.
            </p>
            <div>
              <strong>처리 대상 {targets.length}건</strong>
              <ul aria-label="처리 대상" style={listStyle}>
                {targets.map((project) => <li key={project.id}>{project.name} ({project.id}) · {project.status}</li>)}
              </ul>
            </div>
            {excluded.length > 0 && (
              <div>
                <strong>제외 {excluded.length}건 · 이미 ‘{targetStatus}’ 상태</strong>
                <ul aria-label="제외 대상" style={listStyle}>
                  {excluded.map((project) => <li key={project.id}>{project.name} ({project.id})</li>)}
                </ul>
              </div>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button variant="outline" disabled={processing} onClick={() => setConfirmOpen(false)}>취소</Button>
          <Button loading={processing} disabled={!targets.length}
            onClick={() => void run(targets.map((project) => project.id), targetStatus)}>
            {targets.length}건 변경
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
