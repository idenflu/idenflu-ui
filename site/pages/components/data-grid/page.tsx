import { ExampleSource } from "../../../components/ExampleSource";
import { ExpandableExample } from "../../../components/ExpandableExample";
import * as React from 'react';
import { Chip, CodeBlock, DataGrid, Progress, Segmented, Select, type DataGridCellEdit, type DataGridColumn, type DataGridSort } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample, DeferredExamples } from '../../../components/DeferredExample';
import { ReferenceTable } from '../field-api-table';
import { DataGridReference } from './api-reference';
import { DataGridToolbarDemos } from './toolbar-demos';
import { DataGridMultiFilterDemo } from './multi-filter-demo';
import { DataGridDateFilterDemo } from './date-filter-demo';
import {ProjectStatusChip} from '../../../status-definitions';
import {DataGridStatusDemos} from '../../foundations/icons/status-demos';
import { DataGridConditionalFormatDemo } from './conditional-format-demo';
import { DataGridFooterDemo } from './footer-demo';
import { DataGridSelectionScopeDemo } from './selection-scope-demo';
import { DataGridColumnResetDemo } from './column-reset-demo';
import { ServerDataGridDemo } from './server-demo';
import { DataGridColumnSettingsDemo } from './column-settings-demo';
import { DataGridColumnOrderDemo } from './column-order-demo';
import { DataGridPinnedEndDemo } from './pinned-end-demo';
import { DataGridColumnMenuDemo } from './column-menu-demo';
import { DataGridColumnGroupsDemo } from './column-groups-demo';
import { DataGridColumnVirtualDemo } from './column-virtual-demo';
import { DataGridCellSpansDemo } from './cell-spans-demo';
import { DataGridRowGroupsDemo } from './row-groups-demo';
import { DataGridSummaryDemo } from './summary-demo';
import { DataGridViewsDemo } from './views-demo';
import { DataGridStorageDemo } from './storage-demo';
import { DataGridCellEditorsDemo } from './cell-editors-demo';
import { DataGridAsyncEditDemo } from './async-edit-demo';
import { DataGridNumberFormatDemo, DataGridValueSetterDemo } from './number-format-demo';
import { DataGridExportValuesDemo } from './export-values-demo';
import { DataGridExportColumnsDemo } from './export-columns-demo';
import { DataGridSlotsDemo } from './slots-demo';
import { DataGridCardsDemo } from './cards-demo';
import { DataGridTruncateDemo } from './truncate-demo';
import { DataGridSortOrderDemo } from './sort-order-demo';
import { DataGridLinesDemo } from './lines-demo';
import { DataGridPlaygroundDemos } from './playground-demo';

type Project = {
  id:string; name:string; team:string; owner:string | null;
  status:'준비 중'|'진행 중'|'검토 중'|'완료'|'보류'; progress:number; budget:number; due:string;
};
const names = [
  '디자인 시스템 v2', '모바일 앱 온보딩', '관리자 대시보드', '브랜드 가이드 개편',
  '결제 경험 개선', '글로벌 서비스 — 다국어 콘텐츠와 지역별 접근성 가이드',
  '고객 피드백 분석', '파트너 포털', '알림 센터', '권한과 역할 관리',
  '프로젝트 아카이브', '컴포넌트 문서화', '검색 품질 개선', '파일 공유',
  '멤버 초대 흐름', '워크스페이스 설정', '고객 지원 센터', '리포트 자동화',
  '데이터 마이그레이션', '보안 설정', '접근성 점검', '사용량 분석',
  '연간 캠페인 운영', '팀 협업 도구',
];
const projectAreas = ['계정','주문','배송','정산','청구','인증','예약','구독','콘텐츠','활동 피드','파트너 지원','사용자 프로필'];
const projectWork = ['흐름 개선','기능 확장','운영 정비','품질 점검','접근성 개선','성능 최적화','화면 개편','운영 자동화'];
const projectNames = [...names, ...Array.from({length:projectAreas.length * projectWork.length}, (_,index) =>
  `${projectAreas[index % projectAreas.length]} ${projectWork[Math.floor(index / projectAreas.length)]}`)];
const statuses:Project['status'][] = ['진행 중','준비 중','검토 중','완료','보류'];
const teams = ['프로덕트 디자인','플랫폼 개발','서비스 기획','브랜드 디자인'];
const owners = ['김민수','이서연','박지훈','정수빈',null];
const projects:Project[] = projectNames.map((name,index) => ({
  id:`PRJ-${String(index + 1).padStart(3,'0')}`, name,
  team:teams[index % teams.length], owner:owners[index % owners.length],
  status:statuses[index % statuses.length], progress:index % 5 === 3 ? 100 : (index * 13) % 100,
  budget:index === 0 ? 0 : (index + 1) * 175000,
  due:`2026-${index % 2 ? '12' : '11'}-${String(index % 26 + 3).padStart(2,'0')}`,
}));
const money = new Intl.NumberFormat('ko-KR');
// card: what a narrow grid shows on each card. Hidden columns can still be searched, sorted and filtered.
const projectColumns:DataGridColumn<Project>[] = [
  {id:'name',header:'프로젝트',accessor:row=>row.name,width:260,minWidth:160,pinned:'start',filter:'text',card:'title',cell:row=><div className="site-grid-project"><strong>{row.name}</strong><small>{row.id}</small></div>},
  {id:'team',header:'담당 팀',accessor:row=>row.team,width:144,filter:'select',filterOptions:teams.map(value=>({value,label:value})),card:'hidden'},
  {id:'owner',header:'담당자',accessor:row=>row.owner,width:112,filter:'text',cell:row=>row.owner ?? <span style={{color:'var(--ids-text-secondary)'}}>미지정</span>},
  {id:'status',header:'상태',accessor:row=>row.status,width:120,filter:'select',filterOptions:statuses.map(value=>({value,label:value})),card:'aside',cell:row=><ProjectStatusChip value={row.status} />},
  {id:'progress',header:'진행률',accessor:row=>row.progress,width:134,align:'end',filter:'number',card:'hidden',cell:row=><div className="site-grid-progress"><span>{row.progress}%</span><Progress value={row.progress} max={100} aria-label={`${row.name} 진행률`} /></div>},
  {id:'budget',header:'예산',accessor:row=>row.budget,width:260,align:'end',filter:'number',filterGrouping:true,card:'hidden',cell:row=>`${money.format(row.budget)}원`},
  {id:'due',header:'마감일',accessor:row=>row.due,width:128,filter:'text'},
];
const responsiveColumns:DataGridColumn<Project>[] = [
  {id:'name',header:'프로젝트',accessor:row=>row.name,flex:2,minWidth:180,pinned:'start'},
  {id:'team',header:'담당 팀',accessor:row=>row.team,flex:1,minWidth:120,maxWidth:260},
  {id:'owner',header:'담당자',accessor:row=>row.owner,width:'25%',minWidth:110,maxWidth:300,cell:row=>row.owner ?? <span style={{color:'var(--ids-text-secondary)'}}>미지정</span>},
  {id:'status',header:'상태',accessor:row=>row.status,width:120,minWidth:120,maxWidth:120,resizable:false,cell:row=><ProjectStatusChip value={row.status} />},
];

const virtualProject = (index:number):Project => ({
  ...projects[index % names.length],
  id:`ROW-${String(index + 1).padStart(5,'0')}`,
  name:`가상 프로젝트 ${String(index + 1).padStart(5,'0')}`,
  progress:index % 101,
  budget:(index + 1) * 25000,
});
const virtualProjects:Project[] = Array.from({length:10000},(_,index)=>virtualProject(index));
const virtualColumns:DataGridColumn<Project>[] = [
  {id:'name',header:'프로젝트',accessor:row=>row.name,width:260,minWidth:160,pinned:'start',filter:'text',editable:true,validate:value=>value.trim().length >= 2 ? undefined : '프로젝트 이름은 2자 이상 입력해주세요.',cell:row=><div className="site-grid-project"><strong>{row.name}</strong><small>{row.id}</small>{Number(row.id.slice(4)) % 37 === 0 && <small>여러 줄의 설명도 행 높이에 반영합니다. 열 너비를 조절해 줄바꿈을 확인하세요.</small>}</div>},
  ...projectColumns.slice(1),
];

type Task = {id:string; name:string; owner:string; hours:number; locked:boolean};
const initialTasks:Task[] = [
  {id:'TASK-01',name:'토큰 사용 기준 정리',owner:'김민수',hours:12,locked:false},
  {id:'TASK-02',name:'입력 컴포넌트 접근성 점검',owner:'이서연',hours:8,locked:false},
  {id:'TASK-03',name:'문서 예시 작성',owner:'박지훈',hours:16,locked:false},
  {id:'TASK-04',name:'배포된 가이드 보관',owner:'정수빈',hours:4,locked:true},
];
const taskColumns:DataGridColumn<Task>[] = [
  {id:'name',header:'작업 이름',accessor:row=>row.name,width:300,minWidth:200,editable:row=>!row.locked,validate:value=>value.trim().length >= 2 ? undefined : '작업 이름은 2자 이상 입력해주세요.'},
  {id:'owner',header:'담당자',accessor:row=>row.owner,width:160,editable:row=>!row.locked,validate:value=>value.trim() ? undefined : '담당자를 입력해주세요.'},
  {id:'hours',header:'예상 시간',accessor:row=>row.hours,width:190,align:'end',editable:row=>!row.locked,editor:'number',validate:value=>value.trim() && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 160 ? undefined : '0~160 사이의 시간을 입력해주세요.',cell:row=>`${row.hours}시간`},
  {id:'locked',header:'편집 권한',accessor:row=>row.locked ? '읽기 전용' : '편집 가능',width:150,resizable:false,cell:row=><Chip color={row.locked ? 'neutral' : 'primary'}>{row.locked ? '읽기 전용' : '편집 가능'}</Chip>},
];

export function DataGridDemos() {
  const [selected,setSelected] = React.useState<string[]>([]);
  const [sortModel,setSortModel] = React.useState<DataGridSort[]>([{columnId:'name',direction:'asc'}]);
  const [tasks,setTasks] = React.useState(initialTasks);
  const [notice,setNotice] = React.useState('셀의 편집 버튼으로 값을 수정할 수 있습니다.');
  const [state,setState] = React.useState('loading');
  const [previewWidth,setPreviewWidth] = React.useState('fluid');
  const [heightRowCount,setHeightRowCount] = React.useState('3');
  const [virtualRows,setVirtualRows] = React.useState(virtualProjects);
  const [virtualCount,setVirtualCount] = React.useState(10000);
  const [virtualDensity,setVirtualDensity] = React.useState<'default'|'compact'>('default');
  const [virtualSelected,setVirtualSelected] = React.useState<string[]>([]);
  const [virtualNotice,setVirtualNotice] = React.useState('프로젝트 이름을 편집하고 멀리 스크롤해도 입력 중인 값을 유지합니다.');
  const largeRows = React.useMemo(()=>virtualRows.slice(0,virtualCount),[virtualRows,virtualCount]);
  const editTask = ({rowId,columnId,value}:DataGridCellEdit<Task>) => {
    setTasks(current=>current.map(row=>row.id === rowId ? {...row,[columnId]:columnId === 'hours' ? Number(value) : value.trim()} : row));
    setNotice(`${rowId}의 ${taskColumns.find(column=>column.id === columnId)?.header} 값을 변경했습니다.`);
  };
  return <DeferredExamples>
    <Section title="프로젝트 데이터그리드" className="site-expandable-heading" description="좁은 화면에서는 프로젝트마다 카드로 표시합니다.">

      <ExampleFrame
        language="tsx"
        label="프로젝트 데이터그리드 코드"
        code={`// Project, projects, teams, statuses는 앱의 타입과 데이터입니다.
const statusColors = {
  "준비 중": "neutral", "진행 중": "info", "검토 중": "info", "완료": "success", "보류": "neutral",
} as const;
const money = new Intl.NumberFormat("ko-KR");

const columns: DataGridColumn<Project>[] = [
  // 표에서는 왼쪽에 고정하고, 카드에서는 제목으로 표시합니다.
  { id: "name", header: "프로젝트", accessor: (row) => row.name, width: 260, minWidth: 160, pinned: "start", filter: "text", card: "title" },
  // 카드에는 표시하지 않지만 검색, 정렬, 필터에는 사용합니다.
  { id: "team", header: "담당 팀", accessor: (row) => row.team, width: 144, filter: "select",
    filterOptions: teams.map((value) => ({ value, label: value })), card: "hidden" },
  // card를 생략한 열은 카드에서 열 제목과 값으로 표시합니다.
  { id: "owner", header: "담당자", accessor: (row) => row.owner, width: 112, filter: "text", cell: (row) => row.owner ?? "미지정" },
  { id: "status", header: "상태", accessor: (row) => row.status, width: 120, filter: "select",
    filterOptions: statuses.map((value) => ({ value, label: value })), card: "aside",
    cell: (row) => <Chip color={statusColors[row.status]}>{row.status}</Chip> },
  { id: "progress", header: "진행률", accessor: (row) => row.progress, width: 134, align: "end", filter: "number", card: "hidden",
    cell: (row) => <>{row.progress}% <Progress value={row.progress} max={100} aria-label={row.name + " 진행률"} /></> },
  { id: "budget", header: "예산", accessor: (row) => row.budget, width: 260, align: "end", filter: "number", filterGrouping: true, card: "hidden",
    cell: (row) => money.format(row.budget) + "원" },
  { id: "due", header: "마감일", accessor: (row) => row.due, width: 128, filter: "text" },
];

const [selected, setSelected] = useState<string[]>([]);
const [sortModel, setSortModel] = useState<DataGridSort[]>([{ columnId: "name", direction: "asc" }]);

<DataGrid
  label="프로젝트 데이터그리드"
  hideLabel
  rows={projects}
  columns={columns}
  getRowId={(row) => row.id}
  getRowLabel={(row) => row.name}
  selectable
  selectedRowIds={selected}
  onSelectedRowIdsChange={setSelected}
  showSelectAllResults
  searchLabel="프로젝트 검색"
  defaultPageSize={5}
  pageSizeOptions={[5, 10, 20, 50, 100]}
  sortModel={sortModel}
  onSortModelChange={setSortModel}
  exportable
  exportFormats={["csv", "xlsx"]}
  exportFileName="idenflu-projects.csv"
  maxHeight={480}
  // 그리드가 480px보다 좁으면 카드로 표시합니다.
  cardBreakpoint={480}
/>`}
      >
        <DeferredExample eager height={620}>
          <ExpandableExample label="프로젝트 데이터그리드">
            <DataGrid label="프로젝트 데이터그리드" hideLabel rows={projects} columns={projectColumns}
              getRowId={row=>row.id} getRowLabel={row=>row.name} selectable
              selectedRowIds={selected} onSelectedRowIdsChange={setSelected} showSelectAllResults
              searchLabel="프로젝트 검색" defaultPageSize={5} pageSizeOptions={[5,10,20,50,100]}
              sortModel={sortModel} onSortModelChange={setSortModel}
              exportable exportFormats={['csv','xlsx']} exportFileName="idenflu-projects.csv" maxHeight={480} cardBreakpoint={480} />
          </ExpandableExample>
        </DeferredExample>
        <p role="status" className="component-helper">정렬: {sortModel.length ? sortModel.map((sort,index)=>`${index+1}. ${projectColumns.find(column=>column.id===sort.columnId)?.header} ${sort.direction === 'asc' ? '오름차순' : '내림차순'}`).join(' · ') : '원래 순서'}</p>
      </ExampleFrame>
      <p className="site-caption">표에서는 가로로 스크롤해도 프로젝트 이름이 왼쪽에 고정됩니다. 고정한 열을 빼고 남는 자리가 좁으면 고정을 풀어 다른 열을 볼 수 있게 합니다.</p>
      <p className="site-caption">그리드가 480px보다 좁으면 카드에 프로젝트 이름과 상태, 담당자, 마감일을 표시합니다. 정렬 기준은 카드 위에서 고르고 열 필터는 도구 모음의 ‘컬럼 필터’로 엽니다. 담당 팀, 진행률, 예산은 카드에 나오지 않지만 정렬과 필터에는 사용할 수 있습니다. <a href="#/components/data-grid?section=data-grid-cards">카드 표시 설정</a></p>
      <p className="site-caption">넓게 보기는 문서 위에 예제만 화면 너비로 펼쳐 여러 열을 함께 비교합니다. 검색어·정렬·선택과 가로 스크롤 위치를 유지하며 닫기 또는 Esc로 원래 위치에 돌아옵니다.</p>
      <p className="site-caption">상단의 행 간격 아이콘으로 밀도를 전환합니다. 표에서는 열 제목을 Shift+클릭해 정렬 조건을 추가하고, 열 경계를 드래그하거나 방향키로 눌러 너비를 조절합니다.</p>
      <p className="site-caption">행이나 카드, 체크박스를 클릭해 선택합니다. 전체 선택은 현재 페이지에 적용하며, 페이지를 모두 선택하면 나타나는 ‘검색 결과 전체 N건 선택’으로 검색·필터 결과 전체를 선택합니다. 다른 페이지와 검색 결과에서도 선택을 유지합니다. CSV와 Excel(.xlsx)은 표시 중인 열을 사용하며 검색 결과 전체와 선택한 행을 구분해 내려받습니다. 그리드 너비가 600px 이하이면 내보내기 메뉴에서 파일 형식을 고릅니다.</p>
      <p className="site-caption">예산은 최솟값과 최댓값을 입력하면 바로 반영됩니다. filterGrouping을 켜면 입력창에만 천 단위 쉼표가 표시됩니다.</p>
      <p className="site-caption">필터를 입력한 열을 표시 열에서 숨겨도 조건은 유지됩니다. 툴바 아래 ‘숨긴 열 필터’(카드에서는 ‘적용한 필터’)에 ‘프로젝트 · 디자인 시스템’처럼 열 이름과 조건을 표시하며, X 버튼(Tab 후 Enter·Space)으로 해당 조건만 해제합니다. 열을 다시 표시하면 필터 입력에 같은 값이 나타납니다.</p>
    </Section>
    <Section id="data-grid-usage" numbered={false} title="사용 기준" description="일반 테이블은 읽기 중심의 표에, 데이터그리드는 검색·열 조작·선택·편집이 결합된 목록에 사용합니다.">
      <h3 className="site-example-title">조회 방식 선택</h3>
      <p>전체 행을 <code>rows</code>에 넘기면 브라우저에서 검색·필터·정렬과 페이지 이동을 처리합니다. 행이 많으면 <a className="foundation-token-link" href="#/components/data-grid?section=doc-components-data-grid-section-7">가상 스크롤</a>로 화면 근처의 행만 그릴 수 있습니다.</p>
      <p>서버에서 한 페이지씩 받는다면 <a className="foundation-token-link" href="#/components/data-grid?section=data-grid-server">서버 조회 예제</a>처럼 <code>server</code>에 전체 건수와 요청 조건을 함께 넘기세요. 247건 중 3페이지의 10행을 넘기면 ‘21–30 / 247개 항목’으로 표시합니다. <code>server</code>를 생략하면 받은 10행이 전체 결과입니다.</p>
      <dl className="detail-list site-grid-guidelines">
        <div><dt>필터와 정렬</dt><dd>검색과 열별 필터는 AND로 적용합니다. 클릭은 단일 정렬, Shift+클릭은 다중 정렬입니다. 오름차순 → 내림차순 → 해제 순서이며 숫자는 정렬 우선순위입니다. null, undefined, 빈 문자열, NaN은 빈 값으로 보고 정렬 방향과 관계없이 각 조건의 마지막에 표시합니다. 빈 값끼리는 다음 정렬 조건을 따릅니다.</dd></div>
        <div><dt>행 선택</dt><dd>행의 일반 영역 또는 체크박스로 선택합니다. Shift+클릭하면 직전에 바꾼 행부터 클릭한 행까지 현재 표시 순서대로 한 번에 선택하거나 해제합니다. 범위는 현재 페이지 안에서만 적용하며 선택할 수 없는 행은 건너뜁니다. 편집 버튼·링크·입력 컨트롤과 텍스트 드래그는 선택을 변경하지 않습니다. selectOnRowClick을 false로 설정하면 체크박스로만 선택합니다.</dd></div>
        <div><dt>키보드</dt><dd>Tab으로 컨트롤을 탐색합니다. 열 경계에서 ←·→는 10px, Shift와 함께 누르면 1px씩 조절하며 Home·End는 최소·최대 너비로 이동합니다. Enter는 원래 너비 설정을 복구합니다.</dd></div>
        <div><dt>데이터 연결</dt><dd>행은 고유하고 안정적인 ID가 필요합니다. 바로 반영할 때는 onCellEdit에서, 서버에 저장할 때는 onCellSave에서 성공한 뒤 rows를 갱신합니다.</dd></div>
        <div><dt>가상 스크롤</dt><dd>virtualized를 켜면 화면 근처 행과 입력·포커스 유지에 필요한 행을 렌더링합니다. 기본은 페이지 이동 없이 전체 검색 결과를 스크롤하며, pagination을 지정하면 페이지 이동과 함께 사용할 수 있습니다.</dd></div>
        <div><dt>처리 범위</dt><dd>virtualized는 렌더링할 행을, <a className="foundation-token-link" href="#/components/data-grid?section=data-grid-column-virtual">virtualizedColumns</a>는 렌더링할 열을 줄입니다. 검색·정렬 계산과 데이터 메모리는 줄이지 않습니다. 피벗과 스프레드시트식 셀 범위 선택은 포함하지 않습니다.</dd></div>
        <div><dt>소계와 합계</dt><dd>흩어진 행을 부서나 거래처로 모아 볼 때는 <a className="foundation-token-link" href="#/components/data-grid?section=data-grid-row-groups">행 그룹</a>을, 앱이나 서버에서 순서와 소계를 이미 만든 정산표는 <a className="foundation-token-link" href="#/components/data-grid?section=data-grid-cell-spans">셀 병합</a>을 사용합니다. 표 전체의 합계는 <a className="foundation-token-link" href="#/components/data-grid?section=data-grid-summary">집계 행</a>으로 표시합니다.</dd></div>
        <div><dt>읽기 위주의 표</dt><dd>검색·정렬·선택·편집 없이 값을 읽고 비교하는 표는 <a className="foundation-token-link" href="#/components/table">Table</a>을 사용합니다.</dd></div>
        <div><dt>화면 구성</dt><dd>조회 조건과 함께 쓰는 목록은 <a className="foundation-token-link" href="#/patterns/project-list">조회와 목록</a>에서, 고른 행을 한 번에 바꾸는 흐름은 <a className="foundation-token-link" href="#/patterns/bulk-actions">일괄 처리</a>에서 확인합니다.</dd></div>
      </dl>
    </Section>
    <DataGridPlaygroundDemos />
    <DataGridLinesDemo />
    <DataGridStatusDemos />
    <Section id="data-grid-height-demo" title="고정 높이와 flex 배치" description="그리드 높이가 행보다 클 때의 본문과 스크롤을 확인합니다.">
      <ExampleFrame
        language="css"
        label="고정 높이와 flex 배치 CSS"
        code={`/* 고정 높이 */
.fixed-grid { height: 480px; }
/* 부모 높이가 정해진 flex 배치 */
.grid-container { height: 520px; display: flex; flex-direction: column; min-height: 0; }`}
      >
        <div className="site-row"><Segmented label="높이 예시 행 수" size="sm" value={heightRowCount} onValueChange={setHeightRowCount} options={[{value:'3',label:'3개'},{value:'20',label:'20개'}]} /></div>
        <DeferredExample height={560}>
          <div className="site-grid-height-examples">
            <div><h3>고정 높이</h3><DataGrid className="site-grid-height-fixed" label="고정 높이 데이터그리드"
              rows={projects.slice(0,Number(heightRowCount))} columns={responsiveColumns.slice(0,2)} getRowId={row=>row.id}
              searchable={false} showColumnVisibility={false} pagination={false} /></div>
            <div><h3>Flex로 남은 높이 채우기</h3><div className="site-grid-height-flex-container">
              <p className="site-caption">상위 영역</p>
              <DataGrid fillHeight label="Flex 높이 데이터그리드"
                rows={projects.slice(0,Number(heightRowCount))} columns={responsiveColumns.slice(0,2)} getRowId={row=>row.id}
                searchable={false} showColumnVisibility={false} pagination={false} />
            </div></div>
          </div>
        </DeferredExample>
      </ExampleFrame>
      <p className="site-caption">데이터 행은 내용에 맞는 높이를 유지하므로 행이 적으면 본문 아래에 빈 공간이 남습니다. 행이 많으면 본문 안에서 스크롤합니다. maxHeight는 전체 그리드가 아닌 표 뷰포트의 최대 높이입니다.</p>
      <CodeBlock language="tsx" aria-label="고정 높이와 flex 배치 코드" copy code={`<DataGrid className="fixed-grid" label="고정 높이 목록" rows={rows} columns={columns} getRowId={row => row.id} />
<div className="grid-container">
  <DataGrid fillHeight label="Flex 목록" rows={rows} columns={columns} getRowId={row => row.id} />
</div>`} />
    </Section>
    <DataGridMultiFilterDemo />
    <DataGridDateFilterDemo />
    <DataGridConditionalFormatDemo />
    <DataGridFooterDemo />
    <DataGridSlotsDemo />
    <Section title="셀 편집과 값 바인딩" description="텍스트·숫자 편집, 입력 검증과 읽기 전용 행을 비교합니다. 저장한 값은 React 상태에 반영되어 다시 검색·정렬할 수 있습니다.">
      <ExampleSource id="doc-components-data-grid-section-19" code={dataGridUsage}>
        <DeferredExample height={340}>
          <DataGrid label="작업 편집 데이터그리드" rows={tasks} columns={taskColumns}
            className="site-grid-edit-example"
            getRowId={row=>row.id} getRowLabel={row=>row.name} onCellEdit={editTask}
            searchable={false} showColumnVisibility={false} defaultPageSize={5} pageSizeOptions={[5,10]} />
        </DeferredExample>
        <p role="status" className="component-helper">{notice}</p>
      </ExampleSource>
      <p className="site-caption">Enter 또는 저장 버튼으로 확정하고 Escape 또는 취소 버튼으로 되돌립니다. 검증 오류는 셀 안에 표시합니다. 마지막 행은 읽기 전용입니다.</p>
      <p className="site-caption">값을 바꾼 채 다른 셀을 편집하거나 검색·필터·정렬·페이지를 바꾸면 이동하지 않고 편집 중인 셀로 포커스를 돌려 저장하거나 취소하도록 안내합니다. 검색어나 필터를 입력하던 중이면 입력하던 글자가 셀에 섞이지 않도록 편집기 전체에 포커스를 둡니다. 값을 바꾸지 않았다면 바로 이동합니다.</p>
      <p className="site-caption">이 동기 편집 예제에서는 앱이 편집 중인 행을 rows에서 지우거나 loading·error, 제어 중인 검색·필터·정렬·페이지를 바꿔 그 행이 보이지 않으면 편집을 끝내고 입력한 값을 버립니다. 이때 onCellEdit은 호출하지 않으며, 편집기에 있던 포커스는 표로 옮깁니다. 행이 남아 있으면 다른 값이 갱신돼도 입력한 값을 유지합니다.</p>
    </Section>
    <Section title="가상 스크롤" description="최대 50,000행 중 화면 근처의 행만 렌더링합니다. 데이터 수와 밀도를 바꾸고, 세로 스크롤바 드래그·검색·열 조절·선택·편집을 함께 확인하세요.">
      <ExampleFrame
        language="tsx"
        label="가상 스크롤 코드"
        code={`const [density, setDensity] = useState<"default" | "compact">("default");
const [selected, setSelected] = useState<string[]>([]);

<DataGrid
  label="대용량 데이터그리드"
  rows={rows}
  columns={columns}
  getRowId={(row) => row.id}
  getRowLabel={(row) => row.name}
  virtualized={{ estimateRowHeight: density === "compact" ? 61 : 73, overscan: 8 }}
  maxHeight={420}
  density={density}
  onDensityChange={setDensity}
  selectable
  selectedRowIds={selected}
  onSelectedRowIdsChange={setSelected}
  exportable
  exportFormats={["csv", "xlsx"]}
/>`}
      >
        <div className="site-grid-virtual-toolbar"><Select label="가상 스크롤 데이터 수" value={String(virtualCount)} onValueChange={value=>{
          const count=Number(value);setVirtualCount(count);
          setVirtualRows(current=>current.length >= count ? current : [...current,...Array.from({length:count-current.length},(_,index)=>virtualProject(current.length+index))]);
        }} options={[{value:'100',label:'100개'},{value:'1000',label:'1,000개'},{value:'10000',label:'10,000개'},{value:'50000',label:'50,000개'}]} /></div>
        <DeferredExample height={620}>
          <ExpandableExample label="대용량 데이터그리드">
            <DataGrid label="대용량 데이터그리드" rows={largeRows} columns={virtualColumns}
              getRowId={row=>row.id} getRowLabel={row=>row.name}
              virtualized={{estimateRowHeight:virtualDensity === 'compact' ? 61 : 73,overscan:8}} maxHeight={420} density={virtualDensity} onDensityChange={setVirtualDensity}
              selectable selectedRowIds={virtualSelected} onSelectedRowIdsChange={setVirtualSelected}
              searchLabel="대용량 데이터 검색" exportable exportFormats={['csv','xlsx']} exportFileName="idenflu-virtual-projects.csv"
              onCellEdit={({rowId,value})=>{
                setVirtualRows(current=>current.map(row=>row.id === rowId ? {...row,name:value.trim()} : row));
                setVirtualNotice(`${rowId}의 프로젝트 이름을 변경했습니다.`);
              }} />
          </ExpandableExample>
        </DeferredExample>
        <p role="status" className="component-helper">{virtualNotice}</p>
      </ExampleFrame>
      <p className="site-caption">가상 스크롤의 전체 선택은 검색 결과 전체에 적용합니다. CSV와 Excel(.xlsx)도 화면 밖의 결과를 포함합니다. 행의 높이는 실제 콘텐츠에 맞춰 측정하며 검색·정렬은 전달한 데이터 전체를 브라우저에서 처리합니다.</p>
    </Section>
    <Section title="로딩·빈 데이터·오류" description="조회 상태에 맞는 안내를 그리드 안에 표시합니다. 오류에서 다시 시도하거나 조건을 초기화하면 샘플 데이터를 표시합니다.">
      <ExampleFrame
        language="tsx"
        label="로딩·빈 데이터·오류 코드"
        code={`<DataGrid
  label="조회 상태 데이터그리드"
  rows={rows}
  columns={columns}
  getRowId={(row) => row.id}
  searchable={false}
  showColumnVisibility={false}
  loading={status === "loading"}
  error={status === "error" ? "프로젝트를 불러오지 못했습니다. 연결을 확인해주세요." : undefined}
  onRetry={load}
  emptyMessage="아직 등록한 프로젝트가 없습니다."
  externalConditions={{
    // 등록된 자료가 있는데 조건 때문에 비었을 때만 true입니다.
    active: registeredCount > 0 && hasAppliedFilters,
    onReset: resetFiltersAndLoad,
  }}
/>`}
      >
        <div className="site-row"><Segmented label="데이터그리드 조회 상태" value={state} onValueChange={setState} options={[{value:'loading',label:'로딩'},{value:'empty',label:'빈 데이터'},{value:'filtered',label:'외부 조건 결과 없음'},{value:'error',label:'오류'},{value:'success',label:'조회 완료'}]} /></div>
        <DeferredExample height={300}>
          <DataGrid label="조회 상태 데이터그리드" rows={state === 'empty' || state === 'filtered' ? [] : projects.slice(0,3)}
            className="site-grid-state-example"
            columns={projectColumns.slice(0,3).map(column=>({...column,filter:undefined,pinned:undefined}))}
            getRowId={row=>row.id} searchable={false} showColumnVisibility={false}
            loading={state === 'loading'} error={state === 'error' ? '프로젝트를 불러오지 못했습니다. 연결을 확인해주세요.' : undefined}
            onRetry={()=>setState('success')} emptyMessage="아직 등록한 프로젝트가 없습니다."
            externalConditions={{active:state === 'filtered',onReset:()=>setState('success')}} />
        </DeferredExample>
      </ExampleFrame>
      <h3>그리드 밖의 조회 조건</h3>
      <ul className="site-stack">
        <li>FilterBar처럼 그리드 밖에서 조건을 적용하면 그리드는 이미 걸러진 rows만 받습니다. <code>externalConditions</code>를 전달해야 등록된 자료가 없는 상태와 조건에 맞는 결과가 없는 상태를 구분합니다. 생략하면 그리드의 검색과 열 필터만으로 구분합니다.</li>
        <li><code>active</code>는 입력 중인 값이 아니라 지금 표시하는 결과에 적용한 조건으로 정합니다. 등록된 자료가 하나도 없으면 조건을 지워도 결과가 없으므로 <code>false</code>를 전달합니다.</li>
        <li>결과 없음 안내의 조건 초기화는 그리드의 검색과 열 필터를 지운 다음 <code>onReset</code>을 한 번 호출합니다. 지울 그리드 조건이 없으면 onQueryChange와 onFiltersChange는 호출하지 않습니다. 툴바의 검색·필터 초기화는 그리드의 조건만 지웁니다.</li>
        <li>서버 조회에서 두 조건을 함께 쓰면 onRequestChange와 onReset이 이어서 호출됩니다. 바뀐 상태를 기준으로 한 번 요청하도록 만들고, 외부 조건을 지울 때 첫 페이지로 옮기는 일은 앱에서 처리합니다.</li>
        <li>전체 화면의 구성은 <a href="#/patterns/project-list">조회와 목록</a>에서 확인합니다.</li>
      </ul>
      <h3>그리드와 앱의 역할</h3>
      <ul className="site-stack">
        <li><strong>그리드</strong>는 조회 중이거나 실패했을 때 제목의 건수를 ‘이전 조회 14개 항목’처럼 표시합니다. 선택한 행이 있으면 선택 건수를 유지합니다. 다시 시도 버튼이 사라지면 포커스를 표로 옮기고, 다시 실패하면 새 버튼으로 옮깁니다. 사용자가 그사이 옮긴 포커스는 그대로 둡니다.</li>
        <li><strong>앱</strong>은 loading과 error를 요청에 맞게 바꾸고, 실패해도 rows를 지우지 않습니다. 재시도는 마지막으로 적용한 조건으로 한 번 요청하고, 늦게 온 이전 응답은 버립니다. 중복 요청을 막으려면 onRetry에서 바로 loading을 켭니다.</li>
        <li><strong>이전 버전에서 바뀐 점</strong>: 전에는 조회 중에도 이전 건수를 새 결과처럼 표시했고, 다시 시도한 뒤의 포커스를 앱에서 옮겨야 했습니다. onRetry에서 focus를 직접 호출하던 코드는 지워도 됩니다. 앱이 먼저 옮긴 포커스는 그리드가 바꾸지 않습니다.</li>
      </ul>
    </Section>
    <Section title="반응형 열 너비" description="상태는 120px, 담당자는 25%, 프로젝트와 담당 팀은 남은 공간을 2:1로 나눕니다. 화면이 좁아지면 최소 너비를 유지하고 표 안에서 가로로 스크롤합니다.">
      <ExampleFrame
        language="tsx"
        label="반응형 열 너비 코드"
        code={`const columns: DataGridColumn<Project>[] = [
  { id: "name", header: "프로젝트", accessor: (row) => row.name, flex: 2, minWidth: 180, pinned: "start" },
  { id: "team", header: "담당 팀", accessor: (row) => row.team, flex: 1, minWidth: 120, maxWidth: 260 },
  { id: "owner", header: "담당자", accessor: (row) => row.owner, width: "25%", minWidth: 110, maxWidth: 300 },
  { id: "status", header: "상태", accessor: (row) => row.status, width: 120, resizable: false },
];

<DataGrid
  label="반응형 열 너비 데이터그리드"
  rows={rows}
  columns={columns}
  getRowId={(row) => row.id}
  selectable
  searchable={false}
  pagination={false}
  maxHeight={320}
/>`}
      >
        <div className="site-row"><Segmented label="열 너비 예시 폭" size="sm" value={previewWidth} onValueChange={setPreviewWidth} options={[{value:'fluid',label:'화면에 맞춤'},{value:'720',label:'720px'},{value:'480',label:'480px'}]} /></div>
        <div role="group" aria-label="열 너비 미리보기" style={{inlineSize:'100%',maxInlineSize:previewWidth === 'fluid' ? '100%' : `${previewWidth}px`,minInlineSize:0}}>
          <DeferredExample height={360}>
            <DataGrid label="반응형 열 너비 데이터그리드" rows={projects.slice(0,5)} columns={responsiveColumns}
              getRowId={row=>row.id} getRowLabel={row=>row.name} selectable
              searchable={false} pagination={false} maxHeight={320} />
          </DeferredExample>
        </div>
      </ExampleFrame>
      <p className="site-caption">열을 숨기면 남은 공간을 다시 배분합니다. 직접 조절한 열은 px로 고정되며, 열 경계를 더블클릭하거나 Enter를 누르면 원래 비율로 돌아갑니다.</p>
    </Section>
    <Section id="data-grid-keyboard" title="키보드" description="행과 셀 사이를 화살표 키로 이동하지 않습니다. Tab으로 컨트롤을 탐색하고 열 제목, 열 경계, 체크박스, 편집 버튼에서 다음 키를 사용합니다.">
      <ReferenceTable label="DataGrid 키보드" rows={[
        ['Tab / Shift+Tab','툴바·표 안의 컨트롤','기본 탐색','검색과 도구 버튼, 열 제목, 열 경계, 체크박스, 편집 버튼을 문서 순서로 이동합니다. 도구의 순서는 toolbarOrder로 바꿉니다.'],
        ['Enter / Space','열 제목','정렬 변경','오름차순 → 내림차순 → 해제 순서로 바꾸고 다른 열의 정렬은 해제합니다. Shift와 함께 누르면 기존 정렬에 조건을 추가하거나 바꿉니다.'],
        ['Space','체크박스','행 선택','행 체크박스는 해당 행을, 헤더 체크박스는 현재 페이지의 선택 가능한 행을 선택하거나 해제합니다. 페이지 이동이 없으면 검색 결과 전체가 대상입니다. 행 체크박스에서 Shift+Space를 누르면 직전에 바꾼 행부터 그 행까지 한 번에 바꿉니다.'],
        ['Tab · Escape','truncate로 잘린 셀','전체 내용 보기','잘린 셀에 포커스하면 전체 내용을 셀 위에 표시하고, 다음 요소로 이동하거나 Escape를 누르면 닫습니다. 셀에 링크나 편집 버튼이 있으면 그 요소에 포커스할 때 표시합니다.'],
        ['Space / Enter · ← / →','열 이동 버튼','순서 변경','reorderable을 켠 표에서 열을 잡고 좌우 방향키로 옮깁니다. 다시 Space나 Enter를 눌러 놓거나 Escape로 취소합니다.'],
        ['← / → · Shift','열 경계','너비 조절','10px씩 조절하며 Shift와 함께 누르면 1px씩 조절합니다.'],
        ['Home / End','열 경계','최소·최대 너비','열의 최소 또는 최대 너비로 바꿉니다.'],
        ['Enter','열 경계','너비 복구','직접 조절한 너비를 지우고 열의 원래 너비 설정으로 돌아갑니다.'],
        ['Enter / Space · ↑ / ↓ · Escape','열 메뉴 버튼','열 설정','columnMenu를 켠 표에서 메뉴를 열고 위아래 방향키로 작업을 고릅니다. Escape는 메뉴를 닫고 메뉴 버튼으로 돌아갑니다. 열을 숨기면 옆 열의 메뉴 버튼으로 이동합니다.'],
        ['Enter / Space','행 그룹 버튼','그룹 접기·펼치기','rowGrouping을 지정한 표에서 그룹을 접거나 펼칩니다. 포커스는 버튼에 남고, 접은 행은 Tab으로 이동하지 않습니다.'],
        ['Enter / Space','표시 열 팝업의 기본 열 복원','열 구성 복원','처음 지정한 숨김 설정과 열 순서로 되돌립니다. 팝업은 열린 채로 포커스가 버튼에 남아 열 선택을 이어갈 수 있으며 Escape로 닫으면 표시 열 버튼으로 돌아갑니다.'],
        ['F2','셀 편집 버튼','편집 시작','값을 두 번 클릭하거나 편집 버튼에서 F2를 누르면 편집기를 엽니다.'],
        ['Tab · Shift+Tab','셀 편집 입력','연속 편집','editOnTab을 켜면 저장 후 같은 페이지의 다음 또는 이전 편집 가능한 셀로 이동합니다. 꺼져 있거나 이동할 셀이 없으면 기본 포커스 순서를 따릅니다.'],
        ['Enter / Space · Escape','셀 편집','편집·저장·취소','편집 버튼은 편집기를 열고 입력값 전체를 선택합니다. 입력에서 Enter는 검증 후 저장, Escape는 취소이며 끝나면 같은 셀의 편집 버튼으로 포커스를 돌립니다. 값을 바꾼 채 다른 곳으로 이동하려 하면 편집기로 포커스를 돌려 먼저 저장하거나 취소하도록 안내합니다.'],
      ]} />
    </Section>
    <DataGridCardsDemo />
    <DataGridTruncateDemo />
    <DataGridSortOrderDemo />
    <DataGridSelectionScopeDemo />
    <DataGridToolbarDemos />
    <DataGridColumnResetDemo />
    <DataGridColumnSettingsDemo />
    <DataGridColumnOrderDemo />
    <DataGridPinnedEndDemo />
    <DataGridColumnMenuDemo />
    <DataGridColumnGroupsDemo />
    <DataGridColumnVirtualDemo />
    <DataGridCellSpansDemo />
    <DataGridRowGroupsDemo />
    <DataGridSummaryDemo />
    <DataGridStorageDemo />
    <DataGridViewsDemo />
    <DataGridCellEditorsDemo />
    <DataGridNumberFormatDemo />
    <DataGridAsyncEditDemo />
    <DataGridValueSetterDemo />
    <ServerDataGridDemo />
    <DataGridExportValuesDemo />
    <DataGridExportColumnsDemo />
    <DataGridReference />
  </DeferredExamples>;
}

export const dataGridUsage = `import { useState } from 'react';
import { Chip, DataGrid, type DataGridColumn, type DataGridSort } from '@idenflu/idf-ui-react';
import { CircleDashedIcon, CircleDotIcon, CheckCircleIcon, PauseCircleIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

type Project = { id: string; name: string; hours: number; status:'준비 중'|'진행 중'|'완료'|'보류' };
const statusAppearance = {
  '준비 중':{variant:'neutral',icon:<CircleDashedIcon />},
  '진행 중':{variant:'info',icon:<CircleDotIcon />},
  '완료':{variant:'success',icon:<CheckCircleIcon />},
  '보류':{variant:'neutral',icon:<PauseCircleIcon />},
} as const;
const columns: DataGridColumn<Project>[] = [
  { id: 'name', header: '프로젝트', accessor: row => row.name,
    width: 260, pinned: 'start', filter: 'text', editable: true,
    validate: value => value.trim() ? undefined : '이름을 입력해주세요.' },
  { id: 'hours', header: '예상 시간', accessor: row => row.hours,
    width: 180, align: 'end', filter: 'number', editable: true, editor: 'number',
    validate: value => value.trim() && Number(value) >= 0 ? undefined : '0 이상 입력해주세요.' },
  { id:'status', header:'상태', accessor:row=>row.status, width:130,
    cell:row=><Chip color={statusAppearance[row.status].variant}>
      {statusAppearance[row.status].icon}{row.status}
    </Chip> },
];

export function ProjectGrid() {
  const [rows, setRows] = useState<Project[]>([
    { id: 'p1', name: '디자인 시스템', hours: 24, status:'진행 중' },
    { id: 'p2', name: '브랜드 가이드', hours: 16, status:'완료' },
  ]);
  const [selected, setSelected] = useState<string[]>([]);
  const [sortModel, setSortModel] = useState<DataGridSort[]>([]);
  return <DataGrid label="프로젝트 목록" rows={rows} columns={columns}
    getRowId={row => row.id} getRowLabel={row => row.name}
    selectable selectedRowIds={selected} onSelectedRowIdsChange={setSelected}
    sortModel={sortModel} onSortModelChange={setSortModel}
    defaultPageSize={5} pageSizeOptions={[5, 10, 20]} maxHeight={400}
    exportable exportFormats={['csv', 'xlsx']} exportFileName="projects.csv"
    onCellEdit={({ rowId, columnId, value }) => {
      setRows(current => current.map(row => row.id === rowId
        ? { ...row, [columnId]: columnId === 'hours' ? Number(value) : value.trim() }
        : row));
    }} />;
}

// 페이지 이동 없이 전체 결과를 가상 스크롤합니다.
export function VirtualProjectGrid({ rows }: { rows: Project[] }) {
  return <DataGrid label="프로젝트 전체 목록" rows={rows} columns={columns}
    getRowId={row => row.id} maxHeight={420}
    virtualized={{ estimateRowHeight: 56, overscan: 6 }} />;
}
// pagination을 명시하면 현재 페이지 안에서만 가상화합니다.
// <DataGrid ... virtualized pagination defaultPageSize={100} />

// lastQueriedAt은 애플리케이션에서 조회 성공 시 저장한 시각입니다.
export function FooterProjectGrid({ rows, lastQueriedAt }: { rows: Project[]; lastQueriedAt: Date }) {
  return <DataGrid label="프로젝트 요약" rows={rows} columns={columns}
    getRowId={row => row.id} selectable pagination={false} maxHeight={360}
    footer={({ filteredRows, filteredCount, totalCount, selectedCount }) => (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, width: '100%' }}>
        <span>조회 {filteredCount} / {totalCount}건</span>
        <span>예상 시간 합계 {filteredRows.reduce((sum, row) => sum + row.hours, 0)}시간</span>
        <span>선택 {selectedCount}건</span>
        <span>마지막 조회 <time dateTime={lastQueriedAt.toISOString()}>
          {lastQueriedAt.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}
        </time></span>
      </div>
    )} />;
}
`;
