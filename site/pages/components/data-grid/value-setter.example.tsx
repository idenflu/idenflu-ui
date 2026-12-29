import { useRef, useState } from 'react';
import { Checkbox, DataGrid, type DataGridCellEdit, type DataGridCellSaveResult, type DataGridColumn } from '@idenflu/idf-ui-react';

type Contract = { id: string; owner: string; project: { name: string; budget: number | null } };

const firstRows: Contract[] = [
  { id: 'C-001', owner: '김하나', project: { name: '물류 시스템 개편', budget: 1250000 } },
  { id: 'C-002', owner: '이두리', project: { name: '고객 앱 개선', budget: 48000000 } },
  { id: 'C-003', owner: '박세찬', project: { name: '창고 점검', budget: 900000 } },
];
const setBudget = (row: Contract, value: string): Contract => (
  { ...row, project: { ...row.project, budget: value === '' ? null : Number(value) } }
);
const columns: DataGridColumn<Contract>[] = [
  { id: 'name', header: '프로젝트', accessor: row => row.project.name, width: 220 },
  // valueSetter가 없는 열은 rowId와 value로 직접 반영합니다.
  { id: 'owner', header: '담당자', accessor: row => row.owner, width: 200, editable: true },
  {
    id: 'budget', header: '예산', accessor: row => row.project.budget, width: 260, align: 'end',
    editable: true, editor: 'number', numberOptions: { grouping: true, decimals: 0, suffix: '원', min: 0, step: 1000 },
    valueSetter: setBudget,
  },
];

/** 실제 앱에서는 계약 API를 호출합니다. */
async function saveContract(contract: Contract, offline: boolean): Promise<Contract> {
  await new Promise(resolve => setTimeout(resolve, 800));
  if (offline) throw new Error('서버에 연결할 수 없습니다.');
  return contract;
}

export default function ContractBudgets() {
  const [rows, setRows] = useState(firstRows);
  const [remote, setRemote] = useState(true);
  const [offline, setOffline] = useState(false);
  const connection = useRef(offline);
  connection.current = offline;

  // 서버를 기다리는 동안 바뀐 다른 셀을 덮어쓰지 않도록 최신 행에 편집한 값만 반영합니다.
  const apply = ({ rowId, columnId, value }: DataGridCellEdit<Contract>) => setRows(current => current.map(row => {
    if (row.id !== rowId) return row;
    return columnId === 'budget' ? setBudget(row, value) : { ...row, owner: value };
  }));
  const save = async (change: DataGridCellEdit<Contract>): Promise<DataGridCellSaveResult | void> => {
    await saveContract(change.nextRow ?? { ...change.row, owner: change.value }, connection.current);
    apply(change);
  };
  // 바로 반영하는 화면은 nextRow로 행을 교체하면 됩니다.
  const edit = (change: DataGridCellEdit<Contract>) => {
    const { nextRow } = change;
    if (nextRow) setRows(current => current.map(row => row === change.row ? nextRow : row));
    else apply(change);
  };

  return <DataGrid label="계약 예산" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.project.name}
    pagination={false} searchable={false} onCellEdit={edit} onCellSave={remote ? save : undefined}
    toolbarActions={<>
      <Checkbox label="서버에 저장" checked={remote} onChange={event => setRemote(event.target.checked)} />
      <Checkbox label="서버 연결 끊기" checked={offline} disabled={!remote} onChange={event => setOffline(event.target.checked)} />
    </>} />;
}
