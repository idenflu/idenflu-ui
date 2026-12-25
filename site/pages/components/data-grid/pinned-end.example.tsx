import { useState } from 'react';
import { Button, DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';

type Order = { id: string; item: string; partner: string; manager: string; status: string; due: string; amount: number };

const partners = ['한빛상사', '서해물류', '대성정밀', '미래전자'];
const rows: Order[] = ['알루미늄 프레임', '제어 보드', '포장 상자', '베어링 세트', '전원 케이블', '센서 모듈'].map((item, index) => ({
  id: `PO-${String(index + 1).padStart(3, '0')}`, item, partner: partners[index % 4], manager: ['김서연', '이준호', '박민지'][index % 3],
  status: ['접수', '생산 중', '출고 대기'][index % 3], due: `2026-12-${String(index * 4 + 5).padStart(2, '0')}`, amount: (index + 3) * 180000,
}));

export default function OrderGrid() {
  const [opened, setOpened] = useState('');
  const columns: DataGridColumn<Order>[] = [
    { id: 'id', header: '발주 번호', accessor: row => row.id, pinned: 'start', width: 140 },
    { id: 'item', header: '품목', accessor: row => row.item, width: 200 },
    { id: 'partner', header: '거래처', accessor: row => row.partner, width: 180 },
    { id: 'manager', header: '담당자', accessor: row => row.manager, width: 140 },
    { id: 'status', header: '상태', accessor: row => row.status, width: 140 },
    { id: 'due', header: '납기일', accessor: row => row.due, width: 160 },
    { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end', pinned: 'end', width: 140, cell: row => `${row.amount.toLocaleString('ko-KR')}원` },
    { id: 'manage', header: '관리', accessor: () => '', pinned: 'end', width: 100, sortable: false, resizable: false, exportable: false,
      cell: row => <Button size="sm" variant="outline" aria-label={`${row.item} 상세`} onClick={() => setOpened(row.item)}>상세</Button> },
  ];

  return <>
    <DataGrid label="양쪽 열을 고정한 발주 목록" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.item} selectable selectOnRowClick={false} reorderable pagination={false} />
    <p role="status">{opened && `${opened}의 상세를 열었습니다.`}</p>
  </>;
}
