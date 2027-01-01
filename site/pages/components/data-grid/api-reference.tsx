import * as React from 'react';
import { CodeBlock, Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '@idenflu/idf-ui-react';
import { Section } from '../../../components/Section';
import { ClassNamesTable, StateTable } from '../style-target-tables';
import {publicAPIType, publicAPINote, type APIContracts, type APIPropertyRow} from '../../../public-api';

type PropertyRow = APIPropertyRow;
type DetailRow = readonly [name: string, description: string];
type EventRow = readonly [name: string, timing: string, connection: string];

function PropertyTable({ title, rows, contracts }: { title: string; rows: readonly PropertyRow[]; contracts: APIContracts }) {
  return <div className="site-grid-reference-group">
    <h3>{title}</h3>
    <TableContainer label={title} className="site-grid-reference-table">
      <Table size="sm" className="site-grid-property-table">
        <colgroup><col style={{width:'23%'}} /><col style={{width:'27%'}} /><col style={{width:'15%'}} /><col style={{width:'35%'}} /></colgroup>
        <caption className="sr-only">{title}의 타입, 기본값과 사용 방법</caption>
        <TableHeader><TableRow><TableHeaderCell scope="col">속성</TableHeaderCell><TableHeaderCell scope="col">타입</TableHeaderCell><TableHeaderCell scope="col">기본값</TableHeaderCell><TableHeaderCell scope="col">설명</TableHeaderCell></TableRow></TableHeader>
        <TableBody>{rows.map(([name, initial, description]) => <TableRow key={name}>
          <TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell><TableCell><code>{publicAPIType(contracts,name)}</code></TableCell><TableCell><code>{initial}</code></TableCell><TableCell>{description}</TableCell>
        </TableRow>)}</TableBody>
      </Table>
    </TableContainer>
  </div>;
}

function DetailTable({ title, rows }: { title: string; rows: readonly DetailRow[] }) {
  return <TableContainer label={title} className="site-grid-reference-table">
    <Table size="sm">
      <caption className="sr-only">{title}</caption>
      <TableHeader><TableRow><TableHeaderCell scope="col">항목</TableHeaderCell><TableHeaderCell scope="col">설명</TableHeaderCell></TableRow></TableHeader>
      <TableBody>{rows.map(([name, description]) => <TableRow key={name}><TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell><TableCell>{description}</TableCell></TableRow>)}</TableBody>
    </Table>
  </TableContainer>;
}

function EventTable({contracts,rows}:{contracts:APIContracts;rows:readonly EventRow[]}) {
  return <TableContainer label="데이터그리드 이벤트 콜백" className="site-grid-reference-table">
    <Table size="sm">
      <caption className="sr-only">콜백 타입, 발생 시점과 부모 상태 연결 방법</caption>
      <TableHeader><TableRow><TableHeaderCell scope="col">콜백 · 타입</TableHeaderCell><TableHeaderCell scope="col">발생 시점</TableHeaderCell><TableHeaderCell scope="col">부모에서 연결할 동작</TableHeaderCell></TableRow></TableHeader>
      <TableBody>{rows.map(([name,timing,connection])=><TableRow key={name}><TableHeaderCell scope="row"><code>{name}: {publicAPIType(contracts,name)}</code></TableHeaderCell><TableCell>{timing}</TableCell><TableCell>{connection}</TableCell></TableRow>)}</TableBody>
    </Table>
  </TableContainer>;
}

function CodeExample({ title, children }: { title: string; children: string }) {
  return <div className="site-grid-reference-group"><h3>{title}</h3>
    <CodeBlock code={children} language="tsx" className="site-grid-reference-code" aria-label={title} copy maxHeight={480} />
  </div>;
}

const dataProps: readonly PropertyRow[] = [
  ['label','필수','툴바 제목, 그리드 그룹, 표와 페이지 탐색의 접근 가능한 이름입니다. 제목 옆에는 전체 건수를, 유효한 선택이 있으면 선택 건수를 표시합니다.'],
  ['hideLabel','false','섹션 제목과 같은 이름일 때 툴바의 제목만 숨깁니다. 건수와 그리드, 표, 페이지 탐색의 접근 가능한 이름은 유지합니다.'],
  ['rows','필수','기본은 전체 데이터입니다. server를 지정하면 서버가 검색·필터·정렬을 끝낸 현재 페이지의 행만 넘깁니다. 원본 배열은 수정하지 않습니다.'],
  ['server','undefined','서버 조회를 켭니다. query·filters·sort·sortModel·page·pageSize와 각각의 초기값 및 변경 콜백 대신 server.request와 server.onRequestChange를 사용합니다.'],
  ['columns','필수','열의 값, 표시, 정렬, 필터, 너비와 편집 규칙을 정의합니다.'],
  ['getRowId','필수','고유하고 안정적인 행 ID입니다. 선택·편집·가상 행 추적에 사용하므로 배열 인덱스 대신 데이터의 ID를 반환하세요.'],
  ['getRowLabel','undefined','행 선택과 편집 버튼에 읽어 줄 이름입니다. 생략하면 getRowId의 값을 사용합니다.'],
  ['loading','false','로딩 중에는 데이터 행을 숨깁니다. 제목에는 선택 건수 또는 이전 조회의 건수를 표시하며, 이전 건수가 0이면 생략합니다. 서버 조회에서는 조건과 페이지를 계속 바꿀 수 있습니다.'],
  ['error','undefined','오류 안내 내용입니다. undefined·null·false는 오류가 없는 상태입니다. 실패하면 로딩 중과 같은 기준으로 건수를 표시합니다. loading과 함께 지정하면 로딩 안내가 우선합니다.'],
  ['externalConditions','undefined','그리드 밖에서 적용한 조건과 초기화 함수를 전달합니다. active가 true이면 행이 없을 때 검색 결과 없음과 조건 초기화를 표시합니다.'],
  ['emptyMessage',"LocaleProvider의 dataGrid.empty · '등록된 데이터가 없습니다.'",'데이터가 비었을 때의 내용입니다. 검색·필터 결과가 없을 때는 별도의 안내와 조건 초기화 버튼이 표시됩니다. 초기화로 버튼이 사라지면 검색 입력, 첫 열 필터, 표 순으로 포커스를 돌려줍니다. 이미 다른 곳으로 이동했다면 포커스를 유지합니다.'],
];

const stateProps: readonly PropertyRow[] = [
  ['searchable','true','검색 입력을 표시하고 전체 검색을 적용합니다. false이면 query를 보관하더라도 검색에는 적용하지 않으며 열별 필터와는 별개입니다. showColumnFilterToggle로 컬럼 필터를 끄면 열별 조건도 적용하지 않습니다.'],
  ['searchLabel',"LocaleProvider의 dataGrid.search · '검색'",'검색 입력의 접근 가능한 이름입니다.'],
  ['query','undefined','부모가 제어하는 검색어입니다. 입력을 반영하려면 onQueryChange에서 갱신하세요.'],
  ['defaultQuery',"''",'비제어 검색어의 최초 값입니다. query가 있으면 사용하지 않습니다.'],
  ['filters','undefined','부모가 제어하는 열별 필터입니다. text·select는 문자열, multi-select는 string[], number와 date는 min/max 객체를 사용합니다. date의 min과 max는 YYYY-MM-DD 날짜입니다. 열 ID를 키로 사용하며 해당 열에 filter가 설정되어야 적용됩니다. 컬럼 필터를 끈 동안은 적용하지 않고, 다시 켜면 현재 filters를 적용합니다.'],
  ['defaultFilters','{}','비제어 필터의 최초 값입니다.'],
  ['sort','undefined','단일 정렬을 제어하는 기존 API입니다. null은 정렬 해제이며 sortModel이 있으면 sortModel을 우선합니다.'],
  ['defaultSort','null','최초 단일 정렬입니다. defaultSortModel이 없을 때만 초기 정렬에 사용합니다.'],
  ['sortModel','undefined','배열 순서대로 다중 정렬을 제어합니다. 빈 배열은 정렬 해제입니다. onSortModelChange에서 다음 배열을 반영하세요.'],
  ['defaultSortModel','undefined','비제어 다중 정렬의 최초 값입니다. 생략하면 defaultSort 또는 정렬 없는 상태로 시작합니다.'],
  ['selectable','false','선택 체크박스와 선택 도구를 표시합니다. Shift를 누른 채 선택하면 직전에 바꾼 행부터 그 행까지 한 번에 선택하거나 해제합니다.'],
  ['selectOnRowClick','true','선택 가능한 행의 일반 영역을 클릭하면 선택을 전환합니다. false여도 체크박스 선택은 유지합니다.'],
  ['isRowSelectable','undefined','false를 반환한 행은 선택할 수 없으며 선택 개수·전체 선택에서도 제외합니다. 생략하면 모든 행을 선택할 수 있습니다.'],
  ['showSelectAllResults','false','server를 지정하면 사용하지 않습니다. 기본 방식에서 페이지 이동이 켜진 그리드에서 현재 페이지를 모두 선택하면 툴바 아래에 현재 페이지 건수와 ‘검색 결과 전체 N건 선택’을 표시합니다. 검색·열 필터를 통과하고 isRowSelectable이 허용한 모든 행을 기존 선택에 더하며, 다시 누르면 현재 결과의 행만 해제합니다. false이면 헤더 체크박스의 현재 페이지 선택만 제공합니다.'],
  ['selectedRowIds','undefined','부모가 제어하는 선택 ID입니다. 기본 방식에서는 rows 중 선택 가능한 ID만 계산합니다. 서버 방식은 페이지 밖의 ID도 유지합니다. 삭제되었거나 권한이 바뀐 ID는 앱에서 제외하세요.'],
  ['defaultSelectedRowIds','[]','비제어 선택의 최초 값입니다. 페이지나 검색 조건이 바뀌어도 유효한 ID의 선택을 유지합니다.'],
  ['selectionActions','undefined','호출 측에서 직접 구현한 선택 작업의 UI입니다. selectable이며 유효한 선택이 있을 때 툴바에 표시합니다. 선택 ID는 전달되지 않으므로 부모의 selectedRowIds 상태를 사용하세요.'],
];

const displayProps: readonly PropertyRow[] = [
  ['scrollResetKey','undefined','값을 변경하면 가로·세로 스크롤을 처음으로 돌립니다. 최초 렌더와 동일 값의 재렌더에서는 이동하지 않으며 밀도·열 너비·필터 등 상태를 유지합니다. 표 안의 검색·필터·정렬·페이지·페이지 크기를 바꾸면 이 값 없이도 세로 위치를 맨 위로 옮기고 가로 위치는 유지합니다. 표 밖의 조건으로 rows를 다시 조회할 때 함께 바꾸세요.'],
  ['page','undefined','부모가 제어하는 1부터 시작하는 페이지입니다. 기본 방식에서는 rows 전체를 pageSize로 나눕니다. 서버 방식에서는 server.request.page를 지정하세요. 표시 범위를 벗어나면 유효 범위로 표시하고 onPageChange로 보정을 요청합니다. loading·error 동안에는 행이 없어도 페이지를 유지하고, 데이터가 도착하면 한 번 확인합니다. 주소에 저장한 페이지로 열 때는 첫 렌더부터 loading을 지정하세요.'],
  ['defaultPage','1','비제어 페이지의 최초 값입니다. 유효하지 않은 값은 1로 처리합니다. loading·error 동안에도 page와 같은 기준으로 유지합니다.'],
  ['pageSize','undefined','부모가 제어하는 페이지당 행 수입니다. 1 이상의 유한한 수를 내림하며 유효하지 않으면 10을 사용합니다.'],
  ['defaultPageSize','10','비제어 페이지 크기의 최초 값입니다.'],
  ['pageSizeOptions','[5, 10, 20, 50]','페이지 크기 선택지입니다. 양의 정수만 남기고 현재 크기를 포함한 뒤 중복 제거·오름차순으로 표시합니다.'],
  ['density','undefined','부모가 제어하는 행 밀도입니다. 변경 콜백이 없으면 이 값을 유지하며 내장 밀도 토글도 숨깁니다.'],
  ['defaultDensity',"'default'",'비제어 밀도의 최초 값입니다. density가 있으면 사용하지 않습니다.'],
  ['showDensityToggle','true','밀도 전환 아이콘의 표시 여부입니다. true여도 density만 제어하고 onDensityChange가 없으면 표시하지 않습니다.'],
  ['showColumnDividers','false','본문에서 서로 이웃한 열 사이에 세로 구분선을 표시합니다. 첫 열과 마지막 열의 바깥에는 표시하지 않습니다. 고정 열의 경계와 헤더의 열 너비 조절선은 이 값과 관계없이 표시합니다.'],
  ['showSideBorders','false','툴바부터 하단까지 그리드의 왼쪽과 오른쪽 가장자리에 외곽선을 표시합니다. 가로로 스크롤해도 양 끝에 남고, 값을 바꿔도 열 너비는 같습니다. 위아래 경계와 행 구분선은 이 값과 관계없이 표시합니다.'],
  ['showColumnFilterToggle','false','true이고 filter가 설정된 열이 있으면 툴바에 컬럼 필터 토글을 표시합니다. 토글은 초기에는 꺼져 있으며, 켜면 필터 행과 현재 필터 값을 적용합니다. 끄면 필터 행을 숨기고 조건을 적용하지 않으며 onFiltersChange({})로 초기화를 요청합니다. 비제어 필터는 비워지고, 제어 필터는 부모가 유지한 값이 있다면 다시 켤 때 적용됩니다. false이면 토글 없이 기존처럼 필터 행과 필터 조건을 항상 적용합니다.'],
  ['showColumnVisibility','true','열이 둘 이상이면 표시 열 메뉴를 제공합니다. 마지막으로 보이는 열은 숨길 수 없고, 메뉴의 ‘기본 열 복원’으로 처음 열 구성에 돌아갑니다.'],
  ['editOnTab','false','입력에서 Tab 또는 Shift+Tab을 누르면 저장 후 현재 페이지의 다음 또는 이전 편집 가능한 셀로 이동합니다. 저장에 실패하면 초안을 유지합니다. 꺼져 있거나 이동할 셀이 없으면 기본 포커스 순서를 따릅니다.'],
  ['reorderable','false','열 제목을 끌거나 이동 버튼에서 Space와 방향키로 열을 옮깁니다. 고정 열은 같은 쪽의 고정 열 사이에서만 옮깁니다. 카드에도 같은 순서를 적용하지만 카드에서는 변경할 수 없습니다.'],
  ['columnOrder','undefined','숨긴 열을 포함한 열 ID의 순서입니다. 배열이 비면 columns 순서입니다. 지금 없는 열은 건너뛰고 새 열은 columns에서 바로 앞에 있는 열 뒤에 넣습니다.'],
  ['defaultColumnOrder','[]','처음 사용할 열 ID 순서입니다. 기본 열 복원은 처음 전달한 이 순서로 돌아갑니다. columnOrder를 함께 지정하면 복원할 때만 사용합니다.'],
  ['hiddenColumnIds','undefined','부모가 제어하는 숨긴 열 ID입니다. 지금 없는 열 ID는 무시하고, 모든 열을 숨기도록 지정해도 첫 열 하나는 표시합니다. onHiddenColumnIdsChange에서 갱신하지 않으면 이전 열 구성을 유지합니다.'],
  ['defaultHiddenColumnIds','[]','최초에 숨길 열 ID입니다. 모든 열을 숨기도록 설정해도 첫 열 하나는 표시합니다. ‘기본 열 복원’은 첫 렌더의 이 값을 현재 열 목록에 다시 적용합니다. 나중에 값을 바꿔도 복원 기준은 바뀌지 않으며, hiddenColumnIds를 함께 지정하면 복원 기준으로만 사용합니다.'],
  ['columnWidths','undefined','부모가 제어하는 열 ID별 px 너비입니다. 지정한 열은 width·flex 대신 이 값을 사용하며 minWidth·maxWidth 범위로 맞춥니다. 목록에 없는 열은 원래 설정을 따르고, 지금 없는 열 ID와 유한한 수가 아닌 값은 무시합니다.'],
  ['defaultColumnWidths','undefined','비제어 열 너비의 최초 값입니다. 저장한 너비로 시작할 때 사용하며 이후 변경은 그리드가 관리합니다. columnWidths가 있으면 사용하지 않습니다.'],
  ['toolbarSize',"'sm'",'상단 검색·내장 도구·추가 도구와 컬럼 필터(text·number·select·multi-select)의 공통 크기입니다. 기본 토큰에서 sm은 32px이며 화면 조정의 컨트롤 높이에 따라 변합니다. 자식의 명시적인 size가 우선하고 본문 행 밀도·푸터와 열 선택 팝업의 크기는 바꾸지 않습니다.'],
  ['toolbarOrder','기본 순서','지정한 도구를 먼저 배치하고 누락한 도구는 기본 순서로 뒤에 붙입니다. 중복·알 수 없는 키는 무시합니다. 표시 조건은 각 도구의 속성을 따르며 DOM과 Tab 순서도 함께 바뀝니다.'],
  ['toolbarActions','undefined','호출 측에서 직접 구현한 상시 작업의 UI입니다. 기본 위치는 내장 도구 뒤이며 toolbarOrder의 actions로 묶음을 이동합니다. loading·error에서도 자동으로 비활성화하지 않으므로 각 버튼의 disabled를 직접 지정하세요.'],
  ['columnGroups','[]','관련 열을 상위 머리글로 묶어 여러 단으로 표시합니다. 이어져 있는 같은 그룹의 열만 묶고 고정 영역의 경계에서 나눕니다. 정렬·필터·이동·너비 조절은 하위 열에서 사용합니다.'],
  ['columnMenu','false','각 열 머리글에 설정 메뉴를 표시합니다. 배열이면 sort·filter·pin·hide·width 중 지정한 작업만 표시합니다. 사용할 수 없는 작업은 제외하고 showColumnVisibility가 false이면 열 숨기기도 제외합니다. 카드에는 표시하지 않습니다.'],
  ['pinnedColumns','undefined','부모가 제어하는 열 ID별 고정 위치입니다. 지정하면 열의 pinned 대신 사용하고, 목록에 없는 열은 고정하지 않습니다.'],
  ['rowGrouping','undefined','열을 기준으로 행을 묶고 그룹별 건수와 소계를 표시합니다. 검색·필터·정렬을 적용한 뒤 묶고, 페이지는 데이터 행 수로 나눕니다. 렌더링마다 새 객체를 만들지 않도록 컴포넌트 밖이나 useMemo에서 만드세요.'],
  ['collapsedGroupIds','undefined','부모가 제어하는 접은 그룹의 ID입니다. ID는 첫 단계부터의 그룹 키 배열을 JSON.stringify로 바꾼 값입니다. 지금 없는 그룹의 ID는 무시합니다.'],
  ['defaultCollapsedGroupIds','[]','처음 접어 둘 그룹의 ID입니다. collapsedGroupIds가 있으면 사용하지 않습니다.'],
  ['summaryRows','[]','표 아래에 열을 맞춰 표시하는 집계 행입니다. 정렬·선택·편집·내보내기·페이지 건수에 포함하지 않으며 footer와 함께 사용할 수 있습니다. 조회 중이거나 오류이거나 결과가 없으면 표시하지 않습니다.'],
  ['stickySummary','false','집계 행을 표의 스크롤 영역 아래에 고정합니다. 카드에서는 목록 끝에 표시합니다.'],
  ['maxHeight','undefined','툴바·푸터를 제외한 표 뷰포트의 최대 높이입니다. 숫자는 px이며 문자열은 CSS 길이입니다. 가상화에서 fillHeight가 꺼져 있고 maxHeight를 생략하면 480px을 사용합니다. 유효하지 않은 숫자나 none 등의 해제 값에도 480px을 적용합니다. 가상화에서 문자열은 실제로 높이를 제한하는 값이어야 렌더링 행이 줄어듭니다. 본문이 넘치면 그리드 안에서 스크롤하며 헤더와 필터 행은 위에 고정합니다.'],
  ['cardBreakpoint','undefined','그리드 너비가 이 값(px)보다 좁으면 표 대신 행마다 카드 하나로 표시합니다. 화면이 아니라 그리드 너비와 비교합니다. 카드에서 열을 놓을 자리는 열의 card로 정합니다. 생략하면 항상 표로 표시하며, 서버 렌더링과 너비를 재기 전에는 표로 표시합니다.'],
  ['fillHeight','false','높이가 정해진 세로 flex 컨테이너의 남은 높이를 채웁니다. 가상화에서는 일반 블록 부모의 높이도 넘지 않으며, 그 높이가 정해지지 않으면 표 뷰포트를 480px로 제한해 화면 근처의 행만 렌더링합니다. maxHeight를 함께 지정하면 표 뷰포트에 상한을 적용합니다.'],
  ['virtualized','false','true 또는 옵션 객체로 세로 행 가상화를 켭니다. 화면 근처 행을 렌더링하고 실제 행 높이를 측정합니다. rows에서 행을 지우거나 더해도 보던 위치를 유지하고, 남은 행이 부족하면 마지막 행이 보이는 위치로 맞춥니다.'],
  ['virtualizedColumns','false','true 또는 옵션 객체로 열 가상화를 켜고 가로 화면 근처의 열만 렌더링합니다. 고정한 열, 편집 중인 열과 포커스가 있는 열은 화면 밖에서도 유지합니다. 검색·정렬·내보내기에는 모든 열을 사용하며 카드에는 적용하지 않습니다. virtualized와 따로 지정합니다.'],
  ['pagination','!virtualized','일반 표는 기본 true, 가상화는 기본 false입니다. 가상화와 함께 true를 지정하면 현재 페이지 안에서 가상화합니다.'],
  ['slots','undefined','툴바, 빈 화면, 페이지 이동을 각각 컴포넌트로 교체합니다. 생략하면 기본 UI를 사용하고 null을 지정하면 해당 영역만 숨깁니다.'],
  ['footer','undefined','기본 하단 전체(페이지 이동 포함)를 교체합니다. null·false 또는 이를 반환하는 콜백은 하단을 숨깁니다. 생략하면 기존 하단을 유지하며 조회·선택 상태의 스크린 리더 안내는 항상 제공합니다.'],
  ['className','undefined','그리드 바깥 요소에 추가할 클래스입니다. 테두리·모서리와 CSS 변수를 이 클래스에 지정합니다.'],
  ['classNames','undefined','툴바, 검색, 표, 행과 셀, 하단 영역에 클래스를 추가합니다. 키마다 붙는 요소는 아래 ‘스타일과 표시 사용자화’에서 확인하세요.'],
  ['id','undefined','ref가 가리키는 그리드 바깥 요소의 ID입니다. data-testid 같은 data-* 속성도 이 요소에 전달하며, data-density처럼 그리드가 관리하는 속성은 바꿀 수 없습니다.'],
];

const exportProps: readonly PropertyRow[] = [
  ['exportable','false','exportFormats에 지정한 형식의 전체 내보내기 버튼을 표시합니다. 선택이 있으면 같은 형식의 선택 행 내보내기도 표시합니다. 현재 페이지나 렌더링된 가상 행만 내보내는 기능이 아닙니다. 저장할 열이 모두 파일에서 제외되면 버튼을 비활성화합니다.'],
  ['exportColumns',"'visible'",'visible은 보이는 열만, all은 표시 열 메뉴나 hiddenColumnIds로 숨긴 열까지 저장합니다. 전체와 선택한 행, CSV와 Excel에 같은 규칙을 적용하고 열 순서는 화면과 같습니다. 열의 exportable이 false이면 두 값 모두 제외합니다.'],
  ['exportFormats',"['csv']",'csv와 xlsx 중 제공할 형식을 지정합니다. 두 형식을 지정하면 그리드 너비가 600px 이하일 때 메뉴에서 CSV와 Excel을 고르고, 더 넓을 때는 각 형식의 버튼을 누릅니다. Excel에는 microsoft-excel 아이콘을 사용합니다. exportable이 true여야 표시됩니다.'],
  ['exportFileName',"'data-grid.csv'",'저장 시 제안할 파일명입니다. CSV·XLSX에 맞게 확장자를 바꾸며 선택 행은 -selected.csv 또는 -selected.xlsx를 붙입니다. 최종 파일명과 저장 위치는 저장 대화상자 또는 브라우저 설정을 따릅니다.'],
];

const columnProps: readonly PropertyRow[] = [
  ['id','필수','열의 고유 ID입니다. 정렬·필터·숨김·편집·사용자 너비를 연결하는 키입니다.'],
  ['header','필수','헤더, 필터·편집 컨트롤의 이름과 CSV·XLSX 제목으로 사용합니다.'],
  ['accessor','필수','검색·필터·정렬·편집 초깃값에 사용하는 원시 값입니다. exportAccessor가 없으면 CSV·XLSX에도 이 값을 저장합니다. 숫자 정렬과 XLSX 숫자 셀에는 number를 반환하세요. null·undefined·빈 문자열·NaN은 빈 값으로 보고 오름차순과 내림차순 모두 마지막에 정렬합니다. Infinity는 숫자로 비교합니다.'],
  ['searchAccessor','undefined','accessor와 함께 전체 검색에 쓸 추가 문자열을 반환합니다. 정렬·열 필터·CSV·XLSX에는 사용하지 않습니다.'],
  ['sortAccessor','undefined','정렬할 때 accessor 대신 비교할 값을 반환합니다. 처리 단계나 우선순위처럼 표시하는 글자와 순서가 다른 열에 순번을 반환합니다. 화면·검색·필터·편집·CSV·XLSX는 바꾸지 않습니다. 비교 방법과 null·undefined·빈 문자열·NaN을 마지막에 두는 규칙은 accessor와 같으며, accessor에 값이 있어도 sortAccessor가 빈 값이면 마지막에 표시합니다.'],
  ['exportAccessor','undefined','CSV·XLSX에만 저장할 값을 반환합니다. 코드값을 이름으로 내보낼 때 사용하며 화면·검색·정렬·필터·편집은 바꾸지 않습니다. 생략하면 accessor 값을 저장하고, null·undefined를 반환하면 빈 셀로 저장합니다.'],
  ['exportable','true','false이면 열이 보이더라도 CSV·XLSX에서 제외합니다. 동작 버튼만 있는 열에 사용합니다. 내보내기 버튼은 DataGrid의 exportable로 표시합니다.'],
  ['numberOptions','undefined','숫자의 쉼표, 소수 자릿수, 단위, 입력 범위와 증감 폭입니다. 셀, number 편집기와 number 필터에 함께 적용합니다. cell이나 valueFormatter가 있으면 셀 표시는 그 결과를 사용합니다.'],
  ['valueFormatter','undefined','원시 값을 셀에 표시할 문자열로 바꿉니다. cell 다음, numberOptions보다 먼저 적용합니다. null·undefined·빈 문자열에는 호출하지 않습니다. valueParser와 함께 지정하면 text·number·직접 만든 편집기도 이 문자열로 시작합니다.'],
  ['conditionalFormat','undefined','행별로 tone(success·warning·danger·info)과 label을 반환하면 값에 상태 색·아이콘·문구를 덧붙입니다. null이나 undefined면 원래 값을 표시합니다. 편집과 정렬·필터·내보내기에는 적용하지 않습니다.'],
  ['cell','undefined','화면에 표시할 셀만 바꿉니다. 생략하면 valueFormatter, numberOptions, accessor 순서로 표시할 값을 정하고 null·undefined는 대시로 표시합니다.'],
  ['sortable','true','false이면 정렬 버튼을 표시하지 않고 이 열의 정렬 모델도 적용하지 않습니다.'],
  ['align',"'start'",'헤더와 셀의 텍스트 정렬입니다. 금액·수량에는 end를 사용합니다.'],
  ['width','160px','숫자, 숫자 문자열, px, %를 지원합니다. 비율은 선택 열 52px을 제외한 뷰포트 폭 기준입니다. auto·fr·calc() 등은 160px로 대체하고 min/max 범위를 적용합니다. 뷰포트 폭을 측정하기 전에는 % 너비도 160px로 표시합니다.'],
  ['flex','undefined','유한한 양수이면 width보다 우선하며 고정·비율 열을 제외한 남은 폭을 가중치로 나눕니다. 뷰포트 폭을 아직 측정하지 못한 때에는 width 또는 160px을 사용합니다.'],
  ['minWidth','96','열의 최소 px 너비입니다. 1 이상의 유한한 수를 내림하며 유효하지 않으면 96을 사용합니다.'],
  ['maxWidth','600','열의 최대 px 너비입니다. 1 이상의 유한한 수를 내림하며 최소 너비보다 작으면 최소 너비로 보정합니다.'],
  ['resizable','true','false이면 해당 열의 드래그·키보드 너비 조절 핸들을 숨깁니다. width와 flex 계산은 그대로 적용합니다.'],
  ['truncate','false','셀 내용을 한 줄로 표시하고 넘치는 부분을 말줄임합니다. 잘린 셀에 포인터를 올리거나 Tab으로 이동하면 전체 내용을 셀 위에 표시하고 Escape로 닫습니다. 셀에 링크나 편집 버튼이 있으면 그 요소에 포커스할 때 표시하므로 Tab 정지가 늘지 않습니다. 열 제목은 말줄임하지 않습니다. cell에서는 글자나 인라인 요소를 반환하세요.'],
  ['card',"'field'",'cardBreakpoint로 행을 카드로 표시할 때 열을 놓을 자리입니다. title은 카드 제목, aside는 제목 오른쪽, field는 열 제목과 값, action은 카드 아래의 동작이고 hidden은 카드에서만 숨깁니다. title을 지정한 열이 없으면 자리를 정하지 않은 첫 열이 제목이 됩니다. 표시 열에서 숨긴 열은 카드에도 표시하지 않습니다.'],
  ['pinned','undefined','start는 시작 쪽, end는 끝 쪽에 열을 고정합니다. 오른쪽에서 왼쪽으로 읽는 화면은 방향이 반대입니다. 선택 열은 시작 쪽에 둡니다. 다른 열을 표시할 공간이 없거나 화면이 600px 이하이면 양쪽 고정을 함께 풀고, 공간이 생기면 다시 고정합니다.'],
  ['rowSpan','false','현재 페이지에서 이어지는 행의 셀을 세로로 합칩니다. true이면 accessor 값이 같은 행을 합치고 빈 값과 공백만 있는 값은 합치지 않습니다. 함수는 바로 앞의 행과 현재 행을 비교합니다. 편집할 수 있는 셀과 카드에는 적용하지 않습니다.'],
  ['colSpan','1','이 셀이 차지할 열 수입니다. 함수에는 행과, 이 열부터 같은 고정 영역의 마지막 열까지 표시 순서대로 담은 ID 배열을 전달합니다. 1 이상의 정수가 아니거나 영역을 넘거나 편집할 수 있는 다른 셀을 가리면 합치지 않습니다. 카드에는 적용하지 않습니다.'],
  ['columnMenu','DataGrid의 columnMenu','이 열의 메뉴에 표시할 작업입니다. DataGrid의 값보다 우선하며 false이면 메뉴를 숨깁니다.'],
  ['filter','undefined','text는 대소문자와 띄어쓰기를 구분하지 않는 부분 일치, number는 NumberField 두 개로 입력하는 최소·최대 포함 범위, date는 시작일과 종료일을 포함한 기간, select는 문자열 완전 일치입니다. date는 값의 앞부분에 적힌 연월일만 비교하고 시간대를 바꾸지 않으며, 비었거나 날짜가 아닌 값은 기간을 지정하면 제외합니다. multi-select는 문자열 배열 중 하나와 일치하면 통과(OR)하며 다른 열·전체 검색과는 AND로 결합합니다. 빈 배열은 전체 조회입니다. select·multi-select 목록과 date의 달력은 스크롤 영역에 잘리지 않습니다.'],
  ['filterGrouping','numberOptions.grouping','number 필터의 최소·최대 입력에 천 단위 쉼표를 표시합니다. 지정하면 numberOptions.grouping보다 우선합니다. 숫자를 입력하면 바로 적용하며 filters와 서버 요청에는 쉼표 없는 문자열이 전달됩니다.'],
  ['filterOptions','[]','select·multi-select 공통 선택지입니다. value는 accessor 결과를 문자열로 바꾼 값과 비교합니다. select는 빈 문자열이 전체 조회이며 multi-select는 빈 배열 또는 키 생략이 전체 조회입니다. multi-select의 빈 문자열 선택지는 미지정(null·undefined·빈 문자열) 값과 일치합니다.'],
  ['editable','false','true이면 편집 버튼을 표시합니다. 함수로 행마다 허용 여부를 정할 수 있습니다. onCellEdit 또는 onCellSave가 필요합니다.'],
  ['editor',"'text'",'text, number, select, date 중 하나나 (editor, row) => ReactNode 함수를 전달합니다. 날짜는 YYYY-MM-DD, 선택은 항목의 value, 숫자도 문자열로 전달합니다.'],
  ['editorOptions','filterOptions','select에서 고를 항목 목록입니다. 행을 받는 함수로 선택지를 다르게 구성할 수도 있습니다.'],
  ['valueParser','undefined','바뀐 입력을 저장할 문자열로 변환합니다. number에서는 쉼표와 단위를 뺀 숫자를 받습니다. 빈 값과 바꾸지 않은 값에는 호출하지 않습니다. Error를 던지면 저장하지 않고 message를 표시합니다.'],
  ['validate','undefined','valueParser로 변환한 값을 저장 직전에 검사합니다. 오류 문자열을 반환하면 저장하지 않고 입력에 오류를 표시합니다. undefined 또는 빈 문자열이면 통과합니다.'],
  ['valueSetter','undefined','검사를 통과한 값을 반영한 새 행을 만들어 nextRow로 전달합니다. 받은 행을 직접 바꾸지 마세요. 바꾸지 않은 값에는 호출하지 않으며, Error를 던지면 저장하지 않고 message를 표시합니다. rows는 앱에서 갱신합니다.'],
];

const events: readonly EventRow[] = [
  ["onQueryChange", '검색 입력·검색 초기화·결과 없음의 조건 초기화 때 호출합니다.', 'query를 제어한다면 받은 문자열로 부모 상태를 갱신합니다.'],
  ["onFiltersChange", '열별 필터 변경, 숨긴 열 필터 해제, 필터 초기화, 조건 초기화, 컬럼 필터 토글을 끌 때 다음 필터 객체를 전달합니다.', 'filters 상태를 받은 객체로 교체합니다. 초기화와 토글 끄기 시 {}를 받습니다.'],
  ["onSortModelChange", '헤더 클릭·Shift+클릭으로 정렬 조건을 바꿀 때 다음 전체 배열을 전달합니다.', 'sortModel 상태를 배열 전체로 교체합니다. 배열 순서가 정렬 우선순위입니다.'],
  ["onSortChange", '헤더 조작으로 첫 번째 정렬 조건이 바뀔 때만 호출합니다. 보조 조건만 바뀌면 호출하지 않습니다.', 'sort를 사용하는 경우 다음 첫 정렬을 반영합니다. 다중 정렬에는 onSortModelChange를 사용합니다.'],
  ["onSelectedRowIdsChange", '행·체크박스·전체 선택·검색 결과 전체 선택·선택 해제 조작으로 선택을 바꿀 때 유효한 전체 ID 목록을 전달합니다.', 'selectedRowIds를 갱신합니다. rows 또는 isRowSelectable 변경만으로 선택 정리 콜백이 자동 발생하지는 않습니다.'],
  ["onPageChange", '페이지 탐색, 검색·필터·정렬·페이지 크기 변경에 따른 1페이지 요청, 범위를 벗어난 페이지 보정 때 호출합니다. loading·error 동안에는 보정을 미루고 데이터가 도착한 뒤 필요할 때만 한 번 호출합니다.', 'page를 제어한다면 요청한 페이지로 갱신합니다. pagination=false에서는 페이지 이동 UI와 조건 변경의 페이지 초기화가 없습니다.'],
  ["onPageSizeChange", '페이지당 행 수 선택을 바꾸면 숫자로 전달합니다.', 'pageSize를 갱신합니다. 페이지 초기화 요청인 onPageChange(1)가 호출되면 함께 반영하세요.'],
  ["onDensityChange", '내장 밀도 토글을 누르면 다음 밀도를 전달합니다.', 'density 상태를 갱신합니다. density 없이 콜백만 전달하면 내부 상태 변경을 알림으로 받을 수 있습니다.'],
  ["onHiddenColumnIdsChange", '표시 열 메뉴에서 열을 숨기거나 표시할 때, ‘기본 열 복원’으로 구성이 바뀔 때 숨긴 열 ID 전체를 전달합니다.', 'hiddenColumnIds를 갱신하거나 받은 목록을 저장합니다. 지금 없는 열의 ID도 목록에 남아 있습니다.'],
  ["onColumnWidthsChange", '너비 끌기를 마칠 때, 방향키·Home·End로 한 번 조절할 때, Enter·더블클릭으로 원래 너비를 복구할 때 한 번씩 호출합니다. 끄는 동안과 너비가 그대로일 때는 호출하지 않습니다.', 'columnWidths를 갱신하거나 받은 객체를 저장합니다. 앞쪽 flex·% 열의 현재 너비도 포함하므로 그대로 다시 전달하면 같은 배치가 됩니다.'],
  ["onColumnOrderChange", '열을 옮기거나 기본 순서로 복원할 때 호출합니다.', '숨긴 열까지 포함한 ID 순서를 반영합니다. 기본 순서로 복원하면 처음의 defaultColumnOrder를 받습니다.'],
  ["onPinnedColumnsChange", '열 메뉴에서 고정을 바꾸거나 기본 열을 복원할 때 고정한 열 전체를 전달합니다.', 'pinnedColumns 상태를 갱신합니다. pinnedColumns 없이 지정하면 그리드는 고정을 바꾸지 않으므로 columns의 pinned에 반영합니다. 둘 다 생략하면 그리드가 관리합니다.'],
  ["onCollapsedGroupIdsChange", '그룹을 접거나 펼칠 때 접은 그룹의 ID 전체를 전달합니다.', 'collapsedGroupIds를 갱신합니다. 갱신하지 않으면 이전 상태를 유지합니다.'],
  ["onCellEdit", '입력 검사와 validate를 통과한 값을 동기 방식으로 확정합니다.', 'rowId와 columnId로 rows를 갱신합니다. value는 문자열이므로 숫자가 필요하면 변환하세요. valueSetter가 있는 열은 nextRow로 행을 교체할 수 있습니다. valueParser나 valueSetter가 있는 열은 값이 바뀌었을 때만 호출합니다. onCellSave가 있으면 이 콜백은 호출하지 않습니다.'],
  ["onCellSave", '바뀐 값을 비동기로 저장합니다. 기다리는 동안 같은 셀을 중복으로 저장하지 않습니다.', '성공하면 rows에 확정값을 반영한 뒤 Promise를 완료합니다. { error: 사유 }를 반환하거나 Promise를 거절하면 초안을 유지하고 다시 저장할 수 있습니다.'],
  ["onFocus", '포커스가 밖에서 그리드 안으로 들어올 때 한 번 호출합니다. 안에서 이동하거나 셀 편집을 열고 닫을 때는 호출하지 않습니다.', '그리드에 들어왔을 때 필요한 안내나 데이터를 준비합니다.'],
  ["onBlur", '포커스가 툴바·표·하단과 팝업을 모두 벗어날 때 한 번 호출합니다.', '사용자가 그리드를 방문했는지 기록합니다. 저장은 onCellEdit 또는 onCellSave에서 처리하세요.'],
  ["onRetry", '오류 안내에서 다시 시도를 누르면 호출합니다. 생략하면 버튼을 표시하지 않습니다.', '같은 조건으로 조회하고 loading·error·rows를 갱신합니다. 버튼이 사라지면 표로, 다시 실패하면 재시도 버튼으로 포커스가 이동합니다. 사용자가 다른 곳으로 옮긴 포커스는 유지합니다.'],
];

const controlledExample = `import { useState } from 'react';
import {
  DataGrid, type DataGridCellEdit, type DataGridColumn,
  type DataGridFilters, type DataGridSort,
} from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Task = { id: string; name: string; hours: number };
const columns: DataGridColumn<Task>[] = [
  { id: 'name', header: '작업', accessor: row => row.name,
    filter: 'text', editable: true,
    validate: value => value.trim() ? undefined : '이름을 입력해주세요.' },
  { id: 'hours', header: '시간', accessor: row => row.hours,
    align: 'end', filter: 'number', editable: true, editor: 'number',
    validate: value => value.trim() && Number(value) >= 0
      ? undefined : '0 이상 입력해주세요.' },
];

export function TaskGrid() {
  const [rows, setRows] = useState<Task[]>([
    { id: 't1', name: '문서 작성', hours: 8 },
    { id: 't2', name: '검토', hours: 4 },
  ]);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<DataGridFilters>({});
  const [sortModel, setSortModel] = useState<DataGridSort[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [density, setDensity] = useState<'default' | 'compact'>('default');
  const edit = ({ rowId, columnId, value }: DataGridCellEdit<Task>) => {
    setRows(current => current.map(row => {
      if (row.id !== rowId) return row;
      if (columnId === 'hours') return { ...row, hours: Number(value) };
      if (columnId === 'name') return { ...row, name: value.trim() };
      return row;
    }));
  };

  return <DataGrid label="작업 목록" rows={rows} columns={columns}
    getRowId={row => row.id} getRowLabel={row => row.name}
    query={query} onQueryChange={setQuery}
    filters={filters} onFiltersChange={setFilters}
    sortModel={sortModel} onSortModelChange={setSortModel}
    selectable selectedRowIds={selected} onSelectedRowIdsChange={setSelected}
    selectionActions={<button type="button" onClick={() => {
      setRows(current => current.filter(row => !selected.includes(row.id)));
      setSelected([]);
    }}>선택 삭제</button>}
    page={page} onPageChange={setPage}
    pageSize={pageSize} onPageSizeChange={setPageSize}
    density={density} onDensityChange={setDensity}
    onCellEdit={edit} maxHeight={420} />;
}`;

const sizingExample = `import { type DataGridColumn } from '@idenflu/idf-ui-react';

type Item = { id: string; name: string; owner: string; status: string };
const columns: DataGridColumn<Item>[] = [
  { id: 'name', header: '이름', accessor: row => row.name,
    flex: 2, minWidth: 180, pinned: 'start' },
  { id: 'id', header: 'ID', accessor: row => row.id,
    flex: 1, minWidth: 100, maxWidth: 220 },
  { id: 'owner', header: '담당자', accessor: row => row.owner,
    width: '25%', minWidth: 120, maxWidth: 300 },
  { id: 'status', header: '상태', accessor: row => row.status,
    width: 120, minWidth: 120, maxWidth: 120, resizable: false },
];
// 선택 열을 제외한 폭에서 25% 열과 120px 열을 먼저 계산합니다.
// 남은 폭은 name과 id가 2:1로 나누며 각 min/max를 지킵니다.`;

const stylingExample = `// JSX: className은 그리드 바깥 요소에, classNames는 안쪽 영역에 붙습니다.
<DataGrid label="작업 목록" rows={rows} columns={columns}
  getRowId={row => row.id} selectable className="team-grid"
  classNames={{ search: 'team-grid-search', row: 'team-grid-row', cell: 'team-grid-cell' }}
  defaultDensity="compact" maxHeight={420} />

/* 기본 styles.css 다음에 불러올 CSS */
.team-grid { border-radius: 0; }
.team-grid-search { width: 280px; }
/* 선택 열과 고정 열의 셀에도 함께 적용됩니다. */
.team-grid-row[data-selected="true"] > .team-grid-cell {
  background: var(--ids-success-lightest);
}
.team-grid-cell[data-pinned="start"] { font-weight: 600; }`;

const csvExample = `import {
  createDataGridCsv, downloadDataGridCsv,
  type DataGridCsvColumn,
} from '@idenflu/idf-ui-react';

type Task = { id: string; name: string; hours: number };
const rows: Task[] = [{ id: 't1', name: '문서 작성', hours: 8 }];
const csvColumns: DataGridCsvColumn<Task>[] = [
  { header: '작업', accessor: row => row.name },
  { header: '시간', accessor: row => row.hours },
];

// 브라우저나 서버에서 CSV 문자열만 생성합니다.
const csv = createDataGridCsv({ rows, columns: csvColumns });

// 브라우저 버튼의 클릭 핸들러에서 직접 호출합니다.
const saveCsv = async () => {
  try {
    await downloadDataGridCsv({
      rows, columns: csvColumns, fileName: 'tasks.csv',
    });
  } catch {
    window.alert('CSV 저장에 실패했습니다. 다시 시도해주세요.');
  }
};
// <button type="button" onClick={saveCsv}>CSV 저장</button>`;

const xlsxExample = `import {
  createDataGridXlsx, downloadDataGridXlsx,
  type DataGridXlsxColumn,
} from '@idenflu/idf-ui-react';

type Task = { name: string; hours: number };
const rows: Task[] = [{ name: '문서 작성', hours: 8 }];
const columns: DataGridXlsxColumn<Task>[] = [
  { header: '작업', accessor: row => row.name },
  { header: '시간', accessor: row => row.hours },
];

// 브라우저나 서버에서 실제 .xlsx 파일의 바이트를 생성합니다.
const bytes = createDataGridXlsx({ rows, columns, sheetName: '업무' });
// 서버에서는 Uint8Array를 파일 또는 HTTP 응답에 저장할 수 있습니다.

// 브라우저 버튼의 클릭 핸들러에서 직접 호출합니다.
const saveXlsx = async () => {
  try {
    await downloadDataGridXlsx({
      rows, columns, sheetName: '업무', fileName: 'tasks.xlsx',
    });
  } catch {
    window.alert('Excel 저장에 실패했습니다. 다시 시도해주세요.');
  }
};
// <button type="button" onClick={saveXlsx}>Excel 저장</button>`;

const multiFilterExample = `import { useState } from 'react';
import { DataGrid, type DataGridColumn, type DataGridFilters } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Task = { id: string; name: string; status: string };
const rows: Task[] = [
  { id: '1', name: '디자인 시스템', status: '진행 중' },
  { id: '2', name: '컴포넌트 문서', status: '검토 중' },
  { id: '3', name: '접근성 점검', status: '완료' },
];
const columns: DataGridColumn<Task>[] = [
  { id: 'name', header: '프로젝트', accessor: row => row.name, filter: 'text', flex: 1 },
  { id: 'status', header: '상태', accessor: row => row.status, width: 180,
    filter: 'multi-select',
    filterOptions: ['진행 중', '검토 중', '완료'].map(value => ({ value, label: value })) },
];
export function FilterGrid() {
  const [filters, setFilters] = useState<DataGridFilters>({ status: ['진행 중', '검토 중'] });
  // 같은 열의 값은 OR, 다른 열·전체 검색과는 AND입니다.
  // status: [] 또는 status 키 생략은 전체 조회입니다.
  return <DataGrid label="작업 목록" rows={rows} columns={columns}
    getRowId={row => row.id} toolbarSize="sm"
    filters={filters} onFiltersChange={setFilters} />;
}`;

export function DataGridReference() {
  return <>
    <Section id="data-grid-props" part="React API" title="속성 · DataGridProps<T>" className="site-grid-reference" description="필수 데이터부터 상태·표시·내보내기까지 실제 지원하는 속성입니다. 이벤트 콜백의 타입과 연결 방법은 아래 이벤트 표에서 확인하세요.">
      <p className="site-grid-reference-notes">기본값이 undefined인 선택 속성은 생략할 수 있습니다. 제어 속성은 부모 값이 우선하고, default 속성은 최초 비제어 상태에만 적용됩니다. ref는 그리드의 루트 div를 가리킵니다.</p>
      <p className="site-grid-reference-notes">{publicAPINote}</p>
      <PropertyTable title="데이터와 조회 상태" contracts="DataGrid<T>" rows={dataProps} />
      <PropertyTable title="DataGridExternalConditions" contracts="DataGridExternalConditions" rows={[
        ['active','필수','마지막 조회에 외부 조건을 적용했는지 나타냅니다. 입력 중인 값은 제외합니다. 등록 자료 자체가 없다면 false를 전달합니다.'],
        ['onReset','필수','결과 없음 안내에서 조건 초기화를 누르면 그리드의 검색어와 열 필터를 초기화한 뒤 한 번 호출합니다. 앱의 조건도 지우고 다시 조회하세요.'],
      ]} />
      <PropertyTable title="DataGridServerOptions" contracts="DataGridServerOptions" rows={[
        ['rowCount','필수','현재 조건에 맞는 서버의 전체 행 수입니다. 새 응답을 기다리는 동안에는 직전 건수를 유지하세요.'],
        ['request','필수','앱에서 적용한 조회 조건과 페이지입니다. 이 조건으로 받은 행만 rows에 넣습니다.'],
        ['onRequestChange','필수','한 번의 조작에 새 조건을 함께 전달합니다. 앱이 요청을 보내고 최신 응답만 반영합니다. 초기 조회는 앱에서 시작합니다.'],
      ]} />
      <PropertyTable title="DataGridServerRequest" contracts="DataGridServerRequest" rows={[
        ['query','필수','검색어입니다. 비우면 검색 조건을 해제합니다.'],
        ['filters','필수','열 ID별 필터입니다. 필터가 없을 때는 빈 객체를 사용합니다.'],
        ['sortModel','필수','정렬 우선순위대로 나열한 기준입니다. 빈 배열이면 기본 순서를 사용합니다.'],
        ['page','필수','1부터 시작합니다. 검색·필터·정렬·페이지 크기를 바꾸면 1로 돌아갑니다.'],
        ['pageSize','필수','한 페이지에서 요청할 행 수입니다.'],
      ]} />
      <p>서버 조회에서는 현재 페이지에서만 행을 선택하고 파일로 내보냅니다. 다른 페이지에서 선택한 ID는 유지됩니다. 전체 결과를 처리할 때는 서버에서 권한과 최신 데이터를 다시 확인하세요.</p>
      <PropertyTable title="검색·정렬·선택 상태" contracts="DataGrid<T>" rows={stateProps} />
      <PropertyTable title="페이지·밀도·가상화와 표시" contracts="DataGrid<T>" rows={displayProps} />
      <PropertyTable title="설정 자동 저장" contracts="DataGrid<T>" rows={[
        ['storageKey','undefined','사용자, 화면과 표를 구분하는 키입니다. 지정하면 설정을 localStorage의 ids:data-grid: 뒤에 이 키를 붙인 항목에 저장하고 복원합니다. 생략하거나 빈 문자열이면 저장소를 사용하지 않습니다.'],
        ['persist','undefined','저장하고 복원할 항목입니다. 생략하면 여덟 항목을 모두 저장합니다. 앱이 지정한 제어 속성은 저장값보다 우선합니다.'],
      ]} />
      <DetailTable title="설정 자동 저장 함수와 타입" rows={[
        ['clearDataGridStorage(storageKey: string): void', '해당 storageKey의 저장값만 삭제합니다. 화면에 적용한 설정은 바뀌지 않으므로 React key를 바꿔 다시 마운트하고 앱의 제어값도 초기화하세요.'],
        ['DataGridPersistKey', "'columnWidths' | 'columnOrder' | 'hiddenColumnIds' | 'pinnedColumns' | 'density' | 'pageSize' | 'sortModel' | 'rowGrouping'입니다. server를 사용하면 sortModel과 pageSize는 저장하지 않습니다."],
      ]} />
      <PropertyTable title="CSV·Excel 내보내기" contracts="DataGrid<T>" rows={exportProps} />
    </Section>

    <Section id="data-grid-slots-api" numbered={false} title="영역별 컴포넌트 교체" className="site-grid-reference" description="도구를 추가하거나 순서만 바꿀 때는 toolbarActions와 toolbarOrder를 사용합니다. 배치나 조작 방식을 바꿀 때는 slots의 원하는 키에 컴포넌트를 전달합니다.">
      <PropertyTable title="DataGridSlots" contracts="DataGridSlots" rows={[
        ['toolbar','undefined','제목과 도구를 교체합니다. null은 둘을 모두 숨깁니다. 적용한 숨은 필터, 전체 검색 결과 선택과 내보내기 오류는 그리드가 계속 표시합니다.'],
        ['emptyState','undefined','미등록·검색 결과 없음 안내를 교체합니다. null은 본문 안내만 숨깁니다. 조회 중·실패·재시도는 그리드가 표시합니다.'],
        ['pagination','undefined','건수와 페이지 크기는 유지하고 이동만 교체합니다. null은 이동만 숨깁니다. footer 지정, pagination=false, 조회 중 또는 실패 시에는 사용하지 않습니다. 가상 스크롤에서는 pagination을 켜야 합니다.'],
      ]} />
      <PropertyTable title="DataGridToolbarProps" contracts="DataGridToolbarProps" rows={[
        ['heading','기본 제목','제목과 전체 또는 선택 건수입니다.'],
        ['tools','현재 도구','DataGridToolbarItem 키로 기본 도구를 꺼냅니다. search는 검색, selection은 selectionActions와 선택 내보내기·해제, actions는 toolbarActions를 포함합니다.'],
        ['order','현재 순서','toolbarOrder를 반영한 키 배열입니다. 교체한 툴바에서는 렌더링한 순서가 Tab 순서입니다.'],
        ['totalCount','전체 건수','전달한 행 수입니다. 서버 조회에서는 서버가 돌려준 전체 건수입니다.'],
        ['filteredCount','결과 건수','검색과 필터를 통과한 모든 페이지의 행 수입니다. 조회 중이거나 실패하면 0입니다.'],
        ['selectedCount','현재 선택','검색 결과에 없는 행까지 포함합니다.'],
        ['loading / hasError','조회 상태','직접 만든 작업의 비활성 여부를 정할 때 사용합니다.'],
        ['canExport / canExportSelected','저장 가능 여부','현재 결과 또는 선택 행을 내보낼 수 있는지 각각 알려 줍니다. 서버 조회에서는 현재 페이지의 행만 계산합니다.'],
      ]} />
      <PropertyTable title="DataGridEmptyStateProps" contracts="DataGridEmptyStateProps" rows={[
        ['reason','현재 상태','empty는 등록된 행이 없는 상태, noResults는 검색·필터 결과가 없는 상태입니다.'],
        ['message','기본 안내','empty는 emptyMessage, noResults는 언어별 검색 결과 없음 문구를 전달합니다.'],
        ['onReset','noResults일 때만','버튼의 onClick에 연결합니다. 검색·필터·페이지를 초기화하고 버튼이 사라지면 검색창, 열 필터, 표 순으로 포커스를 복귀합니다.'],
      ]} />
      <PropertyTable title="DataGridPaginationProps" contracts="DataGridPaginationProps" rows={[
        ['label','지역화된 이름','페이지 이동 nav의 aria-label에 연결합니다.'],
        ['page / pageCount','현재 페이지 상태','현재 페이지와 전체 페이지 수입니다. 첫 페이지는 1입니다.'],
        ['canPrevious / canNext','이동 가능 여부','이전·다음 버튼의 disabled를 정합니다.'],
        ['onPageChange','이동 함수','목표 페이지 번호를 넘깁니다. 범위 밖이나 현재 페이지는 무시하며 미저장 편집이 있으면 이동을 막습니다.'],
      ]} />
      <p className="site-grid-reference-notes">컴포넌트는 렌더 함수 밖에 선언해 입력 포커스를 유지하세요. 기본 도구는 한 번씩 그대로 배치하면 이름·이벤트·ref·상태와 classNames.search, selection, toolbarActions가 유지됩니다. 툴바 바깥과 도구 묶음에는 toolbar와 tools, 하단에는 footer가 그대로 적용됩니다.</p>
      <p className="site-grid-reference-notes">결과 건수와 빈 상태는 그리드가 한 번만 알립니다. 교체한 UI에 별도 라이브 영역을 추가하지 마세요. 직접 만든 버튼의 이름·키보드 조작·비활성 표시는 앱이 지정합니다. 제어 모드에서는 변경 콜백의 값을 앱 상태에 반영하세요.</p>
    </Section>
    <Section id="data-grid-toolbar" title="상단 도구 모음" className="site-grid-reference" description="toolbarSize로 상단 도구와 컬럼 필터의 공통 크기를, toolbarOrder로 도구의 배치와 Tab 순서를 설정합니다. 내장 도구는 표시 속성으로 설정하고, 업무 버튼은 toolbarActions 또는 selectionActions로 추가합니다. 아이콘 버튼으로 표시하는 내장 도구는 접근 가능한 이름과 툴팁을 제공합니다. 제목과 데이터가 먼저 보이도록 내장 도구는 중립색 외곽선으로 표시하고, 켜진 컬럼 필터와 밀도 토글은 다른 눌림 버튼처럼 연한 강조 배경과 테두리로 구분합니다.">
      <DetailTable title="내장 도구의 역할" rows={[
        ['컬럼 필터 토글', 'showColumnFilterToggle=true이고 필터 가능한 열이 있으면 표시합니다. 초기에는 꺼져 있으며 켜면 열별 필터 행을 표시하고 조건을 적용합니다. 끄면 필터 행을 숨기고 조건을 적용하지 않으며 onFiltersChange({})로 초기화를 요청합니다.'],
        ['밀도 전환', '기본 행 간격과 compact를 전환합니다. 로딩·오류 상태에서는 비활성화합니다.'],
        ['표시 열', '열이 둘 이상일 때 표시 열 메뉴를 제공합니다. 최소 한 개의 열은 유지하며, 숨긴 열은 exportColumns가 all일 때만 CSV·XLSX에 저장하고 exportable이 false인 열은 항상 제외합니다. ‘기본 열 복원’은 defaultHiddenColumnIds와 defaultColumnOrder에 맞춰 열 표시와 순서를 되돌리고 검색·필터·정렬·선택·페이지와 조절한 열 너비는 유지합니다. 복원으로 숨긴 열의 필터는 숨긴 열 필터에 표시합니다.'],
        ['검색', '전체 rows에서 accessor 값을 검색합니다. 검색어를 제어하려면 query와 onQueryChange를 함께 연결합니다.'],
        ['CSV·Excel 내보내기', '그리드 너비가 600px 이하이면 ‘내보내기’ 메뉴 하나로 묶고 대상 범위와 건수 아래에 형식을 표시합니다. 행을 선택하면 같은 메뉴에 선택한 행이 추가됩니다. 형식이 하나이고 선택한 행이 없으면 버튼으로 표시합니다. slots.toolbar로 배치를 바꾸면 tools.export와 tools.selection이 각각의 내보내기를 유지합니다. 화면의 열 순서로 저장합니다. 서버 조회 시 현재 페이지, 그 밖에는 페이지나 가상화 여부에 관계없이 검색·필터·정렬 결과 전체가 대상입니다. 로딩·오류·결과 없음·저장 중에는 비활성화합니다.'],
        ['선택 도구', 'selectable이며 선택 가능한 행을 선택하면 selection 묶음을 표시합니다. 선택 해제와 exportable일 때의 형식별 선택 행 내보내기가 포함됩니다. 그리드 너비가 600px 이하인 기본 도구 모음에서는 선택 행 내보내기를 export 위치의 메뉴에 표시합니다. CSV·Excel 모두 검색 결과 밖의 선택도 포함합니다. selectionActions로 직접 구현한 선택 작업을 추가할 수 있습니다. 600px 이하 화면에서는 선택 전에도 내장 선택 도구의 공간을 확보해 툴바 높이를 유지하며, selectionActions는 내용에 따라 줄바꿈합니다.'],
        ['필터 초기화', '적용 중인 열별 필터 값이 있을 때 resetFilters 위치에 표시합니다. 클릭하면 필터를 비우고 onFiltersChange({})를 호출합니다.'],
      ]} />
      <PropertyTable title="상단 도구의 표시와 제어" contracts="DataGrid<T>" rows={[
        ['toolbarSize',"'sm'",'검색 입력과 내장 도구, size를 생략한 자식 도구 및 컬럼 필터(text·number·select·multi-select)에 함께 적용합니다. 기본 토큰의 높이는 sm 32px·md 36px·lg 40px이며 화면 조정의 컨트롤 높이에 따라 변합니다. 자식에 명시한 size가 우선합니다.'],
        ['toolbarOrder','기본 순서','배열에 지정한 키부터 배치하고, 누락한 키는 아래 기본 순서로 뒤에 붙입니다. 중복·알 수 없는 키는 무시합니다. 각 도구의 표시 조건은 유지하며 화면·DOM·Tab 순서가 함께 바뀝니다.'],
        ['showColumnFilterToggle','false','true이고 필터 가능한 열이 있으면 컬럼 필터 토글을 표시하고 필터 행을 닫은 상태로 시작합니다. 켜면 필터 행과 조건을 적용하고 끄면 필터 행을 숨기고 조건을 적용하지 않으며 onFiltersChange({})로 초기화를 요청합니다. false이면 토글 없이 필터 가능한 열의 필터 행과 조건을 항상 적용합니다.'],
        ['showDensityToggle','true','밀도 버튼을 표시합니다. false로 숨겨도 지정한 밀도는 유지합니다.'],
        ['density / defaultDensity',"undefined / 'default'",'현재 밀도를 제어하거나 최초 밀도를 지정합니다. density만 전달하면 읽기 전용이며 내장 토글을 숨깁니다.'],
        ['onDensityChange','undefined','내장 토글이 전달한 다음 밀도를 부모 상태에 반영합니다.'],
        ['showColumnVisibility','true','표시 열 메뉴를 숨기려면 false로 지정합니다. 메뉴의 ‘기본 열 복원’도 함께 숨겨집니다.'],
        ['defaultHiddenColumnIds','[]','최초에 숨길 열 ID이자 ‘기본 열 복원’의 기준입니다. 사용자가 바꾼 구성을 저장하려면 hiddenColumnIds와 onHiddenColumnIdsChange를 연결합니다.'],
        ['searchable / searchLabel',"true / LocaleProvider의 dataGrid.search",'검색 입력의 표시 여부와 접근 가능한 이름을 지정합니다. searchable=false이면 전체 검색도 적용하지 않습니다.'],
        ['exportable / exportFormats',"false / ['csv']","전체·선택 내보내기를 켜고 csv·xlsx 형식을 지정합니다. exportFormats={['csv', 'xlsx']}이면 두 형식을 제공합니다. 그리드 너비가 600px 이하이면 내보낼 범위별로 메뉴 하나를 표시합니다."],
        ['exportFileName',"'data-grid.csv'",'형식에 맞는 제안 파일명을 지정합니다. 선택 행 파일명에는 -selected.csv 또는 -selected.xlsx를 붙입니다.'],
        ['toolbarActions','undefined','직접 구현한 상시 작업의 UI를 전달하는 확장 슬롯입니다. 기본 위치는 내장 도구 뒤이며 toolbarOrder의 actions로 묶음 전체를 이동합니다. 묶음 안의 버튼 순서는 전달한 JSX로 정합니다.'],
        ['selectionActions','undefined','직접 구현한 선택 작업의 UI를 전달하는 확장 슬롯입니다. selectable이며 유효한 선택이 있을 때 표시하고 toolbarOrder의 selection으로 선택 내보내기·해제와 함께 이동합니다. 부모에서 선택 상태를 연결합니다.'],
      ]} />
      <DetailTable title="DataGridToolbarItem 순서 키" rows={[
        ['기본 순서', 'search → selection → columnFilters → density → columns → export → resetFilters → actions'],
        ['search', 'searchable일 때 표시하는 전체 검색 입력입니다.'],
        ['selection', '행 선택 후 표시하는 형식별 선택 행 내보내기·선택 해제·selectionActions 묶음입니다.'],
        ['columnFilters', 'showColumnFilterToggle이고 필터 가능한 열이 있을 때 표시하는 컬럼 필터 토글입니다.'],
        ['density', 'showDensityToggle로 표시하는 행 밀도 토글입니다. density만 제어하고 onDensityChange가 없으면 숨깁니다.'],
        ['columns', 'showColumnVisibility이고 열이 둘 이상일 때 표시하는 표시 열 메뉴입니다.'],
        ['export', 'exportable일 때 exportFormats 순서대로 표시하는 전체 CSV·Excel 내보내기 묶음입니다.'],
        ['resetFilters', '적용 중인 열별 필터 값이 있을 때 표시하는 필터 초기화입니다.'],
        ['actions', '선택 여부와 무관하게 표시하는 toolbarActions 묶음입니다.'],
      ]} />
      <p className="site-grid-reference-notes">DataGridToolbarItem은 위 8개 문자열의 유니언 타입이며 패키지에서 내보냅니다. 예제에서 컬럼 필터를 켜고 값을 입력하면 필터 초기화가 나타나고, 행을 선택하면 선택 행 CSV·선택 행 Excel·선택 해제가 나타납니다.</p>
      <p className="site-grid-reference-notes">toolbarSize는 상단 도구와 컬럼 필터의 공통 크기를 조정하며 본문 행 밀도와 푸터 크기에 영향을 주지 않습니다. 표시 열 팝업 안의 도구는 md를 유지합니다. toolbarOrder는 selection과 actions 묶음 전체를 이동하며, 추가 버튼 각각의 순서는 JSX 순서로 지정합니다.</p>
      <p className="site-grid-reference-notes">추가한 버튼은 loading·error에서도 자동으로 비활성화되지 않습니다. 각 버튼의 disabled와 오류 처리를 직접 연결하세요. 내장 내보내기 완료 전용 콜백은 제공하지 않습니다. CSV·Excel 저장을 직접 처리하려면 아래 독립 API를 사용하세요.</p>
      <p className="site-grid-reference-notes">상단 도구 확장 섹션에서 toolbarActions·selectionActions의 동작 예제와 상태 연결 코드를 확인하세요. 업무 동작은 호출 측에서 직접 구현합니다.</p>
    </Section>

    <Section id="data-grid-columns" title="열과 관련 타입" className="site-grid-reference" description="화면의 표현은 cell로, 검색·정렬·필터·편집의 원시 값은 accessor로, 파일에만 저장할 값은 exportAccessor로 구분합니다.">
      <PropertyTable title="DataGridColumn<T>" contracts="DataGridColumn<T>" rows={columnProps} />
      <PropertyTable title="DataGridViewSettings" contracts="DataGridViewSettings" rows={[
        ['hiddenColumnIds','필수','숨긴 열의 ID 목록입니다. 접근 권한이 없는 열은 앱에서 columns에서 제외하세요.'],
        ['columnWidths','필수','열 ID별로 저장한 너비(px)입니다.'],
        ['columnOrder','필수','보기를 저장할 때 숨긴 열까지 포함한 전체 열 ID의 순서입니다.'],
        ['pinnedColumns','필수','열 ID별로 고정할 방향(start 또는 end)을 지정합니다. 비어 있으면 고정하지 않습니다.'],
        ['density','필수','표에 적용할 행 밀도(default 또는 compact)입니다.'],
      ]} />
      <DetailTable title="보기 설정 함수" rows={[
        ['normalizeDataGridView(saved, columns, defaults?)','저장한 값을 현재 열에 맞춥니다. 새 열에는 기본 표시와 고정 설정을 적용합니다.'],
        ['pinDataGridColumns(columns, pinnedColumns)','원본을 그대로 두고 각 열에 보기의 고정 방향을 반영한 배열을 반환합니다.'],
        ['isSameDataGridView(a, b)','두 보기의 열 배치와 밀도를 비교합니다. 열을 숨긴 순서와 너비를 바꾼 순서는 무시합니다.'],
      ]} />
      <PropertyTable title="DataGridNumberOptions" contracts="DataGridNumberOptions" rows={[
        ['grouping','false','셀, 편집기와 필터에 천 단위 쉼표를 표시합니다. 저장값과 필터 값에는 쉼표가 없습니다.'],
        ['decimals',"'any'",'소수 자릿수의 상한입니다. 0~6 또는 any를 지정합니다. 셀은 반올림해 표시하고 편집기는 넘긴 입력을 오류로 안내합니다. 필터 입력은 제한하지 않습니다.'],
        ['prefix','undefined','숫자 앞에 표시할 단위입니다.'],
        ['suffix','undefined','숫자 뒤에 표시할 단위입니다. valueParser가 있는 열의 필터에는 prefix와 suffix를 표시하지 않습니다.'],
        ['min','undefined','편집기에 입력할 수 있는 최솟값입니다. valueParser로 변환하기 전의 입력을 검사합니다. 필터에는 적용하지 않습니다.'],
        ['max','undefined','편집기에 입력할 수 있는 최댓값입니다. 적용 기준은 min과 같습니다.'],
        ['step','1','증감 버튼과 방향키로 바꾸는 폭입니다. decimals로 나타낼 수 있는 양수여야 합니다. valueParser가 있는 열의 필터에는 적용하지 않습니다.'],
      ]} />
      <PropertyTable title="DataGridEditorOption" contracts="DataGridEditorOption" rows={[
        ['value','필수','저장할 문자열입니다. 빈 문자열은 값을 지우는 항목입니다.'],
        ['label','필수','목록에 표시할 이름입니다.'],
        ['disabled','false','선택할 수 없는 항목입니다.'],
      ]} />
      <PropertyTable title="DataGridEditorProps" contracts="DataGridEditorProps" rows={[
        ['label','제공','입력의 접근 가능한 이름입니다.'],
        ['value','제공','편집 중인 문자열입니다.'],
        ['onValueChange','제공','입력할 때마다 새 초안을 넘깁니다.'],
        ['commit','제공','현재 초안을 검사하고 저장합니다. 값을 선택하자마자 저장하려면 새 문자열을 직접 전달합니다.'],
        ['cancel','제공','편집을 취소합니다.'],
        ['readOnly','제공','저장을 기다리는 동안 입력값을 바꾸지 못하게 합니다.'],
        ['inputProps','제공','오류 상태와 설명을 연결하도록 실제 입력 요소에 펼쳐 전달합니다.'],
      ]} />
      <PropertyTable title="DataGridCellSaveResult" contracts="DataGridCellSaveResult" rows={[
        ['error','undefined','저장을 거부한 이유입니다. 오류 문구가 없으면 성공으로 처리합니다.'],
      ]} />
      <CodeExample title="상태·편집 타입">{`type DataGridSort = { columnId: string; direction: 'asc' | 'desc' };
type DataGridSortModel = readonly DataGridSort[];
type DataGridFilters = Record<string, string | string[] | { min?: string; max?: string }>;
type DataGridExportFormat = 'csv' | 'xlsx';
type DataGridCellEdit<T> = {
  row: T; rowId: string; columnId: string; value: string;
  nextRow?: T; // valueSetter를 지정한 열에서만 전달합니다.
};

// text/select는 문자열, multi-select는 배열, number는 min/max 문자열입니다.
const filters: DataGridFilters = {
  name: '문서', status: ['진행 중', '검토 중'], hours: { min: '0', max: '40' },
};`}</CodeExample>
      <PropertyTable title="DataGridVirtualizationOptions" contracts="DataGridVirtualizationOptions" rows={[
        ['estimateRowHeight','56 / compact: 40','최초 행 높이 추정치(px)입니다. 유한한 양수는 16~1000으로 제한하며 실제로 렌더링된 행은 측정한 높이를 사용합니다. 실제 행 높이에 가까울수록 스크롤 위치 보정이 줄어듭니다. 카드에는 적용하지 않습니다.'],
        ['overscan','8','뷰포트 앞뒤에 여유로 렌더링할 행 수입니다. 유한한 0 이상의 수를 내림해 0~100으로 제한합니다. 편집·포커스 유지용 행은 별도로 남을 수 있습니다.'],
      ]} />
      <PropertyTable title="DataGridColumnVirtualizationOptions" contracts="DataGridColumnVirtualizationOptions" rows={[
        ['overscan','3','화면 앞뒤에 여유로 렌더링할 열 수입니다. 유한한 0 이상의 수를 내림해 0~20으로 제한합니다. 고정·편집·포커스 유지용 열은 별도로 남을 수 있습니다.'],
      ]} />
      <PropertyTable title="DataGridColumnGroup" contracts="DataGridColumnGroup" rows={[
        ['id','필수','그룹의 고유 ID입니다. 이름이 같은 그룹도 이 값으로 구분합니다.'],
        ['header','필수','상위 제목입니다. 하위 열의 접근 가능한 이름, 카드의 항목 이름과 내보낸 파일의 제목 앞에도 붙입니다.'],
        ['children','필수','하위 열의 ID 또는 하위 그룹입니다. 열의 순서는 바꾸지 않습니다. 여러 그룹에 넣은 열은 처음 찾은 그룹에만 포함합니다.'],
        ['align',"'center'",'상위 제목의 텍스트 정렬입니다.'],
      ]} />
      <PropertyTable title="DataGridRowGrouping<T>" contracts="DataGridRowGrouping<T>" rows={[
        ['columnIds','필수','그룹 기준으로 사용할 열 ID입니다. 두 개 이상이면 순서대로 안쪽 그룹을 만들고, 없는 열 ID는 무시합니다.'],
        ['getGroupKey','undefined','같은 그룹인지 비교할 키입니다. 이름이 같은 다른 대상을 구분하려면 고유 ID를 반환합니다. 생략하면 accessor 값을 사용합니다.'],
        ['getGroupLabel','undefined','그룹의 첫 행을 받아 제목을 반환합니다. 생략하면 열의 표시 형식을 적용한 accessor 값을 사용합니다.'],
        ['aggregates','{}','열 ID별 소계 방법입니다. 필터를 통과한 그룹 전체를 계산합니다. server를 사용하면 받은 페이지의 행만 계산하고 범위를 함께 표시합니다.'],
        ['getGroupValues','undefined','앱이나 서버가 계산한 그룹 전체의 건수와 소계를 반환합니다. 값을 반환한 그룹에는 aggregates를 적용하지 않고, undefined를 반환하면 aggregates로 계산합니다.'],
      ]} />
      <PropertyTable title="DataGridRowGroup<T>" contracts="DataGridRowGroup<T>" rows={[
        ['id','필수','collapsedGroupIds에 사용하는 ID입니다.'],
        ['columnId','필수','이 단계의 기준 열 ID입니다.'],
        ['keys','필수','첫 단계부터 이 그룹까지의 키입니다.'],
        ['rows','필수','검색과 필터를 통과한 그룹의 모든 행입니다. server를 사용하면 받은 페이지의 행만 포함합니다.'],
      ]} />
      <PropertyTable title="DataGridRowGroupValues" contracts="DataGridRowGroupValues" rows={[
        ['count','undefined','그룹 전체의 행 수입니다. 생략하면 받은 행 수를 이 페이지의 건수로 표시합니다.'],
        ['values','{}','열 ID별 소계입니다. 없는 열은 대시로 표시하며 aggregates로 대신 계산하지 않습니다.'],
      ]} />
      <PropertyTable title="DataGridSummaryRow<T>" contracts="DataGridSummaryRow<T>" rows={[
        ['id','필수','집계 행의 고유 ID입니다.'],
        ['label',"LocaleProvider의 dataGrid.summary · '집계'",'집계 행의 이름입니다. 집계 범위와 건수를 항상 함께 표시합니다.'],
        ['scope',"'filtered'",'page는 현재 페이지, filtered는 검색과 필터를 통과한 모든 페이지, selected는 조회 조건에 가려진 행도 포함한 선택 행입니다.'],
        ['aggregates','{}','열 ID별 집계 방법입니다. server를 사용하고 범위에 받지 않은 행이 있으면 계산하지 않고 대시를 표시합니다. count는 서버가 보낸 건수를 표시합니다.'],
        ['values','{}','앱이나 서버에서 계산한 열 ID별 표시 값입니다. 같은 열의 aggregates보다 우선합니다.'],
      ]} />
      <PropertyTable title="DataGridAggregateContext<T>" contracts="DataGridAggregateContext<T>" rows={[
        ['rows','필수','집계 범위에 포함된 데이터 행입니다.'],
        ['values','필수','이 열에서 숫자로 읽을 수 있는 accessor 값입니다. 0은 포함하고 빈 값과 숫자가 아닌 값은 제외합니다.'],
        ['columnId','필수','집계하는 열의 ID입니다.'],
      ]} />
      <DetailTable title="집계와 열 메뉴 타입" rows={[
        ['DataGridAggregate<T>', "'sum' | 'average' | 'count' 또는 DataGridAggregateContext<T>를 받아 표시할 내용을 반환하는 함수입니다. sum과 average는 숫자로 읽을 수 있는 값만 계산하고 열의 numberOptions로 표시합니다. count는 빈 값도 포함한 행 수입니다."],
        ['DataGridColumnMenuItem', "'sort' | 'filter' | 'pin' | 'hide' | 'width'입니다. 메뉴에는 이 순서로 표시합니다."],
      ]} />
      <PropertyTable title="DataGridFooterContext<T>" contracts="DataGridFooterContext<T>" rows={[
        ['totalCount','전체 건수','기본 방식은 rows.length입니다. 서버 조회에서는 조건에 맞는 server.rowCount입니다.'],
        ['filteredCount / filteredRows','조회 결과','기본 방식은 모든 페이지의 결과입니다. 서버 조회는 전체 결과 건수와 현재 페이지 행만 전달합니다. 로딩·오류에서는 0과 빈 배열입니다.'],
        ['selectedCount / selectedRows','유효한 선택','선택 건수는 다른 페이지까지 포함하고 행은 rows에 있는 것만 원본 순서로 제공합니다. 삭제되거나 선택 불가능한 행은 제외하고 selectable=false에서는 비웁니다.'],
        ['pageRows','현재 페이지','가상 렌더링 범위와 무관하게 현재 페이지 전체를 제공합니다. pagination=false이면 filteredRows와 같고 로딩·오류에서는 빈 배열입니다.'],
        ['page / pageCount / pageSize / pagination','현재 페이지 상태','페이지네이션을 끄면 page·pageCount는 1이며 pageSize는 설정값을 유지합니다.'],
        ['loading / hasError','조회 상태','합계 대신 조회 중·실패 안내를 표시할 때 사용합니다.'],
      ]} />
      <CodeExample title="복수 선택 필터와 상태 연결">{multiFilterExample}</CodeExample>
      <p className="site-grid-reference-notes">복수 필터는 팝업 검색을 제공하며 선택값을 첫 항목과 나머지 개수로 요약합니다. 검색은 선택값을 바꾸지 않고, 마지막 항목을 해제하면 빈 배열을 전달해 전체 조회로 돌아갑니다. 필터 초기화·조건 초기화·컬럼 필터 끄기도 배열 조건을 함께 비웁니다.</p>
      <CodeExample title="px·%·flex를 함께 사용하는 열 너비">{sizingExample}</CodeExample>
      <p className="site-grid-reference-notes">최소 너비 합이 뷰포트보다 크면 가로로 스크롤합니다. 최대 너비 합이 작으면 빈 공간이 남을 수 있습니다. 너비를 조절하면 그 열의 앞쪽 열이 현재 너비를 유지하고 뒤쪽의 가변 열은 남은 공간을 나눕니다. 핸들을 더블클릭하거나 Enter를 눌러 조절값을 지우면 함께 고정한 열도 원래 설정을 따릅니다. columnWidths, defaultColumnWidths, onColumnWidthsChange 중 하나라도 지정하면 앞쪽 flex·% 열의 너비도 저장할 값에 포함하므로, 이 열들은 각각 복구해야 원래 설정으로 돌아갑니다.</p>
    </Section>

    <Section id="data-grid-events" title="이벤트와 부모 상태 연결" className="site-grid-reference" description="콜백은 모두 선택 속성이며 기본값은 undefined입니다. 상태를 제어하면 콜백에서 다음 값을 부모 상태에 반영하세요.">
      <EventTable contracts="DataGrid<T>" rows={events} />
      <p className="site-grid-reference-notes">query·filters·선택·page·pageSize·숨긴 열·열 너비를 제어하면 콜백에서 부모 상태를 갱신해야 사용자 변경을 반영합니다. 밀도는 density만 넘겨도 읽기 전용 표시가 가능하며 토글을 숨깁니다. 정렬의 제어 우선순위는 sortModel → sort → 내부 상태입니다.</p>
      <CodeExample title="제어 상태와 숫자 셀 편집">{controlledExample}</CodeExample>
    </Section>

    <Section id="data-grid-styles" part="동작과 스타일" title="스타일과 표시 사용자화" className="site-grid-reference" description="레이아웃은 지원 속성으로 지정하고, 세부 표현은 className과 classNames에 앱의 클래스를 전달해 바꿉니다.">
      <DetailTable title="스타일을 지정하는 지원 API" rows={[
        ['className', '그리드 바깥 요소에 클래스를 추가합니다. DataGridProps는 일반 div 속성을 상속하지 않으므로 style 대신 이 클래스에 CSS를 작성합니다.'],
        ['classNames', '안쪽 영역에 클래스를 추가합니다. 키와 붙는 요소는 아래 표에서 확인하세요.'],
        ['density / defaultDensity', '기본·compact의 행 간격을 선택합니다. 현재 밀도는 그리드 바깥 요소의 data-density에 표시됩니다. default는 Table의 md, compact는 sm 행 간격을 사용합니다.'],
        ['showColumnDividers / showSideBorders', '본문의 열 구분선과 그리드의 좌우 외곽선을 각각 표시합니다. 이전처럼 양옆을 닫으려면 showSideBorders만 지정합니다.'],
        ['maxHeight', '표 뷰포트의 최대 높이입니다. 툴바와 푸터는 이 높이에 포함되지 않습니다.'],
        ['fillHeight', '높이가 정해진 세로 flex 컨테이너의 남은 높이를 채웁니다.'],
        ['columns: width / flex / minWidth / maxWidth', '열 너비는 이 속성으로 계산합니다. 헤더·셀에 CSS width를 별도로 지정하기보다 열 정의를 변경하세요.'],
        ['columns: align / pinned / cell', '정렬·시작 또는 끝 고정·셀 표시를 설정합니다. cell에서 반환한 요소에는 자체 className을 지정할 수 있습니다.'],
      ]} />
      <div className="site-grid-reference-group"><h3>사용하는 CSS 토큰</h3>
        <DetailTable title="데이터그리드 CSS 토큰" rows={[
          ['--ids-surface-raised / --ids-surface', '그리드·본문·고정 셀의 배경 / 헤더·필터 행의 배경입니다.'],
          ['--ids-border / --ids-border-subtle / --ids-control-radius', '위아래 경계·좌우 외곽선·헤더 경계 / 행과 열 구분선·고정 열과 선택 도구 구분선 / 모서리 반경입니다.'],
          ['--ids-text / --ids-text-secondary / --ids-text-muted', '기본 글자 / 보조 안내와 편집 아이콘 / 숫자 필터 구분선 등의 색입니다.'],
          ['--ids-surface-selected / --ids-surface-selected-hover / --ids-surface-hover', '선택 행 / 선택 행의 hover / 선택하지 않은 행의 hover와 키보드 포커스 배경입니다. 고정 셀과 선택 셀까지 같은 배경을 적용합니다.'],
          ['--ids-primary / --ids-focus / --ids-text-danger', '활성 정렬·너비 핸들 / 키보드 포커스 / 편집 검증 오류의 색입니다.'],
          ['--ids-font-size-body / --ids-line-height-body / --ids-font-size-caption', '기본 글자 크기·줄 높이와 보조 안내·편집 오류의 글자 크기입니다. 기본 설정에서 본문은 14px입니다.'],
          ['--ids-space-01 ~ --ids-space-04 / --ids-space-08','도구 간격, 툴바·푸터·필터·선택 셀의 여백, 빈 상태 안내의 여백에 사용합니다.'],
          ['--ids-icon-size / --ids-control-base-height', '밀도 아이콘 크기 / 편집 저장·취소 버튼의 높이입니다.'],
        ]} />
      </div>
      <div className="site-grid-reference-group"><h3>영역별 클래스와 상태 속성</h3>
        <ClassNamesTable label="DataGrid classNames" rows={[
          ['toolbar', '제목과 도구를 담은 상단 영역입니다. 툴바를 숨겨도 숨긴 필터나 내보내기 오류 등 안내가 있으면 표시합니다.', '상단을 표시할 때 1개'],
          ['tools', '기본 툴바 도구 또는 교체한 툴바를 감싼 영역입니다.', '툴바를 숨기지 않을 때 1개'],
          ['search', '검색 필드의 바깥 요소입니다. 검색창 너비를 여기에 지정합니다.', 'searchable이고 검색 도구를 배치하면 1개'],
          ['selection', '선택한 행의 작업 영역입니다. 선택하기 전에 같은 자리를 비워 두는 요소에도 붙습니다.', 'selectable이고 선택 도구를 배치하면 1개'],
          ['toolbarActions', 'toolbarActions로 전달한 내용을 감싼 영역입니다.', '내용을 전달하고 작업 도구를 배치하면 1개'],
          ['viewport', '스크롤 영역과 스크롤바를 함께 감쌉니다. 표에 남은 높이를 배분할 때 사용합니다.', '1개'],
          ['scroll', '표나 카드 목록이 스크롤되는 영역입니다.', '1개'],
          ['table', 'table 요소입니다.', '표로 표시할 때 1개'],
          ['headerCell', '열 제목 셀입니다. 선택 열과 고정 열을 포함하고 필터 행은 제외합니다.', '보이는 열마다 1개'],
          ['row', '데이터 행입니다. 카드로 표시하면 카드에 붙습니다. 필터 행과 빈 상태 안내에는 붙지 않습니다.', '렌더링한 행마다 1개'],
          ['cell', '데이터 행의 셀입니다. 선택 열과 고정 열을 포함하며 카드에는 붙지 않습니다.', '행의 열마다 1개'],
          ['footer', '하단 영역입니다. footer로 바꾼 내용도 이 영역 안에 표시합니다.', '하단을 표시할 때 1개'],
        ]} />
        <StateTable label="DataGrid 상태 속성" rows={[
          ['className', 'data-density="default" 또는 "compact"', '항상 현재 밀도를 표시합니다.', '생략하지 않습니다.'],
          ['className', 'data-layout="cards"', '그리드 너비가 cardBreakpoint보다 좁아 카드로 표시할 때', '속성이 없습니다.'],
          ['className', 'data-pinning="released"', '다른 열을 표시할 공간이 없어 열 고정을 잠시 해제했을 때', '속성이 없습니다. 600px 이하 화면에서 고정을 해제할 때도 표시하지 않습니다.'],
          ['className', 'data-fill-height="true"', 'fillHeight를 켰을 때', '속성이 없습니다.'],
          ['className', 'data-virtualized="true"', 'virtualized를 켰을 때', '속성이 없습니다.'],
          ['row', 'data-selected="true"', '행을 선택했을 때. 일반 셀과 고정 셀은 이 행의 상태를 따릅니다.', '속성이 없습니다.'],
          ['row', 'data-row-selectable="true"', '행을 눌러 선택할 수 있을 때', '속성이 없습니다.'],
          ['headerCell', 'aria-sort="ascending", "descending" 또는 "none"', '정렬할 수 있는 열에 표시합니다. 여러 열로 정렬하면 첫 번째 기준에만 방향을 표시합니다.', '정렬할 수 없는 열과 두 번째 이후의 정렬 기준에는 속성이 없습니다.'],
          ['headerCell, cell', 'data-pinned="start" / "end"', '고정할 방향을 지정한 열', '속성이 없습니다. 선택 열에도 표시하지 않습니다.'],
          ['selection', 'aria-hidden="true"', '선택한 행이 없어 자리만 비워 둘 때', '속성이 없습니다.'],
          ['scroll', 'aria-busy="true"', 'loading일 때', 'false입니다.'],
        ]} />
      </div>
      <CodeExample title="한 그리드의 검색창과 선택한 행 바꾸기">{stylingExample}</CodeExample>
    </Section>

    <Section id="data-grid-behavior" title="동작 기준과 파일 내보내기 API" className="site-grid-reference" description="데이터 처리 범위, 선택·편집·가상화의 차이와 CSV·Excel 저장 방식을 확인하세요.">
      <dl className="site-grid-reference-notes">
        <div><dt>검색과 필터</dt><dd>전체 검색은 모든 열의 accessor 값과 검색어의 대소문자와 띄어쓰기를 구분하지 않고 부분 일치로 찾습니다. 검색과 각 열 필터는 AND로 적용하며 숨긴 열도 처리에 포함합니다. 숨긴 열에 적용 중인 조건은 툴바 아래 ‘숨긴 열 필터’에 열 이름 · 조건(선택지는 label, 숫자는 최소–최대·이상·이하)으로 표시하고 X 버튼으로 그 조건만 해제합니다. 해제는 해당 키를 뺀 객체를 onFiltersChange로 전달하며, 열을 다시 표시하면 같은 값이 필터 입력에 나타납니다. 숫자 필터의 빈 경계는 제한하지 않고, 숫자로 해석되지 않는 경계도 적용하지 않습니다.</dd></div>
        <div><dt>정렬</dt><dd>일반 클릭은 단일 정렬, Shift+클릭은 조건 추가·변경입니다. 각 열은 오름차순 → 내림차순 → 해제 순환입니다. 숫자는 수치로, 나머지는 한국어 기반 문자열로 비교하며 null·undefined·빈 문자열·NaN은 방향과 무관하게 뒤로 보냅니다. 열에 sortAccessor가 있으면 accessor 대신 그 값을 비교합니다. 동률이면 원래 행 순서를 유지합니다.</dd></div>
        <div><dt>페이지와 가상화</dt><dd>일반 모드는 기본 10행씩 페이지를 나눕니다. virtualized를 켜면 기본적으로 페이지 없이 결과 전체를 스크롤합니다. pagination=true를 함께 주면 먼저 페이지를 나눈 뒤 그 페이지를 가상화합니다. 가상화는 렌더링 행 수를 줄이며 검색·필터·정렬은 전달한 전체 rows에서 계속 실행합니다. 두 모드 모두 검색·필터·정렬 조건, 페이지 크기나 페이지가 바뀌면 세로 스크롤을 처음으로 돌리고 가로 스크롤 위치는 유지합니다.</dd></div>
        <div><dt>그룹과 집계</dt><dd>검색과 필터를 통과한 행으로 그룹의 건수와 소계를 계산합니다. 접은 그룹의 행도 선택, 전체 선택과 내보내기에 포함합니다. Shift 범위 선택은 화면에 펼친 행에만 적용합니다. 그룹 제목과 집계 행은 데이터 행이 아니므로 행 선택, 편집, 내보내기와 페이지 건수에서 제외합니다. 정렬을 바꾸면 그룹 순서도 첫 행의 위치를 따릅니다.</dd></div>
        <div><dt>선택 범위</dt><dd>헤더 체크박스는 페이지 이동이 켜져 있으면 현재 페이지의 선택 가능한 행, 꺼져 있으면 검색 결과 전체에 적용합니다. 기본 방식에서 showSelectAllResults를 켜면 페이지를 모두 선택한 뒤 검색 결과 전체를 별도 버튼으로 선택합니다. 대상은 DataGrid에 전달한 rows이며 서버에서 조회하지 않은 데이터는 포함하지 않습니다. 선택은 안정적인 ID로 페이지와 검색 조건 사이에서 유지하고, 조건을 바꿔도 자동으로 추가·제거하지 않습니다. 링크·버튼·입력 조작과 텍스트 드래그는 행 클릭 선택을 바꾸지 않습니다. 사용자 요소에는 data-grid-ignore-row-click을 넣어 행 클릭 선택에서 제외할 수 있습니다.</dd></div>
        <div><dt>편집</dt><dd>열의 editable과 그리드의 onCellEdit 또는 onCellSave가 필요합니다. Enter·저장으로 확정하고 Escape·취소로 닫습니다. blur만으로는 저장하거나 취소하지 않으며, 값을 바꾼 채 다른 셀을 편집하거나 검색·필터·정렬·페이지를 바꾸면 이동하지 않고 먼저 저장하거나 취소하도록 안내합니다. 편집을 마치면 해당 셀의 편집 버튼으로 포커스를 돌려줍니다. 그리드는 rows를 수정하지 않으므로 부모가 저장 결과를 반영해야 합니다. onCellSave가 실패하면 해당 셀에 오류와 초안을 남깁니다. 다시 저장할 때만 앱에 재요청합니다. 편집 중인 행이 현재 결과에서 사라지거나 열이 숨겨지거나 로딩·오류 상태가 되면 편집을 닫습니다.</dd></div>
        <div><dt>너비 조절</dt><dd>핸들 드래그 또는 ←·→로 10px씩, Shift와 함께 누르면 1px씩 조절합니다. Home·End는 최소·최대 너비로 이동합니다. 조절한 너비는 px 값으로 유지하고 onColumnWidthsChange로 전달하며 Enter·더블클릭으로 원래 width·flex를 복구합니다. 열 표시가 바뀌거나 뷰포트가 변하면 고정되지 않은 비율·flex 열은 다시 계산합니다. 숨겨진 탭에서는 마지막으로 측정한 크기를 유지하고, 다시 표시하면 화면을 그리기 전에 열 너비와 스크롤바를 갱신합니다.</dd></div>
        <div><dt>카드 표시</dt><dd>그리드 너비가 cardBreakpoint보다 좁으면 table 대신 목록으로 렌더링하고, 행마다 카드 하나를 표시합니다. 검색·필터·정렬·선택·페이지·편집은 표와 같은 상태를 사용합니다. 전체 선택과 정렬 기준은 카드 위에 표시하며, 여기서 정렬 기준을 고르면 단일 정렬이 됩니다. showColumnFilterToggle이 false여도 열 필터는 필터 버튼을 눌러야 열리고, 닫은 동안에도 조건을 적용하며 ‘적용한 필터’에 표시합니다. 열 너비·고정·구분선·align·truncate는 카드에 적용하지 않습니다. maxHeight와 fillHeight, 가상 스크롤은 카드에서도 그리드 안에서 스크롤합니다. 셀을 편집하는 동안에는 너비가 바뀌어도 저장하거나 취소할 때까지 표시 방법을 유지합니다.</dd></div>
        <div><dt>스크롤</dt><dd>본문이 넘치면 헤더 아래 본문 영역에 브라우저 기본 모양의 세로 스크롤바를 표시합니다. 스크롤바에 포커스하면 방향키·PageUp·PageDown·Home·End로 이동합니다. 가상화에서는 스크롤바를 드래그할 때 목적지 행을 먼저 렌더링한 뒤 이동하고, 스크롤하는 동안 행 hover 강조를 멈춥니다.</dd></div>
        <div><dt>접근성</dt><dd>네이티브 table로(카드에서는 목록으로) 렌더링하며 정렬 버튼·필터·체크박스·편집 컨트롤을 Tab으로 탐색합니다. truncate로 잘린 셀도 Tab으로 이동해 전체 내용을 볼 수 있습니다. 화면낭독기에는 말줄임과 관계없이 전체 내용을 전달합니다. 방향키 셀 이동을 제공하지 않으므로 role="grid"를 지정하지 않습니다. 첫 정렬 조건은 aria-sort로, 다중 정렬의 방향과 우선순위는 정렬 버튼의 설명으로 전달합니다. 헤더 체크박스는 일부만 선택하면 indeterminate로 표시합니다.</dd></div>
        <div><dt>가상화와 보조기기</dt><dd>가상화는 TanStack Virtual을 사용합니다. 헤더를 포함한 행 순서와 전체 행 수를 aria-rowindex·aria-rowcount로 전달하고, 떨어진 행 사이의 빈 공간 행은 접근성 트리에서 제외합니다. 열 가상화에서는 전체 열 수와 각 셀의 실제 위치를 aria-colcount·aria-colindex로 전달합니다. 행 수 정보가 화면 밖의 행을 바로 탐색할 수 있다는 뜻은 아니므로 보조기기 동작은 사용 환경에서 확인하세요. 보조기기로 모든 행을 차례로 읽어야 하면 virtualized={'{false}'}와 페이지 이동을 사용하세요.</dd></div>
        <div><dt>파일 내보내기 범위</dt><dd>CSV·XLSX의 전체 내보내기는 검색·필터·정렬 결과 전체를 화면의 열 순서로 저장합니다. 보이는 열만 저장하며, exportColumns를 all로 지정하면 숨긴 열까지 저장합니다. 선택 행 내보내기는 현재 rows에서 선택된 행을 원래 입력 순서로 저장하므로 검색 결과 밖의 선택도 포함합니다. 두 형식 모두 header와 exportAccessor 값을 저장하고, exportAccessor가 없으면 accessor 값을 저장합니다. cell의 JSX는 저장하지 않으며 exportable이 false인 열은 제외합니다.</dd></div>
        <div><dt>CSV와 Excel</dt><dd>CSV는 BOM을 포함한 텍스트이며 수식처럼 시작하는 문자열에 작은따옴표를 붙입니다. XLSX는 워크시트 한 개를 가진 실제 Excel 파일이며 number는 숫자 셀, string은 텍스트 셀, null·undefined는 빈 셀로 저장합니다. 수식처럼 시작하는 문자열도 텍스트로 보존하며 수식·차트·셀 JSX를 실행하거나 내보내지 않습니다. 기본 시트명은 데이터입니다.</dd></div>
        <div><dt>Excel 지원 범위</dt><dd>첫 행은 제목으로 강조하고 스크롤 중 고정합니다. 시트명은 1~31자이며 Excel에서 금지하는 문자를 포함할 수 없습니다. 헤더를 포함해 최대 1,048,576행·16,384열, 셀 텍스트는 32,767자까지 지원하며 초과하면 오류를 반환합니다. NaN·Infinity는 텍스트로 저장합니다.</dd></div>
        <div><dt>저장 위치 선택</dt><dd>showSaveFilePicker를 지원하면 파일명과 저장 위치를 선택하는 기본 저장 대화상자를 엽니다. 미지원 환경은 파일명 입력 prompt를 표시한 뒤 브라우저 다운로드 설정에 따라 저장합니다. 취소는 오류 없이 종료합니다. 저장 위치를 지정하는 prop은 없으며, 실패하면 그리드 툴바에 오류를 표시합니다.</dd></div>
      </dl>
      <div className="site-grid-reference-group"><h3>독립 CSV API</h3>
        <DetailTable title="데이터그리드 CSV 함수와 타입" rows={[
          ['DataGridCsvColumn<T>', 'header: string과 accessor: (row: T) => string | number | null | undefined로 구성합니다. 선택 속성으로 accessor와 같은 형식의 exportAccessor와 exportable?: boolean(기본 true)을 지원하며, DataGrid의 내보내기와 같은 규칙을 적용합니다. DataGridColumn<T>도 이 구조를 포함하므로 그대로 전달할 수 있습니다.'],
          ['DataGridCsvOptions<T>', 'rows: readonly T[]와 columns: readonly DataGridCsvColumn<T>[]입니다. 헬퍼는 받은 데이터 그대로 처리하므로 검색·정렬·선택 범위를 호출자가 준비합니다.'],
          ['createDataGridCsv<T>(options): string', '브라우저·서버에서 CSV 문자열을 반환합니다. UTF-8 BOM, CRLF 줄바꿈과 쉼표·따옴표·개행 이스케이프를 포함합니다. 수식처럼 시작하는 문자열에는 작은따옴표를 붙이며 실제 number 값은 그대로 유지합니다.'],
          ['DownloadDataGridCsvOptions<T>', 'DataGridCsvOptions<T>에 fileName?: string을 추가합니다. 기본 파일명은 data-grid.csv이며 사용할 수 없는 파일명 문자는 _로 바꾸고 .csv 확장자를 보완합니다.'],
          ['downloadDataGridCsv<T>(options): Promise<void>', '브라우저에서 저장 대화상자 또는 파일명 prompt와 다운로드를 실행합니다. 취소 시 resolve하고 실제 저장 오류는 reject합니다. 서버에서 호출하면 오류가 발생하므로 문자열 생성 API를 사용합니다. 저장 창을 열 수 있도록 버튼 클릭 같은 사용자 조작에서 호출하세요.'],
        ]} />
      </div>
      <CodeExample title="CSV 문자열 생성과 저장">{csvExample}</CodeExample>
      <div className="site-grid-reference-group"><h3>독립 Excel API</h3>
        <DetailTable title="데이터그리드 XLSX 함수와 타입" rows={[
          ['DataGridExportFormat', "'csv' | 'xlsx' 유니언 타입입니다. DataGrid의 exportFormats에서 제공할 버튼 형식을 지정합니다."],
          ['DataGridXlsxColumn<T>', 'DataGridCsvColumn<T>과 같은 속성을 사용합니다. DataGridColumn<T>도 그대로 전달할 수 있습니다.'],
          ['DataGridXlsxOptions<T>', 'rows: readonly T[], columns: readonly DataGridXlsxColumn<T>[], sheetName?: string입니다. sheetName 기본값은 데이터이며 호출자가 검색·정렬·선택 범위를 준비합니다.'],
          ['createDataGridXlsx<T>(options): Uint8Array', '브라우저·서버에서 실제 .xlsx 파일 바이트를 반환합니다. 한국어와 문자열을 텍스트 셀로 보존하고 number는 숫자 셀로 저장합니다. = 등으로 시작하는 문자열도 수식으로 실행하지 않습니다.'],
          ['DownloadDataGridXlsxOptions<T>', 'DataGridXlsxOptions<T>에 fileName?: string을 추가합니다. 기본 파일명은 data-grid.xlsx이며 사용할 수 없는 파일명 문자는 _로 바꾸고 .xlsx 확장자를 보완합니다.'],
          ['downloadDataGridXlsx<T>(options): Promise<void>', '브라우저에서 저장 대화상자 또는 파일명 prompt와 다운로드를 실행합니다. 취소 시 resolve하고 실제 저장 오류는 reject합니다. 서버에서는 createDataGridXlsx로 바이트를 생성하세요. 저장 창을 열 수 있도록 버튼 클릭 같은 사용자 조작에서 호출하세요.'],
        ]} />
      </div>
      <CodeExample title="Excel 파일 생성과 저장">{xlsxExample}</CodeExample>
    </Section>
  </>;
}
