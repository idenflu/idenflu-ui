import { useMemo, useState } from 'react';
import { DataGrid, type DataGridColumn, type DataGridRowGrouping, type DataGridServerRequest } from '@idenflu/idf-ui-react';

type Sale = { id: string; department: string; client: string; amount: number };
type SalesPage = { rows: Sale[]; rowCount: number; total: number; groups: Record<string, { count: number; amount: number }> };

const sales: Sale[] = Array.from({ length: 24 }, (_, index) => ({
  id: `S-${String(index + 1).padStart(2, '0')}`, department: ['영업부', '개발부', '품질부'][Math.floor(index / 8)],
  client: ['한빛상사', '서해물류', '대성정밀'][index % 3], amount: (index % 5 + 1) * 10000,
}));

/** 모의 서버입니다. 부서 순서를 유지한 페이지와, 조건에 맞는 전체 행의 건수와 합계를 함께 보냅니다. */
function listSales({ query, sortModel, page, pageSize }: DataGridServerRequest): SalesPage {
  const matching = sales.filter(sale => `${sale.id} ${sale.department} ${sale.client}`.includes(query.trim()));
  const departments = [...new Set(matching.map(sale => sale.department))];
  matching.sort((a, b) => {
    // 부서를 먼저 정렬해야 한 부서의 행이 이어진 페이지에 모입니다.
    let order = departments.indexOf(a.department) - departments.indexOf(b.department);
    for (const { columnId, direction } of sortModel) {
      const key = columnId as keyof Sale;
      order ||= (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0) * (direction === 'asc' ? 1 : -1);
    }
    return order;
  });
  const groups: SalesPage['groups'] = {};
  for (const { department, amount } of matching) {
    const group = groups[department] ??= { count: 0, amount: 0 };
    group.count += 1;
    group.amount += amount;
  }
  return { rows: matching.slice((page - 1) * pageSize, page * pageSize), rowCount: matching.length, total: matching.reduce((sum, sale) => sum + sale.amount, 0), groups };
}

const won = (amount: number) => `${amount.toLocaleString('ko-KR')}원`;
const columns: DataGridColumn<Sale>[] = [
  { id: 'id', header: '거래 번호', accessor: row => row.id, width: 200 },
  { id: 'client', header: '거래처', accessor: row => row.client, width: 180 },
  { id: 'amount', header: '매출', accessor: row => row.amount, align: 'end', width: 180, cell: row => won(row.amount) },
  { id: 'department', header: '부서', accessor: row => row.department, width: 140, sortable: false },
];

export default function ServerSalesGrid() {
  const [request, setRequest] = useState<DataGridServerRequest>({ query: '', filters: {}, sortModel: [], page: 1, pageSize: 10 });
  const result = useMemo(() => listSales(request), [request]);
  const rowGrouping = useMemo<DataGridRowGrouping<Sale>>(() => ({
    columnIds: ['department'],
    // 받은 행이 아니라 서버가 계산한 부서 전체의 건수와 소계를 표시합니다.
    getGroupValues: ({ keys }) => {
      const group = result.groups[keys[0]];
      return group && { count: group.count, values: { amount: won(group.amount) } };
    },
  }), [result]);

  return <DataGrid label="서버에서 조회한 매출" rows={result.rows} columns={columns} getRowId={row => row.id} pageSizeOptions={[10, 20]}
    server={{ request, rowCount: result.rowCount, onRequestChange: setRequest }}
    rowGrouping={rowGrouping} summaryRows={[{ id: 'total', label: '전체 합계', values: { amount: won(result.total) } }]} />;
}
