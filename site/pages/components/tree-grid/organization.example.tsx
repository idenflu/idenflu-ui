import { Badge, TreeGrid, type TreeGridColumn } from "@idenflu/idf-ui-react";

interface Unit {
  id: string;
  name: string;
  members: number;
  requests: number;
  status: "정상" | "지연" | "점검";
  children?: Unit[];
}

// 운영팀이 두 곳에 있습니다. 이름이 같아도 id가 달라 펼침 상태와 포커스가 섞이지 않습니다.
const units: Unit[] = [
  {
    id: "hq", name: "본사", members: 128, requests: 1840, status: "정상",
    children: [
      {
        id: "hq-product", name: "제품본부", members: 74, requests: 1120, status: "지연",
        children: [
          { id: "hq-product-ops", name: "운영팀", members: 26, requests: 640, status: "지연" },
          { id: "hq-product-dev", name: "디지털 전환 및 고객 경험 플랫폼 개발팀", members: 48, requests: 480, status: "정상" },
        ],
      },
      {
        id: "hq-support", name: "경영지원본부", members: 54, requests: 720, status: "정상",
        children: [
          { id: "hq-support-hr", name: "인사팀", members: 21, requests: 310, status: "정상" },
          { id: "hq-support-finance", name: "재무팀", members: 33, requests: 410, status: "점검" },
        ],
      },
    ],
  },
  {
    id: "branch", name: "부산지사", members: 42, requests: 530, status: "정상",
    children: [{ id: "branch-ops", name: "운영팀", members: 18, requests: 265, status: "정상" }],
  },
  { id: "audit", name: "감사실", members: 6, requests: 24, status: "정상" },
];

const colors = { 정상: "success", 지연: "danger", 점검: "warning" } as const;

const columns: TreeGridColumn<Unit>[] = [
  { id: "name", header: "조직", accessor: (row) => row.name, width: 260 },
  { id: "members", header: "인원", accessor: (row) => row.members, align: "end", width: 96 },
  {
    id: "requests", header: "처리 요청", align: "end", width: 120,
    accessor: (row) => row.requests,
    cell: (row) => `${row.requests.toLocaleString("ko-KR")}건`,
  },
  {
    id: "status", header: "상태", width: 104,
    accessor: (row) => row.status,
    cell: (row) => <Badge color={colors[row.status]}>{row.status}</Badge>,
  },
];

export function OrganizationGrid() {
  return (
    <TreeGrid
      label="조직별 처리 현황"
      columns={columns}
      rows={units}
      getRowId={(row) => row.id}
      getChildRows={(row) => row.children}
      defaultExpanded={["hq", "hq-product"]}
    />
  );
}
