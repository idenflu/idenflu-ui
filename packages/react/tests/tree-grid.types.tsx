import * as React from "react";
import { TreeGrid, type DataGridColumn, type TreeGridColumn } from "../dist/index.js";

interface Unit { id: string; name: string; head: number; teams?: Unit[] }
const rows: Unit[] = [];
const columns: TreeGridColumn<Unit>[] = [
  { id: "name", header: "조직", accessor: (row) => row.name, width: 280 },
  { id: "head", header: "인원", accessor: (row) => row.head, align: "end", cell: (row) => <b>{row.head}</b> },
];
const shared: Pick<DataGridColumn<Unit>, "id" | "header" | "accessor" | "cell" | "align">[] = columns;
const ref = React.createRef<HTMLDivElement>();
const base = { label: "조직", rows, getRowId: (row: Unit) => row.id, getChildRows: (row: Unit) => row.teams };

export const valid = [
  <TreeGrid ref={ref} {...base} columns={columns} data-testid="grid" defaultExpanded={["a"]} />,
  <TreeGrid<Unit> {...base} columns={shared} expanded={["a"]} onExpandedChange={(ids) => ids.map((id) => id.length)} />,
];
export const invalid = [
  // @ts-expect-error The children of a row are found by getChildRows.
  <TreeGrid label="조직" rows={rows} getRowId={(row: Unit) => row.id} columns={columns} />,
  // @ts-expect-error Widths are pixels, so the table knows when to scroll.
  <TreeGrid {...base} columns={[{ id: "name", header: "조직", accessor: (row: Unit) => row.name, width: "50%" }]} />,
  // @ts-expect-error Rows are read, not edited.
  <TreeGrid {...base} columns={columns} onCellEdit={() => {}} />,
];
