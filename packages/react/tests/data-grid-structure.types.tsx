import * as React from "react";
import { DataGrid, type DataGridAggregate, type DataGridAggregateContext, type DataGridColumn, type DataGridColumnGroup, type DataGridColumnMenuItem, type DataGridColumnVirtualizationOptions, type DataGridRowGroup, type DataGridRowGrouping, type DataGridRowGroupValues, type DataGridSummaryRow } from "../dist/index.js";

interface Sale { id: string; teamId: string; team: string; amount: number | null; subtotal?: boolean }
const columns: DataGridColumn<Sale>[] = [
  { id: "team", header: "부서", accessor: row => row.team, rowSpan: (previous, row) => previous.teamId === row.teamId, colSpan: (row, columnIds: readonly string[]) => row.subtotal && columnIds[1] === "client" ? 2 : 1 },
  { id: "client", header: "거래처", accessor: row => row.id, rowSpan: true, colSpan: 1, columnMenu: false },
  { id: "amount", header: "금액", accessor: row => row.amount, columnMenu: ["sort", "pin"] },
];
// @ts-expect-error A rule returns the number of columns.
const words: DataGridColumn<Sale> = { ...columns[0], colSpan: () => "2" };
// @ts-expect-error An unknown action is refused.
const unknownItem: DataGridColumn<Sale> = { ...columns[0], columnMenu: ["group"] };

const groups: DataGridColumnGroup[] = [{ id: "year", header: "2026년", align: "start", children: ["team", { id: "q1", header: "1분기", children: ["amount"] }] }];
// @ts-expect-error A group needs a title.
const untitled: DataGridColumnGroup = { id: "none", children: [] };

const largest: DataGridAggregate<Sale> = ({ values, rows, columnId }: DataGridAggregateContext<Sale>) => <b title={columnId}>{Math.max(...values)} / {rows.length}</b>;
const summaryRows: DataGridSummaryRow<Sale>[] = [
  { id: "sum", label: "합계", aggregates: { amount: "sum", client: "count" } },
  { id: "all", scope: "selected", aggregates: { amount: largest }, values: { amount: <b>1</b> } },
];
// @ts-expect-error Only three scopes exist.
const wrongScope: DataGridSummaryRow<Sale> = { id: "sum", scope: "server" };
// @ts-expect-error An unknown calculation is refused.
const median: DataGridAggregate<Sale> = "median";

const grouping: DataGridRowGrouping<Sale> = {
  columnIds: ["team"], getGroupKey: (row, columnId) => columnId === "team" ? row.teamId : null, getGroupLabel: row => row.team, aggregates: { amount: "average" },
  getGroupValues: (group: DataGridRowGroup<Sale>): DataGridRowGroupValues | undefined => group.keys.length > 1 ? { count: group.rows.length, values: { amount: "10" } } : undefined,
};
const items: readonly DataGridColumnMenuItem[] = ["sort", "filter", "pin", "hide", "width"];
const overscan: DataGridColumnVirtualizationOptions = { overscan: 2 };

export const grids = <>
  <DataGrid label="정산" rows={[] as Sale[]} columns={columns} getRowId={row => row.id} columnGroups={groups} summaryRows={summaryRows} stickySummary
    rowGrouping={grouping} collapsedGroupIds={[]} onCollapsedGroupIdsChange={(ids: string[]) => ids}
    columnMenu={items} pinnedColumns={{ team: "start" }} onPinnedColumnsChange={(pins: Record<string, "start" | "end">) => pins} virtualizedColumns={overscan} />
  <DataGrid label="기본" rows={[] as Sale[]} columns={columns} getRowId={row => row.id} columnMenu virtualizedColumns defaultCollapsedGroupIds={["[\"a\"]"]} />
  {/* @ts-expect-error Only the two logical edges exist. */}
  <DataGrid label="잘못된 고정" rows={[] as Sale[]} columns={columns} getRowId={row => row.id} pinnedColumns={{ team: "left" }} />
</>;
export const refused = [words, unknownItem, untitled, wrongScope, median];
