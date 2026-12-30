import { useRef, useState } from 'react';
import { Box, Button, DataGrid, Segmented, type DataGridColumn } from '@idenflu/idf-ui-react';

type Machine = { id: string; name: string; values: number[] };

const hours = Array.from({ length: 198 }, (_, index) => index);
const rows: Machine[] = Array.from({ length: 1000 }, (_, row) => ({
  id: `M-${String(row + 1).padStart(4, '0')}`, name: `설비 ${row + 1}`, values: hours.map(hour => (row * 7 + hour * 13) % 100),
}));
const columns: DataGridColumn<Machine>[] = [
  { id: 'name', header: '설비', accessor: row => row.name, width: 140, pinned: 'start' },
  ...hours.map((hour): DataGridColumn<Machine> => ({ id: `hour-${hour}`, header: `${hour + 1}시간`, accessor: row => row.values[hour], align: 'end', width: 110 })),
  { id: 'max', header: '최댓값', accessor: row => Math.max(...row.values), align: 'end', width: 130, pinned: 'end' },
];

export default function MachineGrid() {
  const grid = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState('both');
  const [cells, setCells] = useState<number>();

  return <Box display="grid" gap="var(--ids-space-03)">
    <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
      <Segmented label="가상화 방향" size="sm" value={mode} onValueChange={value => { setMode(value); setCells(undefined); }}
        options={[{ value: 'both', label: '행과 열' }, { value: 'rows', label: '행만' }]} />
      <Button size="sm" variant="outline" onClick={() => setCells(grid.current?.querySelectorAll('tbody td').length)}>렌더링한 셀 세기</Button>
      <span role="status">{cells !== undefined && `전체 200,000개 중 ${cells.toLocaleString('ko-KR')}개를 렌더링했습니다.`}</span>
    </Box>
    <DataGrid ref={grid} label="설비별 측정값" rows={rows} columns={columns} getRowId={row => row.id} getRowLabel={row => row.name}
      virtualized virtualizedColumns={mode === 'both'} maxHeight={380} exportable exportFileName="machine-values.csv" />
  </Box>;
}
