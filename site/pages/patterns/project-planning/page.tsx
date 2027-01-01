import { Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import { ExampleCode } from "../../../components/ExampleCode";
import { ExpandableExample } from "../../../components/ExpandableExample";
import { RecoveryTable } from "../../../components/RecoveryTable";
import { Section } from "../../../components/Section";
import completeExamples from "../../../dist/complete-examples.json";
import { documentHref } from "../../../document-routes";
import { ProjectPlanningDemo } from "./example";
import { PlanningExportExample } from "./export/example";

const rules = [
  ["간트 차트에서 막대를 옮김", "시작일과 종료일", "목록의 날짜, 보드 카드의 기간"],
  ["보드에서 다른 열로 옮김", "상태. 완료는 100%, 할 일은 0%로 진행률도 맞춤", "간트 차트의 진행률과 완료 표시, 목록의 상태"],
  ["보드의 열 안에서 순서를 바꿈", "카드 순서", "없음. 간트 차트와 목록은 등록 순서를 유지"],
  ["진행률을 100%로 바꿈", "진행률과 상태", "보드의 완료 열로 이동"],
  ["완료한 작업의 상태를 다시 바꿈", "상태와 진행률. 진행 중이나 검토 중이면 90%", "보드의 열, 간트 차트의 진행률"],
];
const outputs = [
  ["PNG", "현재 보기의 그림. 두 배 해상도로 만들고 한 변 8,192px, 전체 약 1,678만 픽셀을 넘지 않음", "원래 크기보다 줄여야 하면 만들지 않고 이유를 안내합니다."],
  ["SVG", "현재 보기의 그림. 외부 글꼴, 스타일, 스크립트와 링크가 없음", "글꼴 파일은 넣지 않습니다. Pretendard가 없는 기기에서는 다른 글꼴을 같은 폭에 맞춰 표시합니다."],
  ["CSV", "간트 차트와 보드는 11개 항목, 목록은 표시 중인 열과 정렬 순서", "엑셀에서 수식으로 실행될 수 있는 글자 앞에는 작은따옴표를 붙입니다."],
  ["인쇄", "A4 가로 크기에 맞춰 나눈 그림", "간트 차트는 배율과 관계없이 전체 기간을 종이 너비에 맞춥니다. 브라우저의 페이지 인쇄가 아니라 이 메뉴를 사용해야 합니다."],
];
const storage = [
  ["작업과 변경 이력", "project-planning:data:v1", "서버의 업무 데이터 역할입니다. 두 탭이 함께 읽고, 보기 초기화로 바뀌지 않습니다."],
  ["보기, 배율, 이름 칸과 열 너비, 접은 보드 열, 숨긴 목록 열, 정렬, 조건", "project-planning:view:v1:<사용자 ID>", "사용자마다 따로 저장합니다. 잘못된 항목만 기본값으로 바꾸고 나머지는 유지합니다."],
  ["선택한 작업, 저장하지 않은 입력", "화면 상태", "보기를 바꿔도 선택을 유지합니다. 새로 고치면 사라지므로 상세에 입력이 있으면 이동하기 전에 확인합니다."],
];

function RuleTable({ label, head, rows }: { label: string; head: string[]; rows: string[][] }) {
  return (
    <TableContainer label={label}><Table size="sm">
      <TableHeader><TableRow>{head.map((name) => <TableHeaderCell key={name} scope="col">{name}</TableHeaderCell>)}</TableRow></TableHeader>
      <TableBody>{rows.map(([name, ...cells]) => (
        <TableRow key={name}><TableHeaderCell scope="row">{name}</TableHeaderCell>{cells.map((cell) => <TableCell key={cell}>{cell}</TableCell>)}</TableRow>
      ))}</TableBody>
    </Table></TableContainer>
  );
}

export function ProjectPlanningPage() {
  return <>
    <Section
      id="project-planning-example"
      numbered={false}
      title="한 일정을 세 보기로 관리"
      description="간트 차트에서 막대를 옮기고 보드로 바꾸면 같은 작업의 새 기간이 보입니다. 보드에서 상태를 옮기거나 목록과 상세에서 값을 고쳐도 다른 보기에 바로 반영합니다."
    >
      <ExpandableExample label="프로젝트 일정 관리"><ProjectPlanningDemo /></ExpandableExample>
      <p className="site-caption">작업은 이 브라우저에 저장되며 ‘예제 상황 바꾸기’에서 처음으로 되돌릴 수 있습니다. 같은 화면에서 저장 실패, 다른 편집자의 저장과 권한 차이도 확인합니다.</p>
    </Section>
    <Section
      id="project-planning-usage"
      numbered={false}
      title="사용 기준"
      description="같은 작업을 일정, 진행 상태, 여러 값의 비교처럼 서로 다른 질문으로 봐야 할 때 사용합니다."
    >
      <ul>
        <li>언제 끝나는지와 선후 관계는 간트 차트, 어디에 쌓였는지는 보드, 여러 값을 정렬하거나 한 칸씩 빠르게 고칠 때는 목록을 사용합니다. 함께 맞춰야 하는 시작일과 종료일은 상세와 간트 차트에서 바꿉니다. 한 가지 질문만 있다면 <a href={documentHref("components/gantt-chart")}>GanttChart</a>, <a href={documentHref("components/kanban-board")}>KanbanBoard</a>, <a href={documentHref("components/data-grid")}>DataGrid</a> 중 하나만 둡니다.</li>
        <li>업무가 일정 관리 하나라면 <a href={documentHref("templates/projects")}>프로젝트 관리</a> 템플릿을 프로젝트째 내려받아 시작합니다. 이미 있는 앱의 한 화면으로 넣거나 저장 위치, 충돌과 변경 이력의 규칙을 살펴볼 때는 이 문서를 봅니다. 두 곳은 같은 화면 소스를 사용합니다.</li>
        <li>작업은 한 배열에만 두고 보기마다 필요한 모양으로 바꿔 전달합니다. 보기에 사본을 두면 편집한 뒤 값이 달라집니다.</li>
        <li>컴포넌트가 돌려준 전체 목록을 그대로 저장하지 않습니다. 바뀐 작업의 ID와 항목만 보내야 그사이 다른 편집자가 바꾼 작업이 되돌아가지 않습니다.</li>
        <li>선택한 작업, 조건과 배율은 보기를 바꿔도 유지합니다. 선택한 작업이 조건에 맞지 않으면 그 사실을 알립니다.</li>
        <li>예제에서 관리자는 모든 항목을, 담당자는 자기 작업의 상태, 진행률과 메모를 바꿉니다. 화면에서 막더라도 서버에서 다시 확인합니다.</li>
        <li>선행 작업이 끝나지 않으면 완료로 바꿀 수 없습니다. 선행 작업이 끝나기 전에 시작하면 간트 차트에 표시만 하고 다른 작업의 날짜를 자동으로 옮기지 않습니다.</li>
      </ul>
      <h3>편집이 반영되는 범위</h3>
      <RuleTable label="편집이 반영되는 범위" head={["편집", "저장하는 값", "다른 보기의 변화"]} rows={rules} />
      <h3>관련 문서</h3>
      <ul>
        <li><a href={documentHref("patterns/project-workflow")}>조회부터 저장까지</a> · 서버에서 한 페이지씩 조회하는 목록과 상세가 중심일 때 봅니다. 주소로 조건을 공유하는 방법도 있습니다.</li>
        <li><a href={documentHref("templates/calendar")}>일정 관리</a> · 기간보다 날짜와 시간의 겹침을 봐야 할 때 봅니다.</li>
      </ul>
    </Section>
    <Section
      id="project-planning-export"
      numbered={false}
      title="내보내기와 인쇄"
      description="화면을 캡처하지 않고 같은 데이터로 출력용 그림을 새로 그립니다. 스크롤해 가려진 부분도 모두 들어가고 다크 테마에서도 흰 배경으로 만듭니다."
    >
      <ExampleCode id="project-planning-export-code" title="간트 차트와 보드 내보내기 전체 코드" code={completeExamples["patterns/project-planning/export"]}>
        <PlanningExportExample />
      </ExampleCode>
      <ul>
        <li>조건에 맞는 작업만 내보냅니다. 간트 차트는 현재 배율로, 보드는 접은 열까지 그립니다.</li>
        <li>간트 차트는 ganttPages에 tasks를, 보드는 boardPages에 columns와 cards를 전달합니다. 이미지에는 React 요소를 넣을 수 없으므로 renderCard의 내용은 describe에서 글로 적습니다.</li>
        <li>그림에는 막대, 마일스톤, 진행률, 상태, 선후 관계와 오늘을 넣습니다. 상위 작업의 기간은 계산하지 않으므로 날짜를 함께 전달합니다. 기준 일정, 핵심 경로, 확인할 문제와 가로 묶음은 그리지 않습니다.</li>
        <li>앱 안의 브라우저처럼 다운로드나 인쇄를 막는 환경에서는 파일이 저장되지 않을 수 있습니다. 웹 페이지는 저장 완료를 알 수 없어 ‘다운로드를 요청했다’고 안내합니다.</li>
      </ul>
      <RuleTable label="형식별 내용과 한계" head={["형식", "내용", "한계"]} rows={outputs} />
    </Section>
    <Section
      id="project-planning-storage"
      numbered={false}
      title="보기 설정 저장과 초기화"
      description="보는 방법과 업무 데이터를 다른 곳에 저장합니다. 보기를 초기화해도 작업은 바뀌지 않습니다."
    >
      <RuleTable label="상태별 저장 위치" head={["상태", "저장 위치", "이유"]} rows={storage} />
      <p>조건의 검색어도 이 브라우저에 남습니다. 공용 기기에서 쓰거나 검색어에 개인정보가 들어가는 업무라면 parseViewSettings에서 검색어를 제외하세요.</p>
    </Section>
    <Section
      id="project-planning-conflict"
      numbered={false}
      title="동시 편집과 변경 이력"
      description="두 탭에서 같은 작업을 고쳐 보세요. 나중에 저장한 쪽은 덮어쓰지 않고 두 값을 비교합니다."
    >
      <ul>
        <li>저장할 때 최신 버전이 아니라 편집을 시작한 버전을 보냅니다. 상세를 열거나 목록의 칸을 고치는 동안 다른 편집자가 저장해도 충돌을 찾습니다. 막대를 끄는 동안 그 작업의 일정이 바뀌면 끌기를 취소하고, 담당자처럼 다른 항목만 바뀌면 옮긴 일정만 더합니다.</li>
        <li>한쪽만 바꾼 항목은 그 값을 쓰고, 두 사람이 다르게 바꾼 항목만 고릅니다. 함께 맞아야 하는 상태와 진행률, 시작일과 종료일은 한 항목으로 묶습니다.</li>
        <li>비교를 미루면 상세와 목록의 입력은 제자리에 남고, 간트 차트와 보드의 변경은 화면 위에 보관합니다.</li>
        <li>변경 이력에는 바꾼 사람, 바꾼 곳과 바뀌기 전의 값을 남깁니다. 복구할 항목을 고를 수 있으며 복구도 새 변경으로 저장합니다. 최근 100건까지 보관합니다.</li>
        <li>권한이 바뀌었거나 업무 규칙에 맞지 않으면 복구도 거절합니다. 작업 삭제와 삭제한 작업의 복구는 이 예제에 없습니다.</li>
      </ul>
      <h3>오류와 복구</h3>
      <RecoveryTable label="프로젝트 일정 관리의 오류와 복구" rows={[
        ["간트 차트나 보드의 저장 실패", "그 작업만 이전 값으로 돌아가고 바꾸려던 내용은 보관합니다.", "‘다시 시도’를 누르거나 변경을 버립니다."],
        ["상세나 목록의 저장 실패", "입력한 값이 그대로 있습니다.", "같은 자리에서 다시 저장합니다."],
        ["다른 편집자가 먼저 저장", "편집 시작 값, 내 변경과 최신 값을 비교합니다.", "저장할 값을 고르거나 ‘나중에 결정’을 누릅니다."],
        ["실수로 옮기거나 바꿈", "저장한 내용과 ‘실행 취소’를 함께 보여 줍니다.", "‘실행 취소’를 누르거나 나중에 변경 이력에서 복구합니다."],
        ["조회 실패", "작업 영역에 실패를 알립니다.", "‘다시 조회’를 누릅니다."],
        ["등록된 작업이 없음과 조건에 맞는 작업이 없음", "두 상태를 다른 문구로 구분합니다.", "작업을 추가하거나 조건을 초기화합니다."],
        ["저장된 보기 설정이 손상되거나 저장이 막힘", "기본 보기로 열거나 이 화면에서만 설정을 유지합니다.", "작업은 그대로 사용할 수 있습니다."],
        ["저장된 작업 데이터가 손상됨", "읽을 수 있는 작업만 보여 주고 원래 데이터는 그대로 둡니다.", "읽은 작업으로 계속할지 처음 데이터로 초기화할지 고릅니다."],
      ]} />
    </Section>
    <Section
      id="project-planning-copy"
      numbered={false}
      title="앱에 옮기기"
      description="문서 끝의 전체 코드 한 파일로 실행할 수 있습니다. 사이트 전용 파일과 CSS는 필요하지 않습니다."
    >
      <ol>
        <li>전체 코드를 src/ProjectPlanning.tsx에 저장하고 <code>{"<ProjectPlanningDemo />"}</code>를 표시합니다. 모의 데이터로 바로 동작합니다.</li>
        <li>createPlanServer 대신 PlanApi의 load, save, create, history와 subscribe를 실제 API로 구현합니다. 버전 비교와 저장은 서버에서 한 번의 갱신으로 처리하고, 충돌은 오류 대신 <code>{'{ type: "conflict", latest }'}</code>로 반환합니다. 버전 비교, 권한 확인과 이력 기록 순서는 createPlanOffice를 참고합니다. subscribe와 repair는 필요할 때만 구현합니다. repair는 저장된 데이터의 손상을 다루는 예제용이므로 load에서 damaged를 반환하지 않으면 쓰이지 않습니다.</li>
        <li>api, 로그인한 사용자와 보기 설정의 저장 위치를 <code>{"<ProjectPlanning key={user.id} api={api} user={user} storage={browserStorage} />"}</code>로 전달합니다. api와 storage는 렌더링할 때마다 새로 만들지 않습니다. 여러 기기에서 같은 보기를 쓰려면 storage를 서버로 연결합니다.</li>
        <li>PlanTask의 항목을 바꾸면 planItems도 함께 바꿉니다. 충돌 비교, 변경 이력과 복구가 이 목록을 사용합니다.</li>
        <li>예제 날짜에 맞춘 planToday는 지우고 실제 오늘을 사용합니다.</li>
      </ol>
    </Section>
    <Section id="project-planning-testing" numbered={false} title="테스트 절차" description="위 예제를 새 탭에서 열고 순서대로 확인합니다. 앱에 옮긴 뒤에도 같은 순서로 검사합니다.">
      <ol>
        <li>간트 차트에서 ‘주문 API 변경’의 기간을 바꾸고 보드와 목록을 차례로 엽니다. 세 보기의 기간이 같아야 합니다.</li>
        <li>보드에서 ‘알림 문구 정리’를 완료로 옮깁니다. 목록의 진행률이 100%가 되고 ‘실행 취소’로 40%가 돌아와야 합니다.</li>
        <li>‘통합 테스트’를 완료로 옮겨 봅니다. 끝나지 않은 선행 작업의 이름을 알리고 옮기지 않아야 합니다.</li>
        <li>담당자 조건을 고르고 보드에서 카드 순서를 바꾼 뒤 조건을 지웁니다. 가려졌던 카드의 순서가 그대로여야 합니다.</li>
        <li>‘다음 응답’을 저장 실패로 바꾸고 막대를 옮깁니다. 이전 기간으로 돌아온 뒤 ‘다시 시도’로 저장되어야 합니다.</li>
        <li>같은 주소를 두 탭으로 열고 같은 작업의 상세에서 상태를 다르게 저장합니다. 나중 탭에서 비교 창이 열리고 입력이 남아 있어야 합니다.</li>
        <li>변경 이력에서 일부 항목만 복구합니다. 고르지 않은 항목은 바뀌지 않아야 합니다.</li>
        <li>PNG, SVG와 CSV를 받아 화면의 작업과 비교하고 인쇄 미리보기를 확인합니다.</li>
        <li>배율, 이름 칸 너비와 조건을 바꾸고 보드의 열을 하나 접은 뒤 새로 고칩니다. 같은 보기로 열리고 ‘보기 초기화’ 뒤에도 작업은 그대로여야 합니다.</li>
        <li>너비를 320px로 줄이고 키보드로 작업을 옮기고 상세를 저장합니다. 닫은 뒤 포커스가 이어져야 합니다.</li>
      </ol>
    </Section>
  </>;
}
