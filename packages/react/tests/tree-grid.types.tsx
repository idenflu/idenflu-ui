import * as React from "react";
import { TreeGrid, type DataGridColumn, type TreeGridChildRowsStatus, type TreeGridColumn, type TreeGridSort } from "../dist/index.js";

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
  <TreeGrid {...base} columns={columns} stickyFirstColumn maxHeight={320} />,
  <TreeGrid {...base} columns={columns} maxHeight="50vh" />,
  <TreeGrid<Unit> {...base} columns={shared} expanded={["a"]} onExpandedChange={(ids) => ids.map((id) => id.length)} />,
];
function Tasks() {
  // The setters of plain state fit the callbacks.
  const [selected, setSelected] = React.useState<string[]>([]);
  const [sort, setSort] = React.useState<TreeGridSort | null>({ columnId: "head", direction: "desc" });
  const [status] = React.useState<Record<string, TreeGridChildRowsStatus>>({});
  return (
    <TreeGrid
      {...base} columns={[{ ...columns[0], sortable: true, sortAccessor: (row) => row.id }]}
      selectionMode="multiple" selectedRowIds={selected} onSelectedRowIdsChange={setSelected} isRowSelectable={(row) => row.head > 0}
      sort={sort} onSortChange={setSort} getChildRowsStatus={(row) => status[row.id]} onLoadChildRows={(row: Unit) => row.id} classNames={{ statusRow: "state" }}
    />
  );
}
valid.push(<Tasks />);
valid.push(
  <TreeGrid {...base} columns={columns} query="운영" getSearchText={(row) => row.name} noResultsMessage={<b>없음</b>} />,
  <TreeGrid {...base} columns={columns} query={undefined} getSearchText={(row: Unit) => [row.name, String(row.head)]} />,
);
export const invalid = [
  // @ts-expect-error The pinned column is always the first one.
  <TreeGrid {...base} columns={columns} stickyFirstColumn="name" />,
  // @ts-expect-error A sort goes up or down. null is the order of the data.
  <TreeGrid {...base} columns={columns} sort={{ columnId: "head", direction: "none" }} />,
  // @ts-expect-error Rows are selected one by one or not at all.
  <TreeGrid {...base} columns={columns} selectionMode />,
  // @ts-expect-error The children of a row are found by getChildRows.
  <TreeGrid label="조직" rows={rows} getRowId={(row: Unit) => row.id} columns={columns} />,
  // @ts-expect-error Widths are pixels, so the table knows when to scroll.
  <TreeGrid {...base} columns={[{ id: "name", header: "조직", accessor: (row: Unit) => row.name, width: "50%" }]} />,
  // @ts-expect-error The app keeps the search text, so there is nothing to report.
  <TreeGrid {...base} columns={columns} query="운영" onQueryChange={() => {}} />,
  // @ts-expect-error Rows are searched by their texts.
  <TreeGrid {...base} columns={columns} query="8" getSearchText={(row: Unit) => row.head} />,
  // @ts-expect-error Rows are read, not edited.
  <TreeGrid {...base} columns={columns} onCellEdit={() => {}} />,
];
