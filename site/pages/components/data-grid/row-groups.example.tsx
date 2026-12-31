import { useState } from 'react';
import { Box, DataGrid, Segmented, type DataGridColumn, type DataGridRowGrouping } from '@idenflu/idf-ui-react';

type Sale = { id: string; departmentId: string; department: string; client: string; date: string; amount: number };

const rows: Sale[] = [
  { id: 'S-01', departmentId: 'sales', department: '영업부', client: '한빛상사', date: '2026-12-01', amount: 100 },
  { id: 'D-01', departmentId: 'development', department: '개발부', client: '미래전자', date: '2026-12-02', amount: 50 },
  { id: 'S-02', departmentId: 'sales', department: '영업부', client: '서해물류', date: '2026-12-03', amount: 200 },
  { id: 'Q-01', departmentId: 'quality', department: '품질부', client: '대성정밀', date: '2026-12-04', amount: 70 },
  { id: 'S-03', departmentId: 'sales', department: '영업부', client: '한빛상사', date: '2026-12-05', amount: 150 },
  { id: 'Q-02', departmentId: 'quality', department: '품질부', client: '한빛상사', date: '2026-12-08', amount: 90 },
];
const columns: DataGridColumn<Sale>[] = [
  { id: 'id', header: '거래 번호', accessor: row => row.id, width: 200 },
  { id: 'department', header: '부서', accessor: row => row.department, width: 140 },
  { id: 'client', header: '거래처', accessor: row => row.client, width: 160, filter: 'text' },
  { id: 'date', header: '거래일', accessor: row => row.date, width: 140 },
  { id: 'amount', header: '매출', accessor: row => row.amount, align: 'end', width: 160, numberOptions: { grouping: true, suffix: '원' } },
];

/** 렌더링마다 다시 묶지 않도록 컴포넌트 밖이나 useMemo에서 만듭니다. */
const createGrouping = (columnIds: string[]): DataGridRowGrouping<Sale> => ({
  columnIds,
  // 이름이 같은 다른 부서를 구분하려면 고유 ID로 비교합니다.
  getGroupKey: (row, columnId) => columnId === 'department' ? row.departmentId : row.client,
  aggregates: { amount: 'sum' },
});
const groupings = { department: createGrouping(['department']), client: createGrouping(['department', 'client']) };

export default function SalesGrid() {
  const [grouping, setGrouping] = useState<keyof typeof groupings>('department');
  const [collapsed, setCollapsed] = useState<string[]>([]);

  return <Box display="grid" gap="var(--ids-space-03)">
    <Segmented label="묶는 기준" size="sm" value={grouping} onValueChange={value => setGrouping(value as keyof typeof groupings)}
      options={[{ value: 'department', label: '부서' }, { value: 'client', label: '부서와 거래처' }]} />
    <DataGrid label="부서별 매출" rows={rows} columns={columns} getRowId={row => row.id}
      selectable pagination={false} exportable exportFileName="department-sales.csv" cardBreakpoint={480}
      rowGrouping={groupings[grouping]} collapsedGroupIds={collapsed} onCollapsedGroupIdsChange={setCollapsed}
      summaryRows={[{ id: 'total', label: '전체 합계', aggregates: { amount: 'sum' } }]} />
  </Box>;
}
