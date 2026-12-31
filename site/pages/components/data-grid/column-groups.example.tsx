import { DataGrid, type DataGridColumn, type DataGridColumnGroup } from '@idenflu/idf-ui-react';

type Plan = { id: string; department: string; planCount: number; planAmount: number; actualCount: number; actualAmount: number };

const rows: Plan[] = [
  { id: 'sales', department: '영업부', planCount: 120, planAmount: 24000000, actualCount: 134, actualAmount: 26800000 },
  { id: 'development', department: '개발부', planCount: 40, planAmount: 16000000, actualCount: 38, actualAmount: 15200000 },
  { id: 'quality', department: '품질부', planCount: 60, planAmount: 9000000, actualCount: 57, actualAmount: 8550000 },
];
const won = { grouping: true, suffix: '원' };
const count = { grouping: true, suffix: '건' };
const columns: DataGridColumn<Plan>[] = [
  { id: 'department', header: '부서', accessor: row => row.department, width: 140 },
  { id: 'planCount', header: '수량', accessor: row => row.planCount, align: 'end', width: 140, numberOptions: count },
  { id: 'planAmount', header: '금액', accessor: row => row.planAmount, align: 'end', width: 180, numberOptions: won },
  { id: 'actualCount', header: '수량', accessor: row => row.actualCount, align: 'end', width: 140, numberOptions: count },
  { id: 'actualAmount', header: '금액', accessor: row => row.actualAmount, align: 'end', width: 180, numberOptions: won },
];
/** 여러 단으로 묶으려면 children에 열 ID 대신 그룹을 넣습니다. */
const columnGroups: DataGridColumnGroup[] = [
  { id: 'plan', header: '계획', children: ['planCount', 'planAmount'] },
  { id: 'actual', header: '실적', children: ['actualCount', 'actualAmount'] },
];

export default function PlanGrid() {
  return <DataGrid label="부서별 계획과 실적" rows={rows} columns={columns} columnGroups={columnGroups} getRowId={row => row.id} getRowLabel={row => row.department}
    selectable reorderable searchable={false} pagination={false} exportable exportFileName="plan-and-actual.csv" cardBreakpoint={480} />;
}
