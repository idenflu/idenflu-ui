import * as React from "react";
import {
  Box, Caption, Chip, DataGrid, Progress, type DataGridColumn, type DataGridSort,
} from "@idenflu/idf-ui-react";
import {
  CheckCircleIcon, CircleDashedIcon, CircleDotIcon, PauseCircleIcon,
} from "@idenflu/idf-ui-react/icons";

export type Project = {
  id: string; name: string; team: string; owner: string | null;
  status: "준비 중" | "진행 중" | "검토 중" | "완료" | "보류";
  progress: number; budget: number; due: string;
};

const names = [
  "디자인 시스템 v2", "모바일 앱 온보딩", "관리자 대시보드", "브랜드 가이드 개편",
  "결제 경험 개선", "글로벌 서비스 — 다국어 콘텐츠와 지역별 접근성 가이드",
  "고객 피드백 분석", "파트너 포털", "알림 센터", "권한과 역할 관리",
  "프로젝트 아카이브", "컴포넌트 문서화", "검색 품질 개선", "파일 공유",
  "멤버 초대 흐름", "워크스페이스 설정", "고객 지원 센터", "리포트 자동화",
  "데이터 마이그레이션", "보안 설정", "접근성 점검", "사용량 분석",
  "연간 캠페인 운영", "팀 협업 도구",
];
const areas = ["계정", "주문", "배송", "정산", "청구", "인증", "예약", "구독", "콘텐츠", "활동 피드", "파트너 지원", "사용자 프로필"];
const works = ["흐름 개선", "기능 확장", "운영 정비", "품질 점검", "접근성 개선", "성능 최적화", "화면 개편", "운영 자동화"];
const projectNames = [...names, ...works.flatMap((work) => areas.map((area) => `${area} ${work}`))];
const teams = ["프로덕트 디자인", "플랫폼 개발", "서비스 기획", "브랜드 디자인"];
const owners = ["김민수", "이서연", "박지훈", "정수빈", null];
const statuses: Project["status"][] = ["진행 중", "준비 중", "검토 중", "완료", "보류"];

export const projects: Project[] = projectNames.map((name, index) => ({
  id: `PRJ-${String(index + 1).padStart(3, "0")}`,
  name,
  team: teams[index % teams.length],
  owner: owners[index % owners.length],
  status: statuses[index % statuses.length],
  progress: index % 5 === 3 ? 100 : (index * 13) % 100,
  budget: index === 0 ? 0 : (index + 1) * 175000,
  due: `2026-${index % 2 ? "12" : "11"}-${String((index % 26) + 3).padStart(2, "0")}`,
}));

const statusAppearance = {
  "준비 중": { color: "neutral", icon: <CircleDashedIcon /> },
  "진행 중": { color: "info", icon: <CircleDotIcon /> },
  "검토 중": { color: "info", icon: <CircleDotIcon /> },
  "완료": { color: "success", icon: <CheckCircleIcon /> },
  "보류": { color: "neutral", icon: <PauseCircleIcon /> },
} as const;
const money = new Intl.NumberFormat("ko-KR");

export const projectColumns: DataGridColumn<Project>[] = [
  // 표에서는 왼쪽에 고정하고, 카드에서는 제목으로 표시합니다.
  { id: "name", header: "프로젝트", accessor: (row) => row.name, width: 260, minWidth: 160, pinned: "start", filter: "text", card: "title",
    cell: (row) => (
      <Box display="grid" gap="var(--ids-space-01)">
        <strong style={{ fontWeight: "var(--ids-font-weight-medium)" }}>{row.name}</strong>
        <Caption as="small">{row.id}</Caption>
      </Box>
    ) },
  // 카드에는 표시하지 않지만 검색, 정렬, 필터에는 사용합니다.
  { id: "team", header: "담당 팀", accessor: (row) => row.team, width: 144, filter: "select",
    filterOptions: teams.map((value) => ({ value, label: value })), card: "hidden" },
  // card를 생략한 열은 카드에서 열 제목과 값으로 표시합니다.
  { id: "owner", header: "담당자", accessor: (row) => row.owner, width: 112, filter: "text",
    cell: (row) => row.owner ?? <span style={{ color: "var(--ids-text-secondary)" }}>미지정</span> },
  { id: "status", header: "상태", accessor: (row) => row.status, width: 120, filter: "select",
    filterOptions: statuses.map((value) => ({ value, label: value })), card: "aside",
    cell: (row) => <Chip color={statusAppearance[row.status].color}>{statusAppearance[row.status].icon}{row.status}</Chip> },
  { id: "progress", header: "진행률", accessor: (row) => row.progress, width: 134, align: "end", filter: "number", card: "hidden",
    cell: (row) => (
      <Box display="grid" gap="var(--ids-space-02)" style={{ fontVariantNumeric: "tabular-nums" }}>
        <span>{row.progress}%</span>
        <Progress value={row.progress} max={100} aria-label={`${row.name} 진행률`} />
      </Box>
    ) },
  { id: "budget", header: "예산", accessor: (row) => row.budget, width: 260, align: "end", filter: "number", filterGrouping: true, card: "hidden",
    cell: (row) => `${money.format(row.budget)}원` },
  { id: "due", header: "마감일", accessor: (row) => row.due, width: 128, filter: "text" },
];

export const initialSort: DataGridSort[] = [{ columnId: "name", direction: "asc" }];

// onSortChange는 그리드 밖에 정렬 조건을 표시하거나 저장할 때 연결합니다.
export function ProjectGrid({ onSortChange }: { onSortChange?: (sort: DataGridSort[]) => void }) {
  const [selected, setSelected] = React.useState<string[]>([]);
  const [sortModel, setSortModel] = React.useState(initialSort);

  return (
    <DataGrid
      label="프로젝트 데이터그리드"
      hideLabel
      rows={projects}
      columns={projectColumns}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.name}
      selectable
      selectedRowIds={selected}
      onSelectedRowIdsChange={setSelected}
      showSelectAllResults
      searchLabel="프로젝트 검색"
      defaultPageSize={5}
      pageSizeOptions={[5, 10, 20, 50, 100]}
      sortModel={sortModel}
      onSortModelChange={(sort) => {
        setSortModel(sort);
        onSortChange?.(sort);
      }}
      exportable
      exportFormats={["csv", "xlsx"]}
      exportFileName="idenflu-projects.csv"
      maxHeight={480}
      // 그리드가 480px보다 좁으면 카드로 표시합니다.
      cardBreakpoint={480}
    />
  );
}
