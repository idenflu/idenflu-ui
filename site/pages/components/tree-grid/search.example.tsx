import { useState } from "react";
import { Box, Caption, TextField, TreeGrid, type TreeGridColumn } from "@idenflu/idf-ui-react";

interface Unit {
  id: string;
  name: string;
  lead: string;
  members: number;
  children?: Unit[];
}

// 운영팀은 세 곳에 있습니다. 검색하면 각 팀이 속한 본부까지 함께 표시합니다.
const units: Unit[] = [
  {
    id: "hq", name: "본사", lead: "김하늘", members: 128,
    children: [
      {
        id: "hq-product", name: "제품본부", lead: "이도윤", members: 74,
        children: [
          { id: "hq-product-ops", name: "운영팀", lead: "박서연", members: 26 },
          { id: "hq-product-dev", name: "개발팀", lead: "최유진", members: 48 },
        ],
      },
      {
        id: "hq-support", name: "경영지원본부", lead: "정민준", members: 54,
        children: [
          { id: "hq-support-ops", name: "운영팀", lead: "강지우", members: 21 },
          { id: "hq-support-hr", name: "인사팀", lead: "윤서아", members: 33 },
        ],
      },
    ],
  },
  {
    id: "busan", name: "부산지사", lead: "한지민", members: 42,
    children: [
      { id: "busan-ops", name: "운영팀", lead: "오세훈", members: 18 },
      { id: "busan-sales", name: "영업팀", lead: "신예은", members: 24 },
    ],
  },
  { id: "audit", name: "감사실", lead: "문태오", members: 6 },
];

const columns: TreeGridColumn<Unit>[] = [
  { id: "name", header: "조직", accessor: (row) => row.name, width: 240, sortable: true },
  { id: "lead", header: "책임자", accessor: (row) => row.lead, width: 112 },
  { id: "members", header: "인원", accessor: (row) => row.members, align: "end", width: 96, sortable: true },
];

export function SearchTreeGrid() {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string[]>(["hq"]);
  const [selected, setSelected] = useState<string[]>(["busan-sales"]);
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <TextField
        label="조직 검색"
        type="search"
        placeholder="조직이나 책임자"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <TreeGrid
        label="조직과 책임자"
        columns={columns}
        rows={units}
        getRowId={(row) => row.id}
        getChildRows={(row) => row.children}
        query={query}
        getSearchText={(row) => [row.name, row.lead]}
        expanded={expanded}
        onExpandedChange={setExpanded}
        selectionMode="multiple"
        selectedRowIds={selected}
        onSelectedRowIdsChange={setSelected}
      />
      <Caption role="status">펼친 행 ID: {expanded.join(", ") || "없음"} · 선택 {selected.length}개</Caption>
    </Box>
  );
}
