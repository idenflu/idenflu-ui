import * as React from 'react';
import { DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';

type Request = {id:string; title:string; team:string; done:boolean};
const teams = ['디자인','개발','기획'];
const requests:Request[] = Array.from({length:24},(_,index)=>({
  id:`REQ-${String(index + 1).padStart(2,'0')}`, title:`검토 요청 ${index + 1}`,
  team:teams[index % teams.length], done:index % 8 === 4,
}));
const columns:DataGridColumn<Request>[] = [
  {id:'title',header:'요청',accessor:row=>row.title,flex:1,minWidth:180,filter:'text'},
  {id:'team',header:'담당 팀',accessor:row=>row.team,width:140,filter:'select',filterOptions:teams.map(value=>({value,label:value}))},
  {id:'state',header:'처리',accessor:row=>row.done ? '처리 완료' : '대기',width:120},
];
const isPending = (row:Request) => !row.done;

export function DataGridSelectionScopeDemo() {
  const [selected,setSelected] = React.useState<string[]>([]);
  return <Section id="data-grid-select-all-results" title="현재 페이지와 검색 결과 전체 선택"
    description="헤더 체크박스로 현재 페이지를 선택한 뒤 상단의 ‘검색 결과 전체 N건 선택’으로 범위를 넓힙니다. 처리 완료 행은 선택할 수 없습니다.">
    <ExampleFrame language="tsx" label="검색 결과 전체 선택 코드" code={selectionScopeExample}>
      <DeferredExample height={460}>
        <DataGrid label="일괄 처리 데이터그리드" rows={requests} columns={columns}
          getRowId={row=>row.id} getRowLabel={row=>row.title}
          selectable isRowSelectable={isPending} selectedRowIds={selected} onSelectedRowIdsChange={setSelected}
          showSelectAllResults searchLabel="일괄 처리 검색" defaultPageSize={5} pageSizeOptions={[5,10]}
          exportable exportFileName="review-requests.csv" maxHeight={360} />
      </DeferredExample>
      <p role="status" className="component-helper">선택 ID {selected.length}개{selected.length ? ` · ${selected.slice(0,3).join(', ')}${selected.length > 3 ? ` 외 ${selected.length - 3}개` : ''}` : ''}</p>
    </ExampleFrame>
    <p className="site-caption">키보드에서는 헤더 체크박스를 Space로 선택한 뒤 Shift+Tab을 여러 번 눌러 툴바의 ‘검색 결과 전체 21건 선택’ 버튼으로 이동하고 Enter로 실행합니다. 건수는 검색·필터 결과에 따라 바뀌며, 중간에 거치는 내보내기·도구 버튼 수가 화면 너비에 따라 달라 누르는 횟수도 달라집니다. 실행 후에는 같은 버튼이 ‘검색 결과 선택 해제’로 바뀝니다. 담당 팀 필터나 검색으로 결과를 좁힌 뒤 선택하면 그 결과에 속한 선택 가능한 행만 추가합니다.</p>
    <dl className="detail-list site-grid-guidelines">
      <div><dt>선택 범위</dt><dd>헤더 체크박스는 현재 페이지만 선택합니다. 검색 결과 전체 선택은 검색·열 필터를 통과하고 isRowSelectable이 허용한 행을 다른 페이지와 가상 스크롤로 보이지 않는 행까지 추가합니다. DataGrid에 전달한 rows만 대상이며 서버에서 아직 조회하지 않은 데이터는 포함하지 않습니다.</dd></div>
      <div><dt>개별 제외·해제</dt><dd>체크박스로 행을 개별 제외할 수 있습니다. 검색 결과 선택 해제는 현재 결과의 행만 해제하고, 툴바의 선택 해제는 모든 선택을 비웁니다.</dd></div>
      <div><dt>페이지·조건 변경</dt><dd>선택은 행 ID로 유지되며 페이지를 이동해도 바뀌지 않습니다. 검색어나 필터를 바꿔도 기존 선택을 자동으로 추가·제거하지 않으며, 새로 일치하는 행은 다시 선택해야 합니다.</dd></div>
      <div><dt>건수와 내보내기</dt><dd>상단 선택 건수, onSelectedRowIdsChange의 ID 수와 선택 행 내보내기 결과가 같습니다. 검색 결과 밖에 남은 선택도 포함합니다.</dd></div>
    </dl>
  </Section>;
}

export const selectionScopeExample = `import { useState } from 'react';
import { DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Request = { id: string; title: string; done: boolean };
const columns: DataGridColumn<Request>[] = [
  { id: 'title', header: '요청', accessor: row => row.title, filter: 'text', flex: 1 },
];

export function RequestGrid({ rows }: { rows: Request[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  return <DataGrid label="일괄 처리" rows={rows} columns={columns}
    getRowId={row => row.id} getRowLabel={row => row.title}
    selectable isRowSelectable={row => !row.done}
    selectedRowIds={selected} onSelectedRowIdsChange={setSelected}
    showSelectAllResults defaultPageSize={5} />;
}`;
