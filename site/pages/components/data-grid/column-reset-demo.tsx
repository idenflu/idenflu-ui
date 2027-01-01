import { DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';

type WorkRequest = {id:string; title:string; team:string; owner:string; status:string; budget:number; due:string};
const teams = ['프로덕트 디자인','플랫폼 개발','서비스 기획'];
const owners = ['김민수','이서연','박지훈','정수빈'];
const statuses = ['진행 중','검토 중','준비 중','완료'];
const titles = ['결제 화면 개편','알림 설정 정리','파트너 계약 갱신','접근성 점검','검색 품질 개선','권한 관리','리포트 자동화','고객 문의 분류'];
const rows:WorkRequest[] = titles.map((title,index) => ({
  id:`REQ-${String(index + 1).padStart(2,'0')}`, title,
  team:teams[index % teams.length], owner:owners[index % owners.length], status:statuses[index % statuses.length],
  budget:(index + 2) * 1200000, due:`2026-12-${String(index * 3 + 4).padStart(2,'0')}`,
}));
const money = new Intl.NumberFormat('ko-KR');
const columns:DataGridColumn<WorkRequest>[] = [
  {id:'title',header:'요청',accessor:row=>row.title,width:200,minWidth:160,filter:'text'},
  {id:'team',header:'담당 팀',accessor:row=>row.team,width:150,filter:'select',filterOptions:teams.map(value=>({value,label:value}))},
  {id:'owner',header:'담당자',accessor:row=>row.owner,width:120},
  {id:'status',header:'상태',accessor:row=>row.status,width:120,filter:'select',filterOptions:statuses.map(value=>({value,label:value}))},
  {id:'budget',header:'예산',accessor:row=>row.budget,width:150,align:'end',filter:'number',cell:row=>`${money.format(row.budget)}원`},
  {id:'due',header:'마감일',accessor:row=>row.due,width:130},
];
// 처음에는 예산과 마감일을 숨긴 구성으로 시작합니다.
const defaultHiddenColumnIds = ['budget','due'];

export function DataGridColumnResetDemo() {
  return <Section id="data-grid-column-reset" numbered={false} title="표시 열을 처음 구성으로 복원" description="표시 열에서 열을 숨기거나 예산·마감일을 표시한 뒤 ‘기본 열 복원’을 누르세요. 처음 숨긴 예산과 마감일은 다시 숨기고 나머지 열은 표시합니다.">
    <ExampleFrame
      language="tsx"
      label="표시 열 복원 데이터그리드 코드"
      code={`// 처음 숨긴 열이 ‘기본 열 복원’의 기준입니다.
<DataGrid
  label="요청 데이터그리드"
  rows={rows}
  columns={columns}
  getRowId={(row) => row.id}
  getRowLabel={(row) => row.title}
  selectable
  defaultPageSize={5}
  defaultHiddenColumnIds={["budget", "due"]}
/>`}
    >
      <DeferredExample height={420}>
        <DataGrid label="요청 데이터그리드" rows={rows} columns={columns} getRowId={row=>row.id} getRowLabel={row=>row.title}
          selectable searchLabel="요청 검색" defaultPageSize={5} pageSizeOptions={[5,10]}
          defaultHiddenColumnIds={defaultHiddenColumnIds} />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>복원 기준</dt><dd>처음 렌더링할 때 전달한 defaultHiddenColumnIds를 현재 열 목록에 적용합니다. 숨긴 열이 없었다면 모든 열을 표시하고, 지금 없는 열 ID는 무시합니다. 모든 열을 숨기도록 설정했어도 첫 열 하나는 표시합니다.</dd></div>
      <div><dt>유지하는 상태</dt><dd>검색어·필터·정렬·행 선택·현재 페이지와 직접 조절한 열 너비는 그대로 둡니다. 예산에 필터를 입력한 뒤 복원하면 예산 열은 숨겨지고 조건은 ‘숨긴 열 필터’에 표시됩니다.</dd></div>
      <div><dt>키보드</dt><dd>‘기본 열 복원’ 버튼은 팝업의 열 목록 뒤에 있으며 누른 뒤에도 팝업이 열려 있고 포커스가 버튼에 남습니다. Shift+Tab으로 열 목록에 돌아가 이어서 선택하고 Escape로 닫습니다.</dd></div>
    </dl>
  </Section>;
}
