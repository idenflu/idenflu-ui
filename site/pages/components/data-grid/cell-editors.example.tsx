import { useState } from 'react';
import { Chip, DataGrid, SearchSelect, type DataGridColumn } from '@idenflu/idf-ui-react';

type Order = { id: string; item: string; quantity: number; status: string; due: string; partner: string };

const statuses = [
  { value: 'received', label: '접수' },
  { value: 'producing', label: '생산 중' },
  { value: 'shipped', label: '출고 완료' },
];
const partners = ['한빛상사', '서해물류', '대성정밀', '미래전자', '동방산업', '가온테크'].map(name => ({ value: name, label: name }));
const firstRows: Order[] = [
  { id: 'PO-001', item: '알루미늄 프레임', quantity: 30, status: 'received', due: '2026-12-05', partner: '한빛상사' },
  { id: 'PO-002', item: '제어 보드', quantity: 12, status: 'producing', due: '2026-12-09', partner: '서해물류' },
  { id: 'PO-003', item: '포장 상자', quantity: 200, status: 'shipped', due: '2026-12-13', partner: '대성정밀' },
  { id: 'PO-004', item: '베어링 세트', quantity: 45, status: 'received', due: '', partner: '미래전자' },
];
/** 출고한 주문은 읽기만 합니다. */
const editable = (row: Order) => row.status !== 'shipped';

const columns: DataGridColumn<Order>[] = [
  { id: 'item', header: '품목', accessor: row => row.item, width: 200, editable, validate: value => value.trim() ? undefined : '품목을 입력해주세요.' },
  { id: 'quantity', header: '수량', accessor: row => row.quantity, align: 'end', width: 180, editable, editor: 'number',
    validate: value => Number(value) > 0 ? undefined : '1개 이상 입력해주세요.' },
  { id: 'status', header: '상태', accessor: row => row.status, width: 200, editable, editor: 'select', editorOptions: statuses,
    cell: row => <Chip size="sm">{statuses.find(status => status.value === row.status)?.label}</Chip>,
    searchAccessor: row => statuses.find(status => status.value === row.status)?.label },
  { id: 'due', header: '납기일', accessor: row => row.due || null, width: 200, editable, editor: 'date',
    validate: value => value && value < '2026-12-01' ? '2026년 12월 이후로 정해주세요.' : undefined },
  { id: 'partner', header: '거래처', accessor: row => row.partner, width: 220, editable,
    // 앱이 고른 입력을 사용합니다. 저장과 취소 버튼, 초안 보호는 다른 열과 같습니다.
    editor: ({ label, value, onValueChange, readOnly, inputProps }) => (
      <SearchSelect {...inputProps} label={label} hideLabel options={partners} value={value} onValueChange={onValueChange} readOnly={readOnly} />
    ),
    validate: value => value ? undefined : '거래처를 골라주세요.' },
];

export default function OrderGrid() {
  const [rows, setRows] = useState(firstRows);

  return <DataGrid editOnTab label="셀 편집 발주 목록" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.item} pagination={false}
    onCellEdit={({ rowId, columnId, value }) => setRows(current => current.map(row => (
      row.id === rowId ? { ...row, [columnId]: columnId === 'quantity' ? Number(value) : value } : row
    )))} />;
}
