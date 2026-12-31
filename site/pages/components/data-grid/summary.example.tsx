import { useState } from 'react';
import { Box, DataGrid, Segmented, type DataGridColumn, type DataGridSummaryRow } from '@idenflu/idf-ui-react';

type Entry = { id: string; client: string; ledger: number; deposit: number | null };

/** 입금 전인 거래는 0이 아니라 null입니다. */
const rows: Entry[] = [
  { id: 'T-01', client: '한빛상사', ledger: 100, deposit: 100 },
  { id: 'T-02', client: '서해물류', ledger: 200, deposit: 200 },
  { id: 'T-03', client: '대성정밀', ledger: 300, deposit: null },
  { id: 'T-04', client: '미래전자', ledger: 400, deposit: 350 },
  { id: 'T-05', client: '한빛상사', ledger: 500, deposit: 0 },
  { id: 'T-06', client: '서해물류', ledger: 600, deposit: 600 },
  { id: 'T-07', client: '대성정밀', ledger: 700, deposit: null },
  { id: 'T-08', client: '미래전자', ledger: 800, deposit: 800 },
];
const won = { grouping: true, suffix: '원' };
const columns: DataGridColumn<Entry>[] = [
  { id: 'id', header: '거래 번호', accessor: row => row.id, width: 130, pinned: 'start' },
  { id: 'client', header: '거래처', accessor: row => row.client, width: 180, filter: 'text' },
  { id: 'ledger', header: '원장', accessor: row => row.ledger, align: 'end', width: 160, numberOptions: won },
  { id: 'deposit', header: '입금', accessor: row => row.deposit, align: 'end', width: 160, numberOptions: won },
  { id: 'gap', header: '차액', accessor: row => row.deposit === null ? null : row.ledger - row.deposit, align: 'end', width: 160, numberOptions: won },
];
type Scope = NonNullable<DataGridSummaryRow<Entry>['scope']>;
const createSummary = (scope: Scope): DataGridSummaryRow<Entry>[] => [
  { id: 'sum', label: '합계', scope, aggregates: { ledger: 'sum', deposit: 'sum', gap: 'sum' } },
  { id: 'average', label: '평균', scope, aggregates: { ledger: 'average', deposit: 'average' } },
  // 함수는 범위의 행과 숫자로 읽은 값을 받습니다. values.length는 입금액이 있는 건수입니다.
  { id: 'count', label: '건수', scope, aggregates: { ledger: 'count', deposit: ({ values }) => `${values.length}건 입금` } },
];

export default function ReconciliationGrid() {
  const [scope, setScope] = useState<Scope>('filtered');

  return <Box display="grid" gap="var(--ids-space-03)">
    <Segmented label="집계 범위" size="sm" value={scope} onValueChange={value => setScope(value as Scope)}
      options={[{ value: 'filtered', label: '조회 결과' }, { value: 'page', label: '현재 페이지' }, { value: 'selected', label: '선택한 행' }]} />
    <DataGrid label="입금 대사" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => `${row.id} ${row.client}`}
      selectable defaultPageSize={5} pageSizeOptions={[5, 10]} maxHeight={420}
      summaryRows={createSummary(scope)} stickySummary />
  </Box>;
}
