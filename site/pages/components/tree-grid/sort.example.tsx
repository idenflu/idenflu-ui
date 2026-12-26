import { useState } from "react";
import { Box, Button, Caption, TreeGrid, type TreeGridColumn, type TreeGridSort } from "@idenflu/idf-ui-react";

interface Budget {
  id: string;
  name: string;
  members: number;
  /** 아직 배정하지 않은 예산은 null입니다. */
  budget: number | null;
  children?: Budget[];
}

const budgets: Budget[] = [
  {
    id: "hq", name: "본사", members: 74, budget: 8400,
    children: [
      { id: "hq-ops", name: "운영팀", members: 26, budget: 3200 },
      { id: "hq-dev", name: "개발팀", members: 30, budget: 5200 },
      { id: "hq-hr", name: "인사팀", members: 9, budget: null },
      { id: "hq-law", name: "법무팀", members: 9, budget: 0 },
    ],
  },
  {
    id: "branch", name: "부산지사", members: 42, budget: 2900,
    children: [
      { id: "branch-sales", name: "영업팀", members: 24, budget: 1700 },
      { id: "branch-ops", name: "운영팀", members: 18, budget: 1200 },
    ],
  },
];

const columns: TreeGridColumn<Budget>[] = [
  { id: "name", header: "조직", accessor: (row) => row.name, sortable: true, width: 200 },
  { id: "members", header: "인원", accessor: (row) => row.members, align: "end", sortable: true, width: 104 },
  {
    id: "budget", header: "예산", align: "end", sortable: true, width: 144,
    accessor: (row) => row.budget,
    cell: (row) => (row.budget === null ? "미배정" : `${row.budget.toLocaleString("ko-KR")}만 원`),
  },
];

export function SortedTreeGrid() {
  const [sort, setSort] = useState<TreeGridSort | null>({ columnId: "budget", direction: "desc" });
  const column = columns.find(({ id }) => id === sort?.columnId);
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
        <Button size="sm" variant="outline" onClick={() => setSort(null)}>원래 순서로</Button>
        <Caption role="status">{sort && column ? `${column.header} ${sort.direction === "asc" ? "오름차순" : "내림차순"}` : "전달한 순서"}</Caption>
      </Box>
      <TreeGrid
        label="조직별 인원과 예산"
        columns={columns}
        rows={budgets}
        getRowId={(row) => row.id}
        getChildRows={(row) => row.children}
        defaultExpanded={["hq"]}
        sort={sort}
        onSortChange={setSort}
      />
    </Box>
  );
}
