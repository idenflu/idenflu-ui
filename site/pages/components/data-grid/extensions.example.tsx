import * as React from 'react';
import { Chip, Button, DataGrid, IconButton, type DataGridColumn } from '@idenflu/idf-ui-react';
import { CircleDashedIcon, CircleDotIcon, CheckCircleIcon, UndoIcon, PlusIcon, CheckIcon } from '@idenflu/idf-ui-react/icons';

type Project = {id:string; name:string; owner:string; status:'진행 중'|'검토 중'|'준비 중'|'완료'};
const initialRows:Project[] = [
  {id:'extension-1',name:'디자인 시스템',owner:'김민수',status:'진행 중'},
  {id:'extension-2',name:'컴포넌트 가이드',owner:'이서연',status:'검토 중'},
  {id:'extension-3',name:'접근성 점검',owner:'박지훈',status:'준비 중'},
];
const statusAppearance = {
  '준비 중':{color:'neutral',icon:<CircleDashedIcon />},
  '진행 중':{color:'info',icon:<CircleDotIcon />},
  '검토 중':{color:'info',icon:<CircleDotIcon />},
  '완료':{color:'success',icon:<CheckCircleIcon />},
} as const;
const columns:DataGridColumn<Project>[] = [
  {id:'name',header:'프로젝트',accessor:row=>row.name,flex:1,minWidth:200,maxWidth:1200},
  {id:'owner',header:'담당자',accessor:row=>row.owner,width:120},
  {id:'status',header:'상태',accessor:row=>row.status,width:120,
    cell:row=><Chip color={statusAppearance[row.status].color}>{statusAppearance[row.status].icon}{row.status}</Chip>},
];

// loading은 실제 앱의 조회·저장 상태를 연결합니다.
export function ToolbarExtensionGrid({loading=false}:{loading?:boolean}) {
  const [rows,setRows] = React.useState(initialRows);
  const [selectedRowIds,setSelectedRowIds] = React.useState<string[]>([]);
  const [query,setQuery] = React.useState('');
  const [message,setMessage] = React.useState('확장 버튼은 예제에서 직접 구현합니다. 행을 선택해 완료 처리를 실행해보세요.');
  const serial = React.useRef(4);
  const addButton = React.useRef<HTMLButtonElement>(null);
  const reset = () => {
    // 샘플 복원입니다. 실제 앱에서는 조회 함수를 실행하고 결과를 rows에 반영하세요.
    setRows(initialRows);
    setSelectedRowIds([]);
    setQuery('');
    setMessage('샘플 데이터 3개를 복원했습니다.');
  };
  const add = () => {
    const number=serial.current++;
    setRows(current=>[...current,{id:`extension-${number}`,name:`새 프로젝트 ${number}`,owner:'김민수',status:'준비 중'}]);
    setMessage(`새 프로젝트 ${number}를 추가했습니다.`);
  };
  const completeSelected = () => {
    const selected=new Set(selectedRowIds);
    setRows(current=>current.map(row=>selected.has(row.id)?{...row,status:'완료'}:row));
    setMessage(`${selectedRowIds.length}개 프로젝트를 완료 처리했습니다.`);
    setSelectedRowIds([]);
    // 선택 작업 버튼이 사라지므로 상시 작업 버튼으로 포커스를 돌립니다.
    addButton.current?.focus();
  };
  return <>
    <DataGrid label="사용자 정의 도구 데이터그리드" rows={rows} columns={columns}
      getRowId={row=>row.id} getRowLabel={row=>row.name}
      loading={loading} searchable searchLabel="확장 예제 검색"
      query={query} onQueryChange={setQuery}
      selectable selectedRowIds={selectedRowIds} onSelectedRowIdsChange={setSelectedRowIds}
      defaultDensity="compact" toolbarSize="sm" toolbarOrder={['actions','search','selection']}
      exportable exportFileName="extension-projects.csv" pagination={false} maxHeight={320}
      toolbarActions={<>
        <IconButton label="확장 예제 데이터 초기화" variant="outline" disabled={loading}
          onClick={reset}><UndoIcon /></IconButton>
        <Button ref={addButton} variant="soft" disabled={loading} onClick={add}><PlusIcon />프로젝트 추가</Button>
      </>}
      selectionActions={<Button variant="outline" disabled={loading} onClick={completeSelected}>
        <CheckIcon />선택 완료 처리
      </Button>} />
    <p role="status">{message}</p>
  </>;
}
