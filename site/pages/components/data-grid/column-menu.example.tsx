import { useState } from 'react';
import { Button, DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';

type Order = { id: string; item: string; partner: string; manager: string; due: string; amount: number };

const partners = ['한빛상사', '서해물류', '대성정밀', '미래전자'];
const rows: Order[] = ['알루미늄 프레임', '제어 보드', '포장 상자', '베어링 세트', '전원 케이블', '센서 모듈'].map((item, index) => ({
  id: `PO-${String(index + 1).padStart(3, '0')}`, item, partner: partners[index % 4], manager: ['김서연', '이준호', '박민지'][index % 3],
  due: `2026-12-${String(index * 4 + 5).padStart(2, '0')}`, amount: (index + 3) * 180000,
}));
const initialPins: Record<string, 'start' | 'end'> = { id: 'start' };

export default function OrderGrid() {
  const [pinned, setPinned] = useState(initialPins);
  const [opened, setOpened] = useState('');
  const columns: DataGridColumn<Order>[] = [
    // 필요한 작업만 남기거나 메뉴를 숨길 수 있습니다.
    { id: 'id', header: '발주 번호', accessor: row => row.id, width: 160, columnMenu: ['sort', 'width'] },
    { id: 'item', header: '품목', accessor: row => row.item, width: 220, filter: 'text' },
    { id: 'partner', header: '거래처', accessor: row => row.partner, width: 200, filter: 'select', filterOptions: partners.map(value => ({ value, label: value })) },
    { id: 'manager', header: '담당자', accessor: row => row.manager, width: 180 },
    { id: 'due', header: '납기일', accessor: row => row.due, width: 180 },
    { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end', width: 200, numberOptions: { grouping: true, suffix: '원' } },
    { id: 'manage', header: '관리', accessor: () => '', width: 100, sortable: false, resizable: false, columnMenu: false,
      cell: row => <Button size="sm" variant="outline" aria-label={`${row.item} 상세`} onClick={() => setOpened(row.item)}>상세</Button> },
  ];

  return <>
    <DataGrid label="열 메뉴가 있는 발주 목록" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.item}
      columnMenu reorderable showColumnFilterToggle pagination={false}
      pinnedColumns={pinned} onPinnedColumnsChange={setPinned} />
    <p role="status">{opened && `${opened}의 상세를 열었습니다.`}</p>
  </>;
}
