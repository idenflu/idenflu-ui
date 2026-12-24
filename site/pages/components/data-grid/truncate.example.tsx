import { DataGrid, type DataGridColumn } from "@idenflu/idf-ui-react";

type Inspection = { id: string; equipment: string; memo: string; inspector: string };

const rows: Inspection[] = [
  { id: "I-01", equipment: "급수 펌프", inspector: "김민수",
    memo: "진동이 커져 베어링과 커플링을 함께 점검했습니다. 다음 정기 점검에서 베어링을 교체합니다." },
  { id: "I-02", equipment: "공조기", inspector: "이서연", memo: "이상 없음" },
  { id: "I-03", equipment: "비상 발전기", inspector: "박지훈",
    memo: "시동은 정상이며 연료가 절반 남았습니다. 이번 주 안에 연료를 채우고 다시 확인합니다." },
];

const columns: DataGridColumn<Inspection>[] = [
  { id: "equipment", header: "설비", accessor: (row) => row.equipment, width: 160 },
  { id: "memo", header: "점검 내용", accessor: (row) => row.memo, flex: 1, minWidth: 200, truncate: true },
  { id: "inspector", header: "점검자", accessor: (row) => row.inspector, width: 120 },
];

export function InspectionGrid() {
  return (
    <DataGrid
      label="설비 점검"
      rows={rows}
      columns={columns}
      getRowId={(row) => row.id}
      searchable={false}
      pagination={false}
    />
  );
}
