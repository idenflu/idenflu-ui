import { Chip, DataGrid, type DataGridColumn } from "@idenflu/idf-ui-react";

type Request = { id: string; title: string; stage: string; priority: string | null };

const stages = ["접수", "검토 중", "승인", "반려"];
const priorities = ["높음", "보통", "낮음"];

const rows: Request[] = [
  { id: "R-101", title: "노트북 교체", stage: "승인", priority: "보통" },
  { id: "R-102", title: "모니터 추가", stage: "접수", priority: "낮음" },
  { id: "R-103", title: "서버 증설", stage: "검토 중", priority: "높음" },
  { id: "R-104", title: "회의실 의자", stage: "접수", priority: null },
  { id: "R-105", title: "보안 장비", stage: "반려", priority: "높음" },
];

const columns: DataGridColumn<Request>[] = [
  { id: "title", header: "요청", accessor: (row) => row.title, flex: 1, minWidth: 160 },
  { id: "stage", header: "단계", accessor: (row) => row.stage, width: 140,
    cell: (row) => <Chip>{row.stage}</Chip>,
    // 가나다순이 아니라 처리 순서대로 정렬합니다.
    sortAccessor: (row) => stages.indexOf(row.stage) },
  { id: "priority", header: "우선순위", accessor: (row) => row.priority, width: 140,
    // 정하지 않은 우선순위는 null을 반환해 항상 마지막에 둡니다.
    sortAccessor: (row) => row.priority && priorities.indexOf(row.priority) },
];

export function RequestGrid() {
  return (
    <DataGrid
      label="구매 요청"
      rows={rows}
      columns={columns}
      getRowId={(row) => row.id}
      defaultSort={{ columnId: "stage", direction: "asc" }}
      searchable={false}
      pagination={false}
    />
  );
}
