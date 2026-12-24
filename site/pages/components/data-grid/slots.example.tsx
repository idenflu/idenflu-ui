import * as React from 'react';
import {
  Box, Button, DataGrid, Segmented, type DataGridSlots, type DataGridToolbarProps,
  type DataGridEmptyStateProps, type DataGridPaginationProps,
} from '@idenflu/idf-ui-react';

const tasks = ['입고 수량 확인', '배송지 검토', '포장 자재 보충', '출고 명세서 작성', '반품 접수', '마감 보고'];
const Restore = React.createContext<() => void>(() => {});

function TaskToolbar({ heading, tools }: DataGridToolbarProps) {
  return <Box display="grid" gap="var(--ids-space-03)" minWidth={0} width="100%">
    <Box display="flex" alignItems="center" flexWrap="wrap" gap="var(--ids-space-02)">
      {heading}{tools.actions}
    </Box>
    <Box display="flex" alignItems="center" flexWrap="wrap" gap="var(--ids-space-02)">
      {tools.search}{tools.selection}{tools.export}
    </Box>
  </Box>;
}

function TaskEmptyState({ reason, message, onReset }: DataGridEmptyStateProps) {
  const restore = React.useContext(Restore);
  return <>
    <strong>{message}</strong>
    {reason === 'noResults'
      ? <Button variant="outline" onClick={onReset}>조건 초기화</Button>
      : <Button variant="outline" onClick={restore}>예제 작업 복원</Button>}
  </>;
}

function TaskPages({ label, page, pageCount, canPrevious, canNext, onPageChange }: DataGridPaginationProps) {
  return <Box as="nav" aria-label={label} display="flex" alignItems="center" gap="var(--ids-space-02)" flexWrap="wrap">
    <Button variant="outline" disabled={!canPrevious} onClick={() => onPageChange(page - 1)}>이전</Button>
    <span>{page} / {pageCount}</span>
    <Button variant="outline" disabled={!canNext} onClick={() => onPageChange(page + 1)}>다음</Button>
  </Box>;
}

const modes: Record<string, DataGridSlots> = {
  all: { toolbar: TaskToolbar, emptyState: TaskEmptyState, pagination: TaskPages },
  toolbar: { toolbar: TaskToolbar },
  empty: { emptyState: TaskEmptyState },
  pages: { pagination: TaskPages },
};

function TaskGrid({ label, slots }: { label: string; slots?: DataGridSlots }) {
  const [rows, setRows] = React.useState(tasks);
  const [selected, setSelected] = React.useState<string[]>([]);
  const complete = () => {
    setRows(rows.filter(task => !selected.includes(task)));
    setSelected([]);
  };
  return <Restore.Provider value={() => setRows(tasks)}>
    <DataGrid label={label} rows={rows} getRowId={task => task}
      columns={[{ id: 'task', header: '작업', accessor: task => task, flex: 1 }]}
      slots={slots} selectable selectedRowIds={selected} onSelectedRowIdsChange={setSelected}
      classNames={{ search: 'task-search', row: 'task-row' }} exportable
      showDensityToggle={false} defaultPageSize={3} pageSizeOptions={[3, 6]}
      emptyMessage="남은 작업이 없습니다."
      toolbarActions={rows.length
        ? <Button disabled={!selected.length} onClick={complete}>선택 완료</Button>
        : !slots?.emptyState && <Button onClick={() => setRows(tasks)}>예제 작업 복원</Button>}
    />
  </Restore.Provider>;
}

export function TaskGrids() {
  const [mode, setMode] = React.useState('all');
  return <Box display="grid" gap="var(--ids-space-04)" gridTemplateColumns="minmax(0, 1fr)">
    <Segmented label="교체할 영역" value={mode} onValueChange={setMode} options={[
      { value: 'all', label: '세 영역' }, { value: 'toolbar', label: '툴바' },
      { value: 'empty', label: '빈 화면' }, { value: 'pages', label: '페이지 이동' },
    ]} />
    <Box display="grid" gap="var(--ids-space-04)" gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 440px), 1fr))">
      <TaskGrid label="기본 작업 목록" />
      <TaskGrid label="교체한 작업 목록" slots={modes[mode]} />
    </Box>
  </Box>;
}
