import { useRef, useState } from 'react';
import { Checkbox, DataGrid, type DataGridCellEdit, type DataGridCellSaveResult, type DataGridColumn } from '@idenflu/idf-ui-react';

type Order = { id: string; item: string; status: string; due: string };

const statuses = ['접수', '생산 중', '출고 대기'].map(value => ({ value, label: value }));
const firstRows: Order[] = [
  { id: 'PO-001', item: '알루미늄 프레임', status: '접수', due: '2026-12-05' },
  { id: 'PO-002', item: '제어 보드', status: '생산 중', due: '2026-12-09' },
  { id: 'PO-003', item: '포장 상자', status: '출고 대기', due: '2026-12-13' },
  { id: 'PO-004', item: '베어링 세트', status: '접수', due: '2026-12-17' },
];
const columns: DataGridColumn<Order>[] = [
  { id: 'item', header: '품목', accessor: row => row.item, width: 260, editable: true, validate: value => value.trim() ? undefined : '품목을 입력해주세요.' },
  { id: 'status', header: '상태', accessor: row => row.status, width: 220, editable: true, editor: 'select', editorOptions: statuses },
  { id: 'due', header: '납기일', accessor: row => row.due, width: 220, editable: true, editor: 'date' },
];

/** 실제 앱에서는 주문 API를 호출합니다. 여기서는 1.2초 뒤에 결과를 돌려줍니다. */
async function updateOrder(order: Order, outcome: { offline: boolean }): Promise<{ order: Order } | { reason: string }> {
  await new Promise(resolve => setTimeout(resolve, 1200));
  if (outcome.offline) throw new Error('서버에 연결할 수 없습니다.');
  if (order.due.endsWith('-25')) return { reason: '25일은 휴무일이라 납기일로 정할 수 없습니다.' };
  return { order: { ...order, item: order.item.trim() } };
}

export default function OrderGrid() {
  const [rows, setRows] = useState(firstRows);
  const [offline, setOffline] = useState(false);
  const outcome = useRef({ offline });
  outcome.current = { offline };

  const save = async ({ row, columnId, value }: DataGridCellEdit<Order>): Promise<DataGridCellSaveResult | void> => {
    const answer = await updateOrder({ ...row, [columnId]: value }, outcome.current);
    if ('reason' in answer) return { error: answer.reason };
    // 바꾼 열만 서버가 확정한 값으로 갱신합니다. 같은 행의 다른 셀을 함께 저장해도 덮어쓰지 않습니다.
    const field = columnId as keyof Order;
    setRows(current => current.map(item => item.id === row.id ? { ...item, [field]: answer.order[field] } : item));
  };

  return <DataGrid label="서버 저장 발주 목록" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.item} pagination={false}
    onCellSave={save}
    toolbarActions={<Checkbox label="서버 연결 끊기" checked={offline} onChange={event => setOffline(event.target.checked)} />} />;
}
