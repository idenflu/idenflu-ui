import { useState } from "react";
import { Box, Button, Caption, Link, Segmented, TreeGrid, type TreeGridColumn } from "@idenflu/idf-ui-react";

interface Unit {
  id: string;
  name: string;
  members: number;
  manager: string;
  /** 폐지한 부서는 조회만 하고 선택할 수 없습니다. */
  closed?: boolean;
  children?: Unit[];
}

const units: Unit[] = [
  {
    id: "hq", name: "본사", members: 128, manager: "김서연",
    children: [
      { id: "hq-dev", name: "개발팀", members: 48, manager: "박지훈" },
      { id: "hq-ops", name: "운영팀", members: 26, manager: "이도윤" },
      { id: "hq-print", name: "출력실", members: 0, manager: "공석", closed: true },
    ],
  },
  {
    id: "branch", name: "부산지사", members: 42, manager: "최하린",
    children: [
      { id: "branch-ops", name: "운영팀", members: 18, manager: "정민준" },
      { id: "branch-sales", name: "영업팀", members: 24, manager: "한지우" },
    ],
  },
];
const names = new Map(units.flatMap((unit) => [[unit.id, unit.name] as const, ...(unit.children ?? []).map((team) => [team.id, `${unit.name} ${team.name}`] as const)]));

const columns: TreeGridColumn<Unit>[] = [
  { id: "name", header: "조직", accessor: (row) => row.name, cell: (row) => (row.closed ? `${row.name} (폐지)` : row.name), width: 240 },
  { id: "members", header: "인원", accessor: (row) => row.members, align: "end", width: 88 },
  // 링크를 눌러도 행은 선택되지 않습니다.
  { id: "manager", header: "담당자", accessor: (row) => row.manager, cell: (row) => (row.closed ? row.manager : <Link href="#/components/tree-grid?section=tree-grid-selection-title">{row.manager}</Link>), width: 120 },
];

export function SelectableTreeGrid() {
  const [mode, setMode] = useState<"multiple" | "single">("multiple");
  const [selected, setSelected] = useState<string[]>(["hq-ops"]);
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
        <Segmented
          label="선택 방식"
          size="sm"
          options={[{ value: "multiple", label: "여러 행" }, { value: "single", label: "한 행" }]}
          value={mode}
          onValueChange={(next) => {
            setMode(next as typeof mode);
            // 한 행만 고르는 방식에서는 처음 고른 행만 남깁니다.
            if (next === "single") setSelected(selected.slice(0, 1));
          }}
        />
        <Button size="sm" variant="outline" onClick={() => setSelected([])}>선택 해제</Button>
      </Box>
      <TreeGrid
        label="알림을 받을 조직"
        columns={columns}
        rows={units}
        getRowId={(row) => row.id}
        getChildRows={(row) => row.children}
        defaultExpanded={["hq", "branch"]}
        selectionMode={mode}
        selectedRowIds={selected}
        onSelectedRowIdsChange={setSelected}
        isRowSelectable={(row) => !row.closed}
      />
      <Caption role="status">{selected.length}개 선택{selected.length > 0 && `: ${selected.map((id) => names.get(id)).join(", ")}`}</Caption>
    </Box>
  );
}
