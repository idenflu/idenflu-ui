import * as React from "react";
import {
  Box,
  TreeGrid,
  type TreeGridChildRowsStatus,
  type TreeGridColumn,
  type TreeGridProps,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

type Unit = { id: string; name: string; members: number; tickets: number; children?: Unit[] };

export type TreeGridPlaygroundValues = {
  /** lazy requests the rows of a branch when it opens. The first request of one branch fails. */
  data: "tree" | "lazy" | "empty";
  selectionMode: NonNullable<TreeGridProps<Unit>["selectionMode"]>;
  size: NonNullable<TreeGridProps<Unit>["size"]>;
  showColumnDividers: boolean;
  stickyFirstColumn: boolean;
  maxHeight: "none" | "160";
  /** Set on every column; the grid itself has no such prop. */
  sortable: boolean;
};

// The public defaults of TreeGrid.
export const treeGridPlaygroundDefaults: TreeGridPlaygroundValues = {
  data: "tree",
  selectionMode: "none",
  size: "md",
  showColumnDividers: false,
  stickyFirstColumn: false,
  maxHeight: "none",
  sortable: false,
};

export const treeGridPlaygroundControls: readonly PlaygroundControl<TreeGridPlaygroundValues>[] = [
  {
    name: "data",
    label: "하위 행",
    options: [
      { value: "tree", label: "함께 전달" },
      { value: "lazy", label: "펼칠 때 요청" },
      { value: "empty", label: "빈 목록" },
    ],
  },
  { name: "selectionMode", options: [{ value: "none" }, { value: "single" }, { value: "multiple" }] },
  { name: "size", options: sizes.map((value) => ({ value })) },
  { name: "showColumnDividers" },
  { name: "stickyFirstColumn" },
  { name: "maxHeight", options: [{ value: "none", label: "제한 없음" }, { value: "160", label: "160px" }] },
  { name: "sortable", label: "열 정렬 허용" },
];

export function treeGridPlaygroundProps(values: TreeGridPlaygroundValues) {
  return {
    selectionMode: values.selectionMode === treeGridPlaygroundDefaults.selectionMode ? undefined : values.selectionMode,
    size: values.size === treeGridPlaygroundDefaults.size ? undefined : values.size,
    showColumnDividers: values.showColumnDividers || undefined,
    stickyFirstColumn: values.stickyFirstColumn || undefined,
    maxHeight: values.maxHeight === "none" ? undefined : Number(values.maxHeight),
  };
}

// The copied code writes the same rows and columns.
const units: Unit[] = [
  {
    id: "hq", name: "본사", members: 128, tickets: 42,
    children: [
      { id: "hq-dev", name: "개발팀", members: 74, tickets: 31 },
      { id: "hq-ops", name: "운영팀", members: 54, tickets: 11 },
    ],
  },
  {
    id: "busan", name: "부산지사", members: 42, tickets: 18,
    children: [
      { id: "busan-sales", name: "영업팀", members: 24, tickets: 6 },
      { id: "busan-ops", name: "운영팀", members: 18, tickets: 12 },
    ],
  },
  { id: "audit", name: "감사실", members: 6, tickets: 0 },
];
const columns = [
  { id: "name", header: "조직", accessor: (row: Unit) => row.name, width: 160 },
  { id: "members", header: "인원", accessor: (row: Unit) => row.members, align: "end", width: 80 },
  { id: "tickets", header: "미처리", accessor: (row: Unit) => row.tickets, align: "end", width: 80 },
] satisfies TreeGridColumn<Unit>[];
const sortableColumns: TreeGridColumn<Unit>[] = columns.map((column) => ({ ...column, sortable: true }));

function TreeGridState({ values }: { values: TreeGridPlaygroundValues }) {
  const [selected, setSelected] = React.useState<string[]>([]);
  const [status, setStatus] = React.useState<Record<string, TreeGridChildRowsStatus>>({});
  const load = (row: Unit) => {
    const next = row.id === "busan" && status[row.id] !== "error" ? "error" : "loaded";
    setStatus((current) => ({ ...current, [row.id]: "loading" }));
    window.setTimeout(() => setStatus((current) => ({ ...current, [row.id]: next })), 800);
  };
  const selectable = values.selectionMode !== "none";
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" minWidth={0}>
      <TreeGrid
        label="조직별 문의 처리"
        {...treeGridPlaygroundProps(values)}
        columns={values.sortable ? sortableColumns : columns}
        rows={values.data === "empty" ? [] : units}
        getRowId={(row) => row.id}
        {...(values.data === "lazy"
          ? {
              getChildRows: (row: Unit) => (status[row.id] === "loaded" ? row.children : undefined),
              getChildRowsStatus: (row: Unit) => (row.children ? status[row.id] ?? "idle" : undefined),
              onLoadChildRows: load,
            }
          : { getChildRows: (row: Unit) => row.children, defaultExpanded: ["hq"] })}
        {...(selectable && { selectedRowIds: selected, onSelectedRowIdsChange: setSelected })}
      />
      {selectable && <span role="status">선택한 조직 {selected.length}개</span>}
    </Box>
  );
}

/** The preview. treeGridPlaygroundCode writes the same component for the same values. */
export function TreeGridPlaygroundExample({ values }: { values: TreeGridPlaygroundValues }) {
  // Other data or another way of selecting starts over; the look keeps what is open and selected.
  return <TreeGridState key={`${values.data}-${values.selectionMode}`} values={values} />;
}

const unitCode = ({ children, ...unit }: Unit, indent: string): string[] => {
  const fields = `id: '${unit.id}', name: '${unit.name}', members: ${unit.members}, tickets: ${unit.tickets}`;
  if (!children) return [`${indent}{ ${fields} },`];
  return [
    `${indent}{`,
    `${indent}  ${fields},`,
    `${indent}  children: [`,
    ...children.flatMap((child) => unitCode(child, `${indent}    `)),
    `${indent}  ],`,
    `${indent}},`,
  ];
};

// Lines are kept apart so the generator is not read as one copied module of this page.
export function treeGridPlaygroundCode(values: TreeGridPlaygroundValues) {
  const selectable = values.selectionMode !== "none", lazy = values.data === "lazy";
  return [
    ...(selectable || lazy ? ["import { useState } from 'react';"] : []),
    `import { Box, TreeGrid, ${lazy ? "type TreeGridChildRowsStatus, " : ""}type TreeGridColumn } from '@idenflu/idf-ui-react';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "type Unit = { id: string; name: string; members: number; tickets: number; children?: Unit[] };",
    "",
    ...(values.data === "empty" ? ["const units: Unit[] = [];"] : ["const units: Unit[] = [", ...units.flatMap((unit) => unitCode(unit, "  ")), "];"]),
    "",
    "const columns: TreeGridColumn<Unit>[] = [",
    ...columns.map((column) => {
      const align = "align" in column ? `, align: '${column.align}'` : "";
      return `  { id: '${column.id}', header: '${column.header}', accessor: (row) => row.${column.id}${align}, width: ${column.width}${values.sortable ? ", sortable: true" : ""} },`;
    }),
    "];",
    "",
    "export function TreeGridExample() {",
    ...(selectable ? ["  const [selected, setSelected] = useState<string[]>([]);"] : []),
    ...(lazy
      ? [
          "  const [status, setStatus] = useState<Record<string, TreeGridChildRowsStatus>>({});",
          "  // 서버 요청을 대신합니다. 부산지사의 첫 요청은 실패하고 다시 시도하면 성공합니다.",
          "  const load = (row: Unit) => {",
          "    const next = row.id === 'busan' && status[row.id] !== 'error' ? 'error' : 'loaded';",
          "    setStatus((current) => ({ ...current, [row.id]: 'loading' }));",
          "    window.setTimeout(() => setStatus((current) => ({ ...current, [row.id]: next })), 800);",
          "  };",
        ]
      : []),
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" minWidth={0}>',
    "      <TreeGrid",
    `        label="조직별 문의 처리"${jsxAttributes(treeGridPlaygroundProps(values))}`,
    "        columns={columns}",
    "        rows={units}",
    "        getRowId={(row) => row.id}",
    ...(lazy
      ? [
          "        getChildRows={(row) => (status[row.id] === 'loaded' ? row.children : undefined)}",
          "        getChildRowsStatus={(row) => (row.children ? status[row.id] ?? 'idle' : undefined)}",
          "        onLoadChildRows={load}",
        ]
      : ["        getChildRows={(row) => row.children}", "        defaultExpanded={['hq']}"]),
    ...(selectable ? ["        selectedRowIds={selected}", "        onSelectedRowIdsChange={setSelected}"] : []),
    "      />",
    ...(selectable ? ['      <span role="status">선택한 조직 {selected.length}개</span>'] : []),
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function TreeGridPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="tree-grid-playground"
      numbered={false}
      title="조합 편집기"
      description="행 선택과 크기, 열 구분선, 고정, 정렬을 바꿉니다. 첫 열 고정은 미리보기 폭을 줄이면 확인할 수 있습니다. 하위 행을 ‘펼칠 때 요청’으로 두고 부산지사를 펼치면 처음에 실패하므로, 실패 안내와 다시 시도까지 확인할 수 있습니다. 열 정렬 허용은 모든 열의 sortable을 바꿉니다."
    >
      <PropsPlayground
        label="TreeGrid"
        minPreviewWidth={224}
        controls={treeGridPlaygroundControls}
        defaults={treeGridPlaygroundDefaults}
        code={treeGridPlaygroundCode}
      >
        {(values) => <TreeGridPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
