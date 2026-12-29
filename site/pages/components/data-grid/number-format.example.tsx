import { useState } from 'react';
import { DataGrid, type DataGridCellEdit, type DataGridColumn } from '@idenflu/idf-ui-react';

type Project = { id: string; name: string; budget: number | null; progress: number | null };

const firstRows: Project[] = [
  { id: 'P-001', name: '물류 시스템 개편', budget: 1250000, progress: 0.56 },
  { id: 'P-002', name: '고객 앱 개선', budget: 48000000, progress: 0.07 },
  { id: 'P-003', name: '창고 점검', budget: 0, progress: 0 },
  { id: 'P-004', name: '보안 교육', budget: null, progress: null },
];
const columns: DataGridColumn<Project>[] = [
  { id: 'name', header: '프로젝트', accessor: row => row.name, width: 220 },
  {
    id: 'budget', header: '예산', accessor: row => row.budget, width: 280, align: 'end',
    editable: true, editor: 'number', filter: 'number',
    numberOptions: { grouping: true, decimals: 0, suffix: '원', min: 0, step: 1000 },
  },
  {
    // 원본은 0.56, 화면과 편집기는 56%입니다. 저장할 때 75를 "0.75"로 바꿉니다.
    id: 'progress', header: '진행률', accessor: row => row.progress, width: 200, align: 'end',
    editable: true, editor: 'number',
    numberOptions: { decimals: 0, suffix: '%', min: 0, max: 100, step: 5 },
    valueFormatter: value => `${Math.round(Number(value) * 100)}%`,
    valueParser: value => String(Number(value) / 100),
  },
];

export default function ProjectBudgets() {
  const [rows, setRows] = useState(firstRows);
  const [saved, setSaved] = useState('없음');
  const edit = ({ rowId, columnId, value }: DataGridCellEdit<Project>) => {
    // 빈 값은 0이 아니라 ''로 전달됩니다.
    const next = value === '' ? null : Number(value);
    setRows(current => current.map(row => row.id === rowId ? { ...row, [columnId]: next } : row));
    setSaved(`${columnId} = ${JSON.stringify(value)}`);
  };

  return <DataGrid label="프로젝트 예산" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.name}
    pagination={false} exportable onCellEdit={edit} footer={<span>마지막 저장값: <code>{saved}</code></span>} />;
}
