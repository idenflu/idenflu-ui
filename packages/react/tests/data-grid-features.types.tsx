import * as React from "react";
import { DataGrid, normalizeDataGridView, pinDataGridColumns, type DataGridCellSaveResult, type DataGridColumn, type DataGridEditorProps, type DataGridServerRequest, type DataGridViewSettings } from "../dist/index.js";

interface Order { id: string; status: string; due: string }
const rows: Order[] = [];
const columns: DataGridColumn<Order>[] = [
  { id: "id", header: "번호", accessor: row => row.id, pinned: "start", editor: "text" },
  { id: "status", header: "상태", accessor: row => row.status, editor: "select", editorOptions: row => [{ value: row.status, label: "현재" }] },
  { id: "due", header: "납기일", accessor: row => row.due, pinned: "end", editor: "date" },
  { id: "custom", header: "사용자 입력", accessor: () => "", editor: ({ value, onValueChange, readOnly, inputProps }: DataGridEditorProps, row) => <input {...inputProps} data-row={row.due} value={value} readOnly={readOnly} onChange={event => onValueChange(event.target.value)} /> },
];
// @ts-expect-error Only the two logical edges exist.
const left: DataGridColumn<Order> = { ...columns[0], pinned: "left" };
// @ts-expect-error An unknown editor name is refused.
const color: DataGridColumn<Order> = { ...columns[0], editor: "color" };

const view: DataGridViewSettings = normalizeDataGridView(JSON.parse("{}"), columns, { hiddenColumnIds: ["due"] });
const request: DataGridServerRequest = { query: "", filters: {}, sortModel: [], page: 1, pageSize: 10 };
const save = async (): Promise<DataGridCellSaveResult | void> => ({ error: "거절" });

export const grids = <>
  <DataGrid label="앱에서 제어" rows={rows} columns={pinDataGridColumns(columns, view.pinnedColumns)} getRowId={row => row.id}
    reorderable columnOrder={view.columnOrder} onColumnOrderChange={(order: string[]) => order} hiddenColumnIds={view.hiddenColumnIds} columnWidths={view.columnWidths} density={view.density} />
  <DataGrid label="서버" rows={rows} columns={columns} getRowId={row => row.id} server={{ request, rowCount: 0, onRequestChange: next => next.page }} onCellSave={save} />
  <DataGrid label="동기 편집" rows={rows} columns={columns} getRowId={row => row.id} onCellEdit={change => { const value: string = change.value; void value; }} />
  {/* @ts-expect-error A save reports its result with a promise. */}
  <DataGrid label="결과 없음" rows={rows} columns={columns} getRowId={row => row.id} onCellSave={() => {}} />
</>;
export const refused = [left, color];
