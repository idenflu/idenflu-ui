import * as React from "react";
import { clearDataGridStorage, type DataGridPersistKey } from "../dist/index.js";
import { DataGrid, normalizeDataGridView, pinDataGridColumns, type DataGridCellSaveResult, type DataGridColumn, type DataGridEditorProps, type DataGridNumberOptions, type DataGridServerRequest, type DataGridViewSettings } from "../dist/index.js";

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

interface Contract { id: string; project: { budget: number | null } }
const won: DataGridNumberOptions = { grouping: true, decimals: 0, suffix: "원", min: 0, max: "9007199254740993", step: 1000 };
const contractColumns: DataGridColumn<Contract>[] = [
  { id: "id", header: "번호", accessor: row => row.id, editable: true },
  { id: "budget", header: "예산", accessor: row => row.project.budget, editor: "number", numberOptions: won,
    valueFormatter: value => `${value}원`, valueParser: value => value.trim(),
    valueSetter: (row, value) => ({ ...row, project: { ...row.project, budget: value ? Number(value) : null } }) },
];
// @ts-expect-error The setter returns a whole row.
const partial: DataGridColumn<Contract> = { ...contractColumns[1], valueSetter: (_row, value) => ({ project: { budget: Number(value) } }) };
// @ts-expect-error The parser returns the text to save.
const numeric: DataGridColumn<Contract> = { ...contractColumns[1], valueParser: value => Number(value) };

export const contracts = <DataGrid label="계약" rows={[] as Contract[]} columns={contractColumns} getRowId={row => row.id}
  onCellEdit={({ row, nextRow }) => { const next: Contract = nextRow ?? row; void next; }}
  onCellSave={async ({ nextRow }) => { const next: Contract | undefined = nextRow; void next; }} />;
export const refusedValues = [partial, numeric];

const settings = ['columnWidths', 'columnOrder', 'hiddenColumnIds', 'pinnedColumns',
  'density', 'pageSize', 'sortModel', 'rowGrouping'] as const satisfies readonly DataGridPersistKey[];
export const resetSettings = (userId: string): void => clearDataGridStorage(`orders:${userId}`);
export const grids = <>
  <DataGrid label="발주" rows={rows} columns={columns} getRowId={row => row.id} storageKey="orders:1" persist={settings} />
  {/* @ts-expect-error Search text and records are never persistence options. */}
  <DataGrid label="비공개" rows={rows} columns={columns} getRowId={row => row.id} storageKey="orders:2" persist={['query', 'rows']} />
  {/* @ts-expect-error A group's expansion state is scoped to the current visit. */}
  <DataGrid label="그룹" rows={rows} columns={columns} getRowId={row => row.id} persist={['collapsedGroupIds']} />
  <DataGrid label="앱에서 제어" rows={rows} columns={pinDataGridColumns(columns, view.pinnedColumns)} getRowId={row => row.id}
    reorderable columnOrder={view.columnOrder} onColumnOrderChange={(order: string[]) => order} hiddenColumnIds={view.hiddenColumnIds} columnWidths={view.columnWidths} density={view.density} />
  <DataGrid label="서버" rows={rows} columns={columns} getRowId={row => row.id} server={{ request, rowCount: 0, onRequestChange: next => next.page }} onCellSave={save} />
  <DataGrid label="동기 편집" rows={rows} columns={columns} getRowId={row => row.id} onCellEdit={change => { const value: string = change.value; void value; }} />
  {/* @ts-expect-error A save reports its result with a promise. */}
  <DataGrid label="결과 없음" rows={rows} columns={columns} getRowId={row => row.id} onCellSave={() => {}} />
</>;
export const refused = [left, color];
