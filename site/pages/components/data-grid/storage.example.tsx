import { useState } from 'react';
import {
  Box, Button, DataGrid, DropdownMenu, DropdownMenuItem, Segmented, Select, clearDataGridStorage,
  type DataGridColumn, type DataGridPersistKey, type DataGridRowGrouping,
} from '@idenflu/idf-ui-react';

type Order = { id: string; item: string; department: string; partner: string; amount: number };

const departments = ['생산팀', '구매팀', '품질팀'];
const partners = ['한빛상사', '서해물류'];
const items = ['알루미늄 프레임', '제어 보드', '포장 상자', '베어링 세트', '전원 케이블', '센서 모듈', '컨베이어 벨트', '안전 덮개', '구동 모터', '절연 테이프', '냉각 팬', '고정 나사'];
const rows: Order[] = items.map((item, index) => ({
  id: `PO-${String(index + 1).padStart(3, '0')}`, item, department: departments[index % 3], partner: partners[index % 2], amount: (index + 3) * 180000,
}));
const columns: DataGridColumn<Order>[] = [
  { id: 'id', header: '발주 번호', accessor: row => row.id, width: 140, pinned: 'start' },
  { id: 'item', header: '품목', accessor: row => row.item, width: 180 },
  { id: 'department', header: '부서', accessor: row => row.department, width: 140 },
  { id: 'partner', header: '거래처', accessor: row => row.partner, width: 160 },
  { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end', width: 160, numberOptions: { grouping: true, suffix: '원' } },
];

/** 일부만 저장할 때 지정합니다. persist를 생략하면 여덟 항목을 모두 저장합니다. */
const layoutKeys: readonly DataGridPersistKey[] = ['columnWidths', 'columnOrder', 'hiddenColumnIds'];

/** 렌더링마다 새로 만들지 않도록 컴포넌트 밖에 둡니다. columnIds가 빈 배열이면 그룹을 해제합니다. */
const groupings: Record<string, DataGridRowGrouping<Order>> = {
  department: { columnIds: ['department'] },
  partner: { columnIds: ['department', 'partner'] },
  none: { columnIds: [] },
};

function OrderGrid({ storageKey, persist }: { storageKey: string; persist?: readonly DataGridPersistKey[] }) {
  // 고르기 전에는 rowGrouping을 생략해야 저장한 그룹 순서를 복원합니다.
  const [grouping, setGrouping] = useState<DataGridRowGrouping<Order>>();

  return <DataGrid label="설정을 저장하는 발주 목록" rows={rows} columns={columns} getRowId={row => row.id}
    storageKey={storageKey} persist={persist} rowGrouping={grouping}
    reorderable columnMenu defaultPageSize={5} pageSizeOptions={[5, 10, 20]}
    toolbarActions={
      <DropdownMenu label="묶는 기준" trigger={<Button variant="outline" color="secondary">묶는 기준</Button>} onSelect={value => setGrouping(groupings[value])}>
        <DropdownMenuItem value="department">부서</DropdownMenuItem>
        <DropdownMenuItem value="partner">부서 → 거래처</DropdownMenuItem>
        <DropdownMenuItem value="none">그룹 해제</DropdownMenuItem>
      </DropdownMenu>
    } />;
}

/** 저장 키에는 이름이나 이메일 대신 앱의 내부 ID를 넣습니다. */
const users = [{ value: 'u-1024', label: '정산 담당 김서연' }, { value: 'u-2048', label: '출고 담당 이준호' }];
const scopes = [{ value: 'all', label: '전체' }, { value: 'layout', label: '열 배치만' }];

export default function OrderPage() {
  const [userId, setUserId] = useState('u-1024');
  const [scope, setScope] = useState('all');
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState('');
  // 사용자, 화면과 표를 모두 구분합니다. 브라우저에는 앞에 ids:data-grid:를 붙여 저장합니다.
  const storageKey = `orders:${userId}:${scope === 'all' ? 'list' : 'layout'}`;

  const reopen = (result: string) => {
    setVersion(current => current + 1);
    setMessage(result);
  };
  const clear = () => {
    // 저장값을 지운 뒤 다시 마운트해야 지금 화면도 처음 설정이 됩니다.
    clearDataGridStorage(storageKey);
    reopen('저장한 설정을 지우고 처음 설정으로 열었습니다.');
  };

  return <Box display="grid" gap="var(--ids-space-04)">
    <Box display="flex" flexWrap="wrap" alignItems="end" gap="var(--ids-space-04)">
      <Select label="로그인한 사용자" options={users} value={userId} onValueChange={value => { setUserId(value); setMessage(''); }} />
      <Segmented label="저장 범위" options={scopes} value={scope} onValueChange={value => { setScope(value); setMessage(''); }} />
      <Button variant="outline" color="secondary" onClick={() => reopen('표를 다시 열었습니다.')}>표 다시 열기</Button>
      <Button variant="outline" color="secondary" onClick={clear}>저장한 설정 지우기</Button>
    </Box>
    {/* key가 바뀌면 그룹 선택처럼 앱이 가진 값도 새로 시작해, 이전 사용자의 값이 새 키에 저장되지 않습니다. */}
    <OrderGrid key={`${storageKey}:${version}`} storageKey={storageKey} persist={scope === 'all' ? undefined : layoutKeys} />
    <p role="status">{message}</p>
  </Box>;
}
