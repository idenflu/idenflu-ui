import { useState } from "react";
import { Box, Button, Caption, TreeGrid, type TreeGridColumn } from "@idenflu/idf-ui-react";

interface Cost {
  id: string;
  name: string;
  budget: number;
  spent: number;
  children?: Cost[];
}

const costs: Cost[] = [
  {
    id: "ops", name: "운영비", budget: 5200, spent: 4180,
    children: [
      { id: "ops-cloud", name: "클라우드", budget: 3200, spent: 2890 },
      { id: "ops-license", name: "라이선스", budget: 2000, spent: 1290 },
    ],
  },
  {
    id: "people", name: "인건비", budget: 8400, spent: 6300,
    children: [
      { id: "people-staff", name: "정규직", budget: 6900, spent: 5175 },
      { id: "people-partner", name: "협력사", budget: 1500, spent: 1125 },
    ],
  },
];
const branches = costs.filter((row) => row.children?.length).map((row) => row.id);

const won = (value: number) => `${value.toLocaleString("ko-KR")}만 원`;
const columns: TreeGridColumn<Cost>[] = [
  { id: "name", header: "항목", accessor: (row) => row.name, width: 200 },
  { id: "budget", header: "예산", accessor: (row) => row.budget, cell: (row) => won(row.budget), align: "end", width: 136 },
  { id: "spent", header: "집행", accessor: (row) => row.spent, cell: (row) => won(row.spent), align: "end", width: 136 },
];

export function ControlledTreeGrid() {
  const [expanded, setExpanded] = useState<string[]>(["people"]);
  const [reversed, setReversed] = useState(false);
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
        <Button size="sm" variant="outline" onClick={() => setExpanded(branches)}>모두 펼치기</Button>
        <Button size="sm" variant="outline" onClick={() => setExpanded([])}>모두 접기</Button>
        <Button size="sm" variant="outline" onClick={() => setReversed(!reversed)}>항목 순서 바꾸기</Button>
      </Box>
      <TreeGrid
        label="비용 집행"
        columns={columns}
        rows={reversed ? [...costs].reverse() : costs}
        getRowId={(row) => row.id}
        getChildRows={(row) => row.children}
        expanded={expanded}
        onExpandedChange={setExpanded}
      />
      <Caption role="status">펼친 행 ID: {expanded.join(", ") || "없음"}</Caption>
    </Box>
  );
}
