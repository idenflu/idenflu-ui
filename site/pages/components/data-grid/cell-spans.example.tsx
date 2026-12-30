import { useState } from 'react';
import { DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';

type Line = { id: string; kind: 'sale' | 'subtotal'; departmentId: string; department: string; client: string; item: string; amount: number };

const line = (id: string, departmentId: string, department: string, client: string, item: string, amount: number): Line => ({ id, kind: 'sale', departmentId, department, client, item, amount });
const subtotal = (departmentId: string, department: string, amount: number): Line => ({ id: `${departmentId}-total`, kind: 'subtotal', departmentId, department: `${department} 소계`, client: '', item: '', amount });

/** 이름이 같은 영업부도 부서 ID가 다르면 따로 표시합니다. 소계는 앱이나 서버에서 계산합니다. */
const rows: Line[] = [
  line('S-01', 'seoul-sales', '영업부', '한빛상사', '포장 상자', 100),
  line('S-02', 'seoul-sales', '영업부', '서해물류', '운송비', 200),
  subtotal('seoul-sales', '영업부', 300),
  line('B-01', 'busan-sales', '영업부', '대성정밀', '베어링 세트', 80),
  line('B-02', 'busan-sales', '영업부', '대성정밀', '제어 보드', 120),
  subtotal('busan-sales', '영업부', 200),
  line('D-01', 'development', '개발부', '미래전자', '센서 모듈', 50),
  subtotal('development', '개발부', 50),
];

const columns: DataGridColumn<Line>[] = [
  {
    id: 'department', header: '부서', accessor: row => row.department, width: 160, sortable: false,
    // 바로 앞의 행과 비교합니다. 소계 행은 거래 행과 합치지 않습니다.
    rowSpan: (previous, row) => previous.kind === 'sale' && row.kind === 'sale' && previous.departmentId === row.departmentId,
    // 거래처가 바로 옆에 있을 때만 두 칸을 사용하므로 열을 옮기거나 숨겨도 금액을 가리지 않습니다.
    colSpan: (row, columnIds) => row.kind === 'subtotal' && columnIds[1] === 'client' ? 2 : 1,
  },
  { id: 'client', header: '거래처', accessor: row => row.client, width: 180, sortable: false },
  { id: 'item', header: '품목', accessor: row => row.item, width: 180, sortable: false },
  { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end', width: 160, sortable: false, numberOptions: { grouping: true, suffix: '원' } },
];

export default function SettlementGrid() {
  const [selected, setSelected] = useState<string[]>([]);

  return <DataGrid label="부서별 매출 정산" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => `${row.department} ${row.client}`}
    selectable selectedRowIds={selected} onSelectedRowIdsChange={setSelected} isRowSelectable={row => row.kind === 'sale'}
    searchable={false} pagination={false} reorderable showColumnDividers cardBreakpoint={480} />;
}
