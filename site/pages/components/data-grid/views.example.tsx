import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Alert, Box, Button, Checkbox, DataGrid, DescriptionListItem, DescriptionList, Dialog, DialogActions, DialogContent, DialogTitle, DropdownMenu, DropdownMenuItem, MultiSelect, Popover, Select, TextField,
  isSameDataGridView, normalizeDataGridView, pinDataGridColumns, type DataGridColumn, type DataGridViewSettings,
} from '@idenflu/idf-ui-react';

type Order = { id: string; item: string; partner: string; status: string; due: string; amount: number; manager: string };
type SavedView = { id: string; name: string; settings: DataGridViewSettings };
type SavedViews = { currentId: string; views: SavedView[] };

const partners = ['한빛상사', '서해물류', '대성정밀', '미래전자'];
const rows: Order[] = ['알루미늄 프레임', '제어 보드', '포장 상자', '베어링 세트', '전원 케이블', '센서 모듈', '컨베이어 벨트', '안전 덮개'].map((item, index) => ({
  id: `PO-${String(index + 1).padStart(3, '0')}`, item, partner: partners[index % 4], status: ['접수', '생산 중', '출고 대기'][index % 3],
  due: `2026-12-${String(index * 3 + 5).padStart(2, '0')}`, amount: (index + 3) * 180000, manager: ['김서연', '이준호', '박민지'][index % 3],
}));
const createColumns = (openDetail: (row: Order) => void): DataGridColumn<Order>[] => [
  { id: 'id', header: '발주 번호', accessor: row => row.id, pinned: 'start', width: 130 },
  { id: 'item', header: '품목', accessor: row => row.item, width: 180 },
  { id: 'partner', header: '거래처', accessor: row => row.partner, width: 140 },
  { id: 'status', header: '상태', accessor: row => row.status, width: 120 },
  { id: 'due', header: '납기일', accessor: row => row.due, width: 130 },
  { id: 'amount', header: '금액', accessor: row => row.amount, align: 'end', width: 140, cell: row => `${row.amount.toLocaleString('ko-KR')}원` },
  { id: 'manager', header: '담당자', accessor: row => row.manager, width: 120 },
  { id: 'manage', header: '관리', accessor: () => '', pinned: 'end', width: 110, sortable: false, exportable: false,
    cell: row => <Button size="sm" variant="outline" aria-label={`${row.item} 상세`} onClick={() => openDetail(row)}>상세</Button> },
];
/** 처음에 숨길 열입니다. 새 열도 여기에 추가하면 이미 저장한 보기에 나타나지 않습니다. */
const defaultSettings = { hiddenColumnIds: ['manager'] };

/** 앱의 저장소입니다. 서버에 저장하려면 이 두 함수만 바꾸세요. */
const store = {
  load(key: string): unknown {
    try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
  },
  async save(key: string, value: SavedViews) {
    localStorage.setItem(key, JSON.stringify(value));
  },
};

/** 저장한 목록에서 읽을 수 있는 보기만 남기고 같은 ID는 하나만 사용합니다. */
function readViews(value: unknown, columns: readonly DataGridColumn<Order>[]): SavedViews {
  const { currentId, views } = (value ?? {}) as Partial<SavedViews>;
  const list = (Array.isArray(views) ? views : []).filter((view, index, all): view is SavedView => (
    typeof view?.id === 'string' && view.id !== '' && typeof view.name === 'string' && all.findIndex(item => item?.id === view.id) === index
  )).map(view => ({ ...view, settings: normalizeDataGridView(view.settings, columns, defaultSettings) }));
  return { currentId: list.some(view => view.id === currentId) ? currentId! : '', views: list };
}

/** 같은 목록에서 겹치지 않는 ID입니다. HTTP 주소에서도 사용할 수 있는 값으로 만듭니다. */
function createViewId(views: readonly SavedView[]): string {
  let number = Date.now();
  while (views.some(view => view.id === `view-${number}`)) number += 1;
  return `view-${number}`;
}

/** 실패한 작업의 결과입니다. 이름을 정하는 작업의 실패는 대화상자에서 안내합니다. */
const failureMessages = {
  save: '보기를 저장하지 못했습니다. 이전에 저장한 보기와 지금 배치는 그대로입니다.',
  delete: '보기를 삭제하지 못했습니다. 보기와 지금 배치는 그대로입니다.',
  switch: '고른 보기를 적용했지만 마지막 보기로 저장하지 못했습니다. 페이지를 새로 고치면 이전 보기로 시작합니다.',
};

type OrderViewsProps = {
  /** 사용자와 화면마다 다른 저장 키입니다. */
  storageKey: string;
  /** 권한이 없으면 금액 열을 만들지 않습니다. 저장한 보기도 이 열을 다시 표시할 수 없습니다. */
  canReadAmount: boolean;
  /** 저장 실패를 확인하기 위한 예제 전용 값입니다. */
  offline?: boolean;
};

function OrderViews({ storageKey, canReadAmount, offline = false }: OrderViewsProps) {
  const [detail, setDetail] = useState<Order | null>(null);
  const columns = useMemo(() => createColumns(setDetail).filter(column => canReadAmount || column.id !== 'amount'), [canReadAmount]);
  const [saved, setSaved] = useState(() => readViews(store.load(storageKey), columns));
  const settingsOf = (state: SavedViews) => normalizeDataGridView(state.views.find(view => view.id === state.currentId)?.settings, columns, defaultSettings);
  const [settings, setSettings] = useState(() => settingsOf(saved));
  const [naming, setNaming] = useState<'create' | 'rename' | null>(null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [nameFailed, setNameFailed] = useState(false);
  const [failed, setFailed] = useState<keyof typeof failureMessages | null>(null);
  const [saving, setSaving] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);

  // 권한이나 열 구성이 바뀌어도 항상 지금 있는 열에 맞춘 설정을 사용합니다.
  const view = useMemo(() => normalizeDataGridView(settings, columns, defaultSettings), [settings, columns]);
  const gridColumns = useMemo(() => pinDataGridColumns(columns, view.pinnedColumns), [columns, view.pinnedColumns]);
  const current = saved.views.find(item => item.id === saved.currentId);
  const changed = !isSameDataGridView(view, settingsOf(saved));
  const change = (next: Partial<DataGridViewSettings>) => setSettings(previous => ({ ...normalizeDataGridView(previous, columns, defaultSettings), ...next }));

  /** 저장에 성공한 뒤에만 목록을 바꾸고 성공했는지 알려 줍니다. */
  const persist = async (next: SavedViews): Promise<boolean> => {
    setSaving(true);
    try {
      if (offline) throw new Error('저장소를 사용할 수 없습니다.');
      await store.save(storageKey, next);
      setSaved(next);
      setFailed(null);
      return true;
    } catch {
      return false;
    } finally {
      setSaving(false);
    }
  };
  const replaceCurrent = (patch: Partial<SavedView>) => ({ ...saved, views: saved.views.map(item => item.id === saved.currentId ? { ...item, ...patch } : item) });

  // 다시 시도할 때도 같은 함수를 호출하므로 실패한 뒤에 바꾼 배치까지 저장합니다.
  const saveCurrent = async () => { if (!await persist(replaceCurrent({ settings: view }))) setFailed('save'); };
  const deleteCurrent = async () => {
    const next = { currentId: '', views: saved.views.filter(item => item.id !== saved.currentId) };
    if (await persist(next)) setSettings(settingsOf(next)); else setFailed('delete');
  };
  const rememberCurrent = async (next = saved) => { if (!await persist(next)) setFailed('switch'); };
  const retry = { save: saveCurrent, delete: deleteCurrent, switch: () => rememberCurrent() };

  /** 보기 전환은 저장에 실패해도 이번 화면에 적용합니다. */
  const switchTo = (currentId: string) => {
    const next = { ...saved, currentId };
    setSettings(settingsOf(next));
    setSaved(next);
    void rememberCurrent(next);
  };
  const openNaming = (mode: 'create' | 'rename') => {
    setNaming(mode);
    setName(mode === 'rename' ? current?.name ?? '' : '');
    setNameError('');
    setNameFailed(false);
  };
  const submitName = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const trimmed = name.trim();
    const duplicate = saved.views.some(item => item.name === trimmed && !(naming === 'rename' && item.id === saved.currentId));
    setNameFailed(false);
    if (!trimmed || duplicate) {
      setNameError(trimmed ? '같은 이름의 보기가 있습니다.' : '보기 이름을 입력해주세요.');
      nameInput.current?.focus();
      return;
    }
    const id = createViewId(saved.views);
    const next = naming === 'rename' ? replaceCurrent({ name: trimmed }) : { currentId: id, views: [...saved.views, { id, name: trimmed, settings: view }] };
    if (await persist(next)) setNaming(null); else setNameFailed(true);
  };
  const runAction = (action: string) => {
    if (action === 'create' || action === 'rename') openNaming(action);
    if (action === 'delete') void deleteCurrent();
    if (action === 'revert') { setSettings(settingsOf(saved)); setFailed(null); }
  };

  const pinOptions = columns.map(column => ({ value: column.id, label: column.header }));
  const pinnedTo = (edge: 'start' | 'end') => Object.keys(view.pinnedColumns).filter(id => view.pinnedColumns[id] === edge && columns.some(column => column.id === id));
  const pin = (edge: 'start' | 'end', ids: string[]) => change({ pinnedColumns: {
    ...Object.fromEntries(Object.entries(view.pinnedColumns).filter(([id, side]) => side !== edge && !ids.includes(id))),
    ...Object.fromEntries(ids.map(id => [id, edge])),
  } });

  return <Box display="grid" gap="var(--ids-space-03)">
    {failed && <Alert severity="danger" role="alert" action={<Button size="sm" variant="outline" loading={saving} onClick={() => void retry[failed]()}>다시 시도</Button>}>{failureMessages[failed]}</Alert>}
    <DataGrid label="보기를 저장하는 발주 목록" rows={rows} columns={gridColumns} getRowId={row => row.id} getRowLabel={row => row.item}
      selectable selectOnRowClick={false} pagination={false} reorderable
      hiddenColumnIds={view.hiddenColumnIds} defaultHiddenColumnIds={defaultSettings.hiddenColumnIds} onHiddenColumnIdsChange={hiddenColumnIds => change({ hiddenColumnIds })}
      columnWidths={view.columnWidths} onColumnWidthsChange={columnWidths => change({ columnWidths })}
      columnOrder={view.columnOrder} onColumnOrderChange={columnOrder => change({ columnOrder })}
      density={view.density} onDensityChange={density => change({ density })}
      toolbarActions={<>
        <Select label="보기" hideLabel readOnly={saving} value={saved.currentId || 'default'} onValueChange={id => switchTo(id === 'default' ? '' : id)}
          options={[{ value: 'default', label: '기본 보기' }, ...saved.views.map(item => ({ value: item.id, label: item.name }))]} />
        <Popover label="열 고정" trigger={<Button variant="outline" color="secondary">열 고정</Button>}>
          <Box display="grid" gap="var(--ids-space-03)">
            <MultiSelect label="앞쪽에 고정" options={pinOptions} value={pinnedTo('start')} onValueChange={ids => pin('start', ids)} />
            <MultiSelect label="끝쪽에 고정" options={pinOptions} value={pinnedTo('end')} onValueChange={ids => pin('end', ids)} />
          </Box>
        </Popover>
        <Button variant="outline" disabled={!current || !changed} loading={saving && changed} onClick={() => void saveCurrent()}>보기 저장</Button>
        <DropdownMenu label="보기 관리" trigger={<Button variant="outline" color="secondary">보기 관리</Button>} onSelect={runAction}>
          <DropdownMenuItem value="create" disabled={saving}>새 보기로 저장</DropdownMenuItem>
          <DropdownMenuItem value="revert" disabled={saving || !changed}>바꾼 배치 되돌리기</DropdownMenuItem>
          <DropdownMenuItem value="rename" disabled={saving || !current}>이름 변경</DropdownMenuItem>
          <DropdownMenuItem value="delete" color="danger" disabled={saving || !current}>보기 삭제</DropdownMenuItem>
        </DropdownMenu>
      </>} />
    <p role="status">{current?.name ?? '기본 보기'}{changed ? ' · 저장하지 않은 배치가 있습니다.' : ''}</p>
    <Dialog size="sm" open={naming !== null} onOpenChange={open => { if (!open && !saving) setNaming(null); }} initialFocusRef={nameInput}>
      <form onSubmit={submitName}>
        <DialogTitle>{naming === 'rename' ? '보기 이름 변경' : '새 보기로 저장'}</DialogTitle>
        <DialogContent>
          <TextField ref={nameInput} label="보기 이름" value={name} error={nameError} onChange={event => { setName(event.target.value); setNameError(''); setNameFailed(false); }} />
          {nameFailed && <Alert severity="danger" role="alert">{naming === 'rename' ? '이름을 바꾸지 못했습니다.' : '보기를 저장하지 못했습니다.'} 다시 저장해주세요.</Alert>}
        </DialogContent>
        <DialogActions>
          <Button variant="outline" color="secondary" disabled={saving} onClick={() => setNaming(null)}>취소</Button>
          <Button type="submit" loading={saving}>저장</Button>
        </DialogActions>
      </form>
    </Dialog>
    <Dialog size="sm" open={detail !== null} onOpenChange={open => { if (!open) setDetail(null); }}>
      <DialogTitle>{detail?.item}</DialogTitle>
      <DialogContent>
        {/* columns에서 만들기 때문에 권한이 없는 열은 상세에도 표시하지 않습니다. */}
        <DescriptionList>
          {detail && columns.filter(column => column.id !== 'manage').map(column => (
            <DescriptionListItem key={column.id} label={column.header}>{column.cell ? column.cell(detail) : column.accessor(detail)}</DescriptionListItem>
          ))}
        </DescriptionList>
      </DialogContent>
      <DialogActions><Button variant="outline" color="secondary" onClick={() => setDetail(null)}>닫기</Button></DialogActions>
    </Dialog>
  </Box>;
}

const users = [{ value: 'finance', label: '정산 담당 김서연' }, { value: 'shipping', label: '출고 담당 이준호' }];

export default function OrderPage() {
  const [user, setUser] = useState('finance');
  const [canReadAmount, setCanReadAmount] = useState(true);
  const [offline, setOffline] = useState(false);

  return <Box display="grid" gap="var(--ids-space-04)">
    <Box display="flex" flexWrap="wrap" alignItems="end" gap="var(--ids-space-04)">
      <Select label="로그인한 사용자" options={users} value={user} onValueChange={setUser} />
      <Checkbox label="금액 열람 권한" checked={canReadAmount} onChange={event => setCanReadAmount(event.target.checked)} />
      <Checkbox label="저장 실패" checked={offline} onChange={event => setOffline(event.target.checked)} />
    </Box>
    {/* key로 사용자마다 다른 상태를 만들어 이전 사용자의 배치가 남지 않게 합니다. */}
    <OrderViews key={user} storageKey={`order-views:${user}:purchase-orders`} canReadAmount={canReadAmount} offline={offline} />
  </Box>;
}
