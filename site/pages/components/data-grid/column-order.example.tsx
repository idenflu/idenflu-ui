import { useState } from 'react';
import { Button, DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';

type Order = { id: string; item: string; partner: string; status: string; amount: number; due: string };

const rows: Order[] = [
  { id: 'PO-001', item: '알루미늄 프레임', partner: '한빛상사', status: '접수', amount: 540000, due: '2026-12-05' },
  { id: 'PO-002', item: '제어 보드', partner: '서해물류', status: '생산 중', amount: 720000, due: '2026-12-09' },
  { id: 'PO-003', item: '포장 상자', partner: '대성정밀', status: '출고 대기', amount: 900000, due: '2026-12-13' },
  { id: 'PO-004', item: '베어링 세트', partner: '미래전자', status: '접수', amount: 1080000, due: '2026-12-17' },
];
const columns: DataGridColumn<Order>[] = [
  { id: 'item', header: '품목', accessor: row => row.item, pinned: 'start', width: 160 },
  { id: 'partner', header: '거래처', accessor: row => row.partner, filter: 'text', width: 180 },
  { id: 'status', header: '상태', accessor: row => row.status, width: 140 },
  { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end', width: 140, cell: row => `${row.amount.toLocaleString('ko-KR')}원` },
  { id: 'due', header: '납기일', accessor: row => row.due, width: 140 },
];
const storageKey = 'purchase-order-column-order';

function loadOrder(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** 처음 순서만 정하고 이후 변경은 DataGrid가 기억합니다. */
export function SessionOrderGrid() {
  return <DataGrid label="이번 화면의 발주 목록" rows={rows} columns={columns} getRowId={row => row.id} searchable={false} pagination={false}
    reorderable defaultColumnOrder={['item', 'due', 'partner', 'status', 'amount']} />;
}

/** 앱이 순서를 저장하고, 새로 열 때 같은 순서로 복원합니다. */
export default function SavedOrderGrid() {
  const [order, setOrder] = useState(loadOrder);
  const save = (next: string[]) => {
    setOrder(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* 저장하지 못해도 현재 화면에는 적용합니다. */ }
  };

  return <DataGrid label="발주 목록" rows={rows} columns={columns} getRowId={row => row.id} searchable={false} pagination={false}
    exportable exportFileName="purchase-orders.csv"
    reorderable columnOrder={order} onColumnOrderChange={save}
    toolbarActions={<Button variant="outline" color="secondary" onClick={() => save([])}>기본 순서로</Button>} />;
}
