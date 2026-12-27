import { TreeGrid, type TreeGridColumn } from "@idenflu/idf-ui-react";

interface Unit {
  id: string;
  name: string;
  /** 1월부터 6월까지의 처리 건수입니다. */
  monthly: number[];
  children?: Unit[];
}

const units: Unit[] = [
  {
    id: "hq", name: "본사", monthly: [1840, 1762, 1935, 2010, 1894, 2076],
    children: [
      { id: "hq-ops", name: "운영팀", monthly: [640, 612, 701, 733, 690, 748] },
      { id: "hq-dev", name: "개발팀", monthly: [480, 455, 502, 540, 498, 561] },
      { id: "hq-hr", name: "인사팀", monthly: [310, 298, 322, 317, 305, 334] },
      { id: "hq-finance", name: "재무팀", monthly: [410, 397, 410, 420, 401, 433] },
    ],
  },
  {
    id: "busan", name: "부산지사", monthly: [530, 548, 571, 560, 583, 602],
    children: [
      { id: "busan-ops", name: "운영팀", monthly: [265, 270, 288, 279, 291, 300] },
      { id: "busan-sales", name: "영업팀", monthly: [265, 278, 283, 281, 292, 302] },
    ],
  },
  { id: "audit", name: "감사실", monthly: [24, 19, 27, 22, 25, 21] },
];

const columns: TreeGridColumn<Unit>[] = [
  { id: "name", header: "조직", accessor: (row) => row.name, width: 160 },
  ...["1월", "2월", "3월", "4월", "5월", "6월"].map((month, index): TreeGridColumn<Unit> => ({
    id: `month-${index + 1}`, header: month, align: "end", width: 120,
    accessor: (row) => row.monthly[index],
    cell: (row) => `${row.monthly[index].toLocaleString("ko-KR")}건`,
  })),
];

export function StickyTreeGrid() {
  return (
    <TreeGrid
      label="조직별 월간 처리 건수"
      columns={columns}
      rows={units}
      getRowId={(row) => row.id}
      getChildRows={(row) => row.children}
      defaultExpanded={["hq", "busan"]}
      stickyFirstColumn
      maxHeight={280}
    />
  );
}
