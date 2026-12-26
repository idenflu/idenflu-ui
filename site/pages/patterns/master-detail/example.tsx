import * as React from "react";
import {
  Alert,
  Box,
  Button,
  Caption,
  Chip,
  Heading,
  Progress,
  Segmented,
  Select,
  SelectableList,
  SelectableListItem,
  Spinner,
  Splitter,
  TextField,
} from "@idenflu/idf-ui-react";
import { sampleProjects, statusColor, type Project } from "../project-data";
import { useLatestRequest } from "../latest-request";

type ProjectDetail = { progress: number; description: string };
type Outcome = "success" | "slow" | "error";
type RequestLog = { id: number; name: string; state: "pending" | "applied" | "ignored" | "failed" };

const projectRows = sampleProjects.slice(0, 8);
const details: Record<string, ProjectDetail> = {
  "PRJ-001": { progress: 72, description: "공통 컴포넌트의 사용 규칙을 정리하고 제품 화면에 일관된 경험을 적용합니다." },
  "PRJ-002": { progress: 90, description: "새 사용자가 주요 기능을 이해하고 첫 작업을 완료할 수 있도록 진입 과정을 개선합니다." },
  "PRJ-003": { progress: 48, description: "파트너가 계약과 요청을 한곳에서 확인하고 필요한 자료를 공유하는 공간을 만듭니다." },
  "PRJ-004": { progress: 15, description: "다양한 매체에서 사용할 수 있도록 시각 원칙과 표현 예시를 정리합니다." },
  "PRJ-005": { progress: 100, description: "사용자 인터뷰와 문의를 분류하고 다음 분기의 개선 과제를 정리합니다." },
  "PRJ-006": { progress: 36, description: "파일을 공유하고 변경 이력을 쉽게 확인할 수 있도록 개선합니다." },
  "PRJ-007": { progress: 84, description: "키보드 탐색과 읽기 순서, 대비를 점검하고 공통 개선 사항을 반영합니다." },
  "PRJ-008": { progress: 12, description: "제품의 주요 가치를 전달할 콘텐츠와 캠페인 일정을 준비합니다." },
};

const outcomeOptions = [
  { value: "success", label: "정상" },
  { value: "slow", label: "느린 응답" },
  { value: "error", label: "실패" },
];
const requestStateText = {
  pending: "응답 대기",
  applied: "상세에 반영",
  ignored: "늦게 도착해 무시",
  failed: "실패",
};

const matches = (project: Project, query: string) =>
  `${project.name} ${project.id} ${project.owner}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

// Example server. Replace it with fetch(url, { signal }) for one project.
// This one answers even after the request was aborted, like a response already on its way.
function fetchDetail(id: string, outcome: Outcome) {
  return new Promise<ProjectDetail>((resolve, reject) => {
    window.setTimeout(() => {
      if (outcome === "error") reject(new Error("일시적인 오류"));
      else resolve(details[id]);
    }, outcome === "slow" ? 1500 : 400);
  });
}

export function MasterDetailDemo() {
  const [query, setQuery] = React.useState("");
  // Selection is the project ID, so it survives filtering, layout changes and new rows.
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const area = React.useRef<HTMLDivElement>(null);
  const [preferredLayout, setLayout] = React.useState("split");
  // null until the area is measured; the server and the first render use the stacked layout.
  const [measuredNarrow, setNarrow] = React.useState<boolean | null>(null);
  const narrow = measuredNarrow ?? true;
  const layout = narrow ? "stacked" : preferredLayout;
  const layoutOptions = [
    { value: "split", label: "좌우 분할", disabled: narrow },
    { value: "stacked", label: "상하 배치" },
  ];
  // Pick the layout before the first paint so the selected segment never
  // animates from stacked to split on a wide screen.
  React.useLayoutEffect(() => {
    const panel = area.current;
    if (!panel) return;
    setNarrow(panel.clientWidth < 600);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 600));
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);
  const [ratio, setRatio] = React.useState(40);
  const [outcome, setOutcome] = React.useState<Outcome>("success");
  const [requests, setRequests] = React.useState<RequestLog[]>([]);
  const requestId = React.useRef(0);
  const detailTitle = React.useRef<HTMLHeadingElement>(null);
  const titleId = React.useId();

  const visible = projectRows.filter((project) => matches(project, query));
  const selected = projectRows.find((project) => project.id === selectedId) ?? null;

  const track = (id: number, state: RequestLog["state"]) =>
    setRequests((list) => list.map((item) => (item.id === id ? { ...item, state } : item)));

  // The example response and the log belong to this demo. An app passes its API call directly.
  const requestDetail = async (project: Project, signal: AbortSignal) => {
    const id = ++requestId.current;
    setOutcome("success");
    setRequests((list) => [{ id, name: project.name, state: "pending" as const }, ...list].slice(0, 4));
    try {
      const data = await fetchDetail(project.id, outcome);
      track(id, signal.aborted ? "ignored" : "applied");
      return data;
    } catch (error) {
      track(id, signal.aborted ? "ignored" : "failed");
      throw error;
    }
  };
  // The detail loads on its own, for the latest selection only. The hook keeps the previous answer
  // while loading, which belongs to another project here, so it is shown only after success.
  const detail = useLatestRequest(requestDetail);
  const loaded = detail.status === "success" ? detail.data : undefined;

  const select = (project: Project) => {
    if (project.id === selectedId) return;
    setSelectedId(project.id);
    void detail.run(project);
  };
  const retry = () => {
    // The retry button leaves with the error, so reading continues from the detail title.
    detailTitle.current?.focus();
    detail.retry();
  };
  // A filter that hides the selected project also clears its detail and pending request.
  const changeQuery = (next: string) => {
    setQuery(next);
    if (selected && !matches(selected, next)) {
      setSelectedId(null);
      detail.clear();
    }
  };

  const statusText = !selected
    ? "선택한 프로젝트가 없습니다."
    : detail.status === "loading" ? `${selected.name} 상세 정보를 불러오는 중입니다.`
    : detail.status === "error" ? `${selected.name} 상세 정보를 불러오지 못했습니다.`
    : `${selected.name} 상세 정보를 표시합니다.`;

  const listPanel = (
    <Box display="grid" gridTemplateRows="auto minmax(0, 1fr)" gap="var(--ids-space-03)" minWidth={0} minHeight={0}
      height="100%" padding="var(--ids-space-03)">
      <TextField label="프로젝트 검색" type="search" autoComplete="off" placeholder="이름, ID, 담당자"
        value={query} onChange={(event) => changeQuery(event.target.value)} />
      <SelectableList aria-label="프로젝트 목록" maxHeight={layout === "stacked" ? 240 : undefined}
        fillHeight={layout === "split"}>
        {visible.map((project) => (
          <SelectableListItem key={project.id} aria-current={project.id === selectedId}
            onClick={() => select(project)}>
            <Box as="span" display="grid" minWidth={0} style={{ textAlign: "start" }}>
              <span>{project.name}</span>
              <small style={{ color: "var(--ids-text-secondary)" }}>{project.id} · {project.owner}</small>
            </Box>
            <Chip color={statusColor(project.status)}>{project.status}</Chip>
          </SelectableListItem>
        ))}
      </SelectableList>
      {!visible.length && <p role="status" style={{ margin: 0 }}>검색 결과가 없습니다.</p>}
    </Box>
  );

  const detailPanel = (
    <Box as="section" aria-label="프로젝트 상세" display="grid" gap="var(--ids-space-04)" minWidth={0}
      padding="var(--ids-space-04)" style={{ alignContent: "start" }} aria-busy={detail.status === "loading"}>
      {/* The only live message of the panel, so progress and results are announced once. */}
      <Caption as="p" role="status">{statusText}</Caption>
      {!selected ? (
        <p style={{ margin: 0 }}>목록에서 프로젝트를 선택하면 상세 정보가 여기에 표시됩니다.</p>
      ) : <>
        <header>
          <small style={{ color: "var(--ids-text-secondary)" }}>{selected.id} · {selected.team}</small>
          <Heading as="h3" size="sm" ref={detailTitle} id={titleId} tabIndex={-1}>
            {selected.name}
          </Heading>
        </header>
        {detail.status === "loading" && <div aria-hidden="true"><Spinner /></div>}
        {detail.status === "error" && (
          <Alert severity="danger" action={<Button size="sm" variant="outline" onClick={retry}>다시 시도</Button>}>
            이 프로젝트만 다시 조회하거나 목록에서 다른 프로젝트를 고르세요.
          </Alert>
        )}
        {loaded && (
          <Box as="dl" display="grid" gridTemplateColumns="max-content minmax(0, 1fr)" gap="var(--ids-space-03) var(--ids-space-05)"
            margin={0} aria-labelledby={titleId}>
            <dt>상태</dt>
            <dd style={{ margin: 0 }}><Chip color={statusColor(selected.status)}>{selected.status}</Chip></dd>
            <dt>담당자</dt>
            <dd style={{ margin: 0 }}>{selected.owner}</dd>
            <dt>마감일</dt>
            <dd style={{ margin: 0 }}>{selected.due}</dd>
            <dt>진행률</dt>
            <dd style={{ margin: 0 }}>
              <Box display="flex" alignItems="center" gap="var(--ids-space-02)">
                <Progress value={loaded.progress} max={100} aria-label={`${selected.name} 진행률`} />
                <span>{loaded.progress}%</span>
              </Box>
            </dd>
            <dt>설명</dt>
            <dd style={{ margin: 0, overflowWrap: "anywhere" }}>{loaded.description}</dd>
          </Box>
        )}
      </>}
    </Box>
  );

  return (
    <Box display="grid" gap="var(--ids-space-04)" minWidth={0} color="var(--ids-text)">
      <Box display="flex" flexWrap="wrap" alignItems="flex-end" gap="var(--ids-space-03)"
        padding="var(--ids-space-03)" border="1px dashed var(--ids-border)" borderRadius="var(--ids-control-radius)">
        <Box width="min(100%, 14rem)">
          <Select label="다음 상세 응답" options={outcomeOptions} value={outcome}
            onValueChange={(value) => setOutcome(value as Outcome)} />
        </Box>
        <Caption as="p" style={{ flex: "1 1 14rem" }}>
          예제 제어입니다. 선택한 응답은 다음 상세 조회 한 번에만 씁니다.
        </Caption>
      </Box>

      {/* The first measurement mounts new buttons before paint, so they do not fade from the disabled
          colors of the unmeasured render. The key then stays, so later changes keep focus and motion. */}
      <Segmented key={measuredNarrow === null ? "unmeasured" : "measured"} label="배치" options={layoutOptions} value={layout} onValueChange={setLayout} />

      <Box ref={area} border="1px solid var(--ids-border)" borderRadius="var(--ids-control-radius)" minWidth={0}>
        {layout === "split" ? (
          // ArrowLeft and ArrowRight on the handle change the ratio, Home and End jump to
          // the limits and Enter restores the initial width.
          <Box display="grid" gridTemplateRows="minmax(0, 1fr)" height="28rem">
            <Splitter label="목록 너비" value={ratio} defaultValue={40} min={25} max={65} step={5}
              onValueChange={setRatio} start={listPanel} end={detailPanel} />
          </Box>
        ) : (
          // The list comes first in both layouts, so reading and Tab order stay the same.
          <Box display="grid">
            <Box style={{ borderBottom: "1px solid var(--ids-border)" }}>{listPanel}</Box>
            {detailPanel}
          </Box>
        )}
      </Box>

      <Box display="grid" gap="var(--ids-space-02)">
        <Caption as="p">상세 요청 기록 (최근 4건)</Caption>
        <Box as="ul" aria-label="상세 요청 기록" display="grid" gap="var(--ids-space-01)" margin={0} padding={0}
          style={{ listStyle: "none" }}>
          {requests.length ? requests.map((request) => (
            <li key={request.id}>요청 {request.id} · {request.name} — {requestStateText[request.state]}</li>
          )) : <li>아직 보낸 요청이 없습니다.</li>}
        </Box>
      </Box>

      <Caption as="p">
        영역이 600px보다 좁으면 목록 아래에 상세가 표시됩니다. 두 배치 모두 목록 다음에 상세가 놓여 읽는 순서와 Tab 순서가 같습니다.
      </Caption>
    </Box>
  );
}
