import { Alert, AlertDescription, AlertTitle, Link } from "@idenflu/idf-ui-react";
import { ExpandableExample } from "../../../components/ExpandableExample";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference, KeyboardReference } from "./api-reference";
import { EquipmentSchedule } from "./baseline.example";
import { AuditSchedule } from "./calendar.example";
import { RenewalSchedule } from "./columns.example";
import { IncompleteSchedule } from "./dates.example";
import { DependencySchedule } from "./dependencies.example";
import { PipeSchedule } from "./editing.example";
import { EmptySchedule } from "./empty.example";
import { ExportSchedule } from "./export.example";
import { EventSchedule } from "./hierarchy.example";
import { PackagingSchedule } from "./issues.example";
import { StoreSchedule } from "./management.example";
import { TrainingSchedule } from "./name-width.example";
import { GanttChartPlaygroundDemos } from "./playground-demo";
import { ProjectSchedule } from "./project.example";
import { MonthlySchedule } from "./range.example";
import { MaintenanceSchedule } from "./selection.example";
import { WarehouseSchedule } from "./status.example";
import { OfficeMoveSchedule } from "./reorder.example";
import { InspectionSchedule } from "./virtual.example";

export function GanttChartPage() {
  return (
    <>
      <Alert severity="info">
        <AlertTitle>실험 단계의 간트 차트</AlertTitle>
        <AlertDescription>
          실험 단계에서는 속성 이름과 기본 스타일이 바뀔 수 있으니 업데이트할 때 변경 이력을 확인하세요.
        </AlertDescription>
      </Alert>
      <Section
        id="gantt-chart-project"
        title="프로젝트 일정"
        description="붉은 점선은 날짜가 충돌한다는 표시입니다. ‘재고 조회 화면 설계’ 막대를 1월 16일로 끌어 보세요."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="프로젝트 일정 코드" code={sources["gantt-chart/project"]}>
          <ProjectSchedule />
        </ExampleFrame>
        <ul>
          <li>막대의 진한 부분은 진행률이고, 화살표는 먼저 끝나야 하는 작업에서 다음 작업으로 이어집니다.</li>
          <li>‘입고·출고 업무 흐름 정리’는 1월 15일에 끝나지만 ‘재고 조회 화면 설계’는 1월 13일에 시작해 충돌로 표시됩니다. 1월 16일 이후로 옮기면 표시가 사라집니다.</li>
          <li>끌기 어려우면 연필 버튼이나 F2로 날짜를 입력합니다. 터치에서는 작업을 한 번 누른 뒤 막대를 끕니다. 자세한 조작은 <Link href="#/components/gantt-chart?section=gantt-chart-editing-title">일정과 진행률 수정</Link>에서 확인하세요.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-usage-guide"
        numbered={false}
        title="사용 기준"
        description="작업이 언제 겹치고 무엇이 먼저 끝나야 하는지 비교할 때 GanttChart를 사용합니다."
      >
        <ul>
          <li>이미 일어난 일을 순서대로 읽을 때는 <Link href="#/components/timeline">Timeline</Link>, 정해진 단계의 현재 위치를 보여 줄 때는 <Link href="#/components/stepper">Stepper</Link>를 사용합니다.</li>
          <li>기간을 비교할 필요 없이 정렬하고 필터링하거나 값을 고칠 때는 <Link href="#/components/data-grid">DataGrid</Link>를 사용합니다.</li>
          <li>하루 단위의 일정만 표시합니다. 시간 단위 일정은 <Link href="#/templates/calendar">일정 관리</Link>를 참고하세요.</li>
          <li>작업의 날짜를 바꿔도 후속 작업의 날짜는 따라 바뀌지 않습니다. 충돌을 표시할 뿐이므로 함께 옮겨야 하면 앱에서 계산해 새 tasks를 전달하세요.</li>
          <li>작업을 추가하고 삭제하는 버튼, 작업을 잇는 버튼과 내보내기 버튼은 각각 onTaskListChange, onDependenciesChange, exportable을 지정할 때만 나옵니다. 순서와 단계를 바꾸는 손잡이는 onTaskListChange와 reorderable을 함께 지정해야 나옵니다. 필요한 것만 켜세요.</li>
          <li>같은 작업을 간트 차트, 칸반 보드와 표로 전환하고 PNG, SVG, CSV로 저장하는 화면은 <Link href="#/patterns/project-planning">프로젝트 일정 관리</Link>를 참고하세요.</li>
        </ul>
      </Section>
      <GanttChartPlaygroundDemos />
      <Section
        id="gantt-chart-columns"
        numbered={false}
        title="작업 정보 열"
        description="작업 ID, 담당자, 시작일, 종료일, 기간, 진행률을 열로 나눠 비교합니다. 처음에는 작업 ID, 담당자, 종료일만 표시해 일정 막대를 넓게 보여 줍니다. ‘열 설정’에서 나머지 열을 켜고 작업 ID 형식을 고르고, 작업 ID를 눌러 복사해 보세요. 차트가 좁으면 작업 ID는 작업 이름 위에, 나머지는 아래에 표시하며, 넓은 화면에서는 열을 모두 켠 뒤 ‘넓게 보기’로 비교할 수 있습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="작업 정보 열 코드" code={sources["gantt-chart/columns"]}>
          <ExpandableExample label="도서관 홈페이지 개편 일정"><RenewalSchedule /></ExpandableExample>
        </ExampleFrame>
        <ul>
          <li>defaultColumns에 처음 표시할 열을 원하는 순서로 전달하면 사용자가 ‘열 설정’에서 나머지 열까지 켜고 끌 수 있습니다. 작업 이름은 항상 표시합니다. 열이 많으면 일정 막대가 좁아지므로 자주 비교하는 열만 처음에 표시하세요.</li>
          <li>작업 ID 열은 기본으로 표시하지 않습니다. 열 목록에 id를 넣으면 순서와 관계없이 작업 이름 앞에 고정합니다.</li>
          <li>작업 ID는 계층 번호(1, 1.1), 자동 순번(1, 2, 3)과 실제 ID(tasks의 id) 가운데 하나로 표시합니다. 번호는 전체 작업의 순서로 정하므로 상위 작업을 접거나 스크롤해도 바뀌지 않습니다. 작업을 추가하거나 삭제하거나 순서를 바꾸면 다시 매깁니다.</li>
          <li>taskIdMode를 생략하면 계층 번호로 시작하고 사용자가 ‘열 설정’에서 형식을 바꿀 수 있습니다. taskIdMode를 지정하면 그 형식으로 고정합니다. 어느 형식이든 작업의 실제 id는 바뀌지 않습니다.</li>
          <li>작업 ID를 누르거나 작업에서 Ctrl+C/⌘C를 누르면 화면에 표시된 값을 그대로 복사하고 결과를 알립니다. 브라우저가 클립보드 쓰기를 허용해야 합니다. 나중에도 같은 작업을 가리켜야 하면 바뀔 수 있는 번호 대신 실제 ID를 사용하세요.</li>
          <li>작업 ID 열을 켜면 작업 연결 툴팁과 ‘작업 연결’ 창에도 같은 번호를 표시합니다. 창에서 2.1처럼 번호를 입력해 선행 작업을 찾을 수 있습니다.</li>
          <li>선택한 열을 앱에서 저장하려면 columns와 onColumnsChange를 함께 사용합니다. columns만 전달하면 열을 고정하고 ‘열 설정’을 표시하지 않습니다.</li>
          <li>‘열 설정’은 도구 모음에 있으므로 showToolbar가 false이면 나오지 않습니다.</li>
          <li>기간은 시작일과 종료일을 모두 포함한 달력 일수이며 주말과 휴일도 셉니다. 시작일이나 종료일이 없으면 그 날짜와 기간을 대시(–)로 표시합니다. 마일스톤은 시작일과 종료일에 같은 날을, 기간에 대시를 표시합니다.</li>
          <li>진행률 아래의 선은 채운 길이로 진행률을 나타내고, 색은 일정 막대의 상태 색을 따릅니다. 진행률이 100%여도 완료로 바뀌지 않으므로 완료한 작업에는 status에 done을 지정하세요.</li>
          <li>작업 정보 열은 조회용입니다. 이 예제에서 시작일·종료일과 진행률은 막대를 끌거나 일정 편집 창에서 바꾸면 열에도 반영됩니다.</li>
          <li>담당자 열에는 assignee를 표시합니다. 담당자를 바꾸려면 onTaskListChange를 전달하고 ‘작업 관리’에서 ‘작업 수정’을 선택하세요.</li>
          <li>열을 모두 끄거나 차트가 좁으면 날짜와 진행률을 작업 이름 아래에 요약합니다. 작업 ID는 이름 위에 표시합니다. 좁아서 접힌 열은 차트가 넓어지면 다시 나타납니다.</li>
          <li>열 선택은 화면에만 적용하며 내보낸 파일의 내용은 바꾸지 않습니다.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-editing"
        title="일정과 진행률 수정"
        description="막대를 끌면 기간이 옮겨지고, 양 끝을 끌면 시작일과 종료일이, 막대 아래쪽의 둥근 손잡이를 끌면 진행률이 5% 단위로 바뀝니다. Escape를 누르면 취소합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="일정과 진행률 수정 코드" code={sources["gantt-chart/editing"]}>
          <PipeSchedule />
        </ExampleFrame>
        <ul>
          <li>날짜를 끄는 동안 시간 축에 바뀔 날짜를 안내선으로 표시하고, 툴팁에 변경 전후의 날짜와 차이를 보여 줍니다. 끌고 있지 않은 손잡이는 손을 뗄 때까지 숨깁니다.</li>
          <li>키보드로는 작업에서 F2를 누르고, 터치로는 연필 버튼을 눌러 날짜와 진행률을 입력합니다. 앱의 편집 화면을 열려면 onTaskEdit을 전달하세요.</li>
          <li>터치에서는 작업을 한 번 누른 뒤에 막대를 끌 수 있습니다. 누르지 않은 작업에서는 차트가 스크롤됩니다.</li>
          <li>readOnly인 작업과 하위 작업이 있는 작업은 바꿀 수 없습니다. 막대가 48px보다 짧으면 진행률 손잡이를 숨기므로 수정 창에서 입력합니다.</li>
          <li>수정 창에서 읽을 수 없는 날짜를 입력하면 나머지 값도 저장하지 않고 잘못된 날짜로 이동합니다. 창을 연 사이 tasks가 바뀌면 사용자가 고치지 않은 값은 새 값을 따릅니다.</li>
          <li>onTasksChange는 손을 뗄 때 한 번 호출합니다. 저장에 실패하면 이전 tasks를 다시 전달해 되돌리세요.</li>
          <li>서버에 저장한 뒤 tasks를 갱신해도 됩니다. 스크린 리더에는 먼저 변경을 요청했다고 알리고, tasks에 반영되면 바뀐 내용을 알립니다. 저장 실패는 차트가 알 수 없으므로 앱에서 안내하세요.</li>
          <li>권한이 없거나 마감한 일정에는 차트에 readOnly를 지정합니다. editable과 변경 콜백은 그대로 두어도 되며, 일정뿐 아니라 작업 관리, 순서와 연결도 함께 막습니다. 앱이 직접 만든 수정 화면은 앱에서 막으세요.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-management"
        title="작업 추가와 삭제"
        description="onTaskListChange를 전달하면 배율 옆에 ‘작업 추가’와 ‘작업 관리’가 나옵니다. 작업을 누른 뒤 ‘작업 관리’를 열어 하위 작업을 추가하거나 수정, 복제, 삭제해 보세요. 차트 아래에 마지막 변경이 표시됩니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="작업 추가와 삭제 코드" code={sources["gantt-chart/management"]}>
          <StoreSchedule />
        </ExampleFrame>
        <ul>
          <li>‘작업 관리’는 마지막으로 누르거나 키보드로 이동한 작업에 적용합니다. 이 작업의 왼쪽에 선을 표시하고, 메뉴의 맨 위에 이름을 표시합니다.</li>
          <li>삭제하면 확인을 거쳐 하위 작업을 모두 삭제하고, 다른 작업에 남은 선후 관계도 지웁니다. 상위 작업을 복제하면 하위 작업과 그 사이의 선후 관계까지 새 ID로 복제합니다.</li>
          <li>readOnly인 작업은 수정하거나 삭제하고 하위 작업을 추가할 수 없습니다. 이 작업의 선행 작업과 이 작업을 포함한 상위 작업도 삭제할 수 없으며, 메뉴에 이유를 표시합니다. 복제한 작업은 readOnly가 아닙니다.</li>
          <li>삭제를 확인하는 동안 작업이 읽기 전용이 되면 삭제하지 않고 이유를 표시합니다. 작업 내용이나 함께 지울 항목이 바뀌면 바뀐 내용을 보여 주고 한 번 더 확인합니다.</li>
          <li>onTaskListChange의 두 번째 인자로 무엇을 바꿨는지 받습니다. type으로 추가, 수정, 복제, 삭제와 순서 변경을 구분해 필요한 요청만 보내세요. 목록만 필요하면 첫 번째 인자만 받아도 됩니다.</li>
          <li>새 작업의 ID는 차트에서 만듭니다. 서버에서 ID를 정하면 저장한 뒤 그 ID를 넣은 tasks를 전달하고, parentId와 선후 관계의 ID도 함께 바꾸세요.</li>
          <li>작업 수정 창에서 날짜나 진행률을 바꾸면 validateTaskChange도 확인합니다. 작업을 추가하거나 삭제할 때의 업무 규칙은 onTaskListChange에서 확인하고, 허용하지 않으면 tasks를 그대로 두세요.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-reorder"
        numbered={false}
        title="작업 순서와 단계 변경"
        description="작업 이름 앞의 손잡이를 위아래로 끌면 순서가, 좌우로 끌면 단계가 바뀝니다. 끌기 어려우면 손잡이를 눌러 메뉴에서 옮깁니다. 직원 안내를 ‘이사’ 아래로 옮겨 계층 번호가 바뀌는지 확인하고 ‘이동 실행 취소’로 되돌려 보세요."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="작업 순서와 단계 변경 코드" code={sources["gantt-chart/reorder"]}>
          <OfficeMoveSchedule />
        </ExampleFrame>
        <ul>
          <li>reorderable과 onTaskListChange를 함께 지정해야 손잡이가 나옵니다. 일정과 진행률을 바꾸는 editable은 지정하지 않아도 됩니다.</li>
          <li>오른쪽으로 끌면 바로 위 작업의 하위 작업이 되고, 왼쪽으로 끌면 한 단계 위로 올라갑니다. 24px마다 한 단계씩 바뀌며, 오른쪽에서 왼쪽으로 쓰는 화면에서는 방향이 반대입니다. 끄는 동안 놓일 위치와 상위 작업, 새 계층 번호를 미리 보여 줍니다.</li>
          <li>손잡이를 누르면 ‘위로 이동’, ‘아래로 이동’, ‘들여쓰기’, ‘내어쓰기’와 ‘이동 실행 취소’ 메뉴가 열립니다. 위로 이동과 아래로 이동은 같은 상위 작업 안에서 순서를 바꿉니다.</li>
          <li>접힌 작업 아래로 들여쓰면 마지막 하위 작업으로 옮기고 그 작업을 펼칩니다.</li>
          <li>하위 작업이 있는 작업은 하위 작업까지 함께 옮깁니다. 작업의 id, 날짜, 선후 관계와 그 밖의 값은 그대로 두고 parentId와 목록 순서만 바꿉니다. 최상위로 옮긴 작업의 parentId는 null입니다.</li>
          <li>자신이나 자신의 하위 작업 아래로는 옮길 수 없습니다. ‘새 사무실 계약’처럼 readOnly인 작업에는 손잡이가 없지만, 상위 작업인 ‘이전 계획’을 옮기면 함께 이동합니다.</li>
          <li>readOnly인 상위 작업에 하위 작업을 넣거나 빼는 것은 막습니다. 그 안에서 수정 가능한 작업끼리 순서를 바꿀 수는 있습니다.</li>
          <li>선후 관계로 이어진 작업끼리 상위와 하위가 되거나 선후 관계가 순환하게 되는 이동은 막고 이유를 표시합니다. 장비 이전을 선행 작업인 짐 포장의 하위 작업으로 옮겨 보세요.</li>
          <li>키보드로는 작업에서 Tab을 눌러 손잡이로 이동합니다. Enter나 Space를 눌러 작업을 잡고, 방향키로 옮긴 뒤 다시 Enter나 Space를 눌러 놓습니다. Escape나 Tab을 누르면 취소합니다.</li>
          <li>‘이동 실행 취소’는 마지막 이동 한 번을 되돌리며 도구 모음에도 있습니다. 이동한 뒤에 바꾼 이름과 날짜는 유지합니다. 작업을 추가하거나 삭제하거나 순서나 상위 작업이 다시 바뀌면 되돌릴 수 없습니다.</li>
          <li>onTaskListChange는 작업을 놓을 때와 이동을 되돌릴 때 한 번씩 호출합니다. 저장에 실패하면 이전 tasks를 다시 전달하세요.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-dependencies"
        title="작업 연결"
        description="막대의 시작이나 끝에 있는 연결점을 끌어 다른 막대의 시작이나 끝에 놓으세요. 키보드와 터치에서는 ‘작업 연결’을 눌러 선행 작업과 연결 방식을 고르거나 지웁니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="작업 연결 코드" code={sources["gantt-chart/dependencies"]}>
          <DependencySchedule />
        </ExampleFrame>
        <p>선행 작업이 1월 11일에 시작해 1월 15일에 끝나면 연결 방식에 따라 다음 날짜부터 충돌로 표시하지 않습니다.</p>
        <ul>
          <li>종료 후 시작(FS): 1월 16일부터 시작할 수 있습니다. 종료일도 하루를 모두 쓰므로 다음 날부터입니다.</li>
          <li>시작 후 시작(SS): 1월 11일부터 시작할 수 있습니다.</li>
          <li>종료 후 종료(FF): 1월 15일부터 끝낼 수 있습니다.</li>
          <li>시작 후 종료(SF): 1월 10일부터 끝낼 수 있습니다. 앞 근무가 10일에 끝나고 다음 근무가 11일에 시작하는 교대처럼 두 날짜가 맞닿습니다.</li>
          <li>마일스톤은 하루를 쓰지 않습니다. FS에서 둘 중 하나라도 마일스톤이면 1월 15일부터 시작할 수 있고, SF에서 이 작업이 마일스톤이면 1월 11일부터 끝낼 수 있습니다.</li>
        </ul>
        <ul>
          <li>날짜는 자동으로 옮기지 않습니다. 기준보다 빠른 작업은 showIssues를 켜면 표시합니다.</li>
          <li>같은 작업, 이미 연결한 작업, 상위 작업과 하위 작업 사이, 순환하게 되는 연결은 막고 이유를 표시합니다. readOnly인 작업의 선행 작업은 바꿀 수 없습니다.</li>
          <li>onDependenciesChange의 두 번째 인자에는 추가, 수정하거나 삭제한 연결이 changes로 들어 있습니다. 창에서 여러 연결을 바꾸고 저장하면 한 번에 전달합니다.</li>
          <li>dependsOn은 모두 FS로 표시합니다. 연결을 바꾼 작업은 dependencies에 적고 dependsOn은 지우므로, 서버에 저장할 때 dependencies를 먼저 확인하세요.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-issues"
        title="날짜 충돌과 확인할 문제"
        description="표시 문구 승인은 시안 제작이 끝나기 전에 시작하고, 같은 담당자의 인쇄 발주와 겹칩니다. ‘확인할 작업’을 눌러 문제가 있는 작업으로 이동한 뒤 막대를 옮겨 보세요."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="날짜 충돌과 확인할 문제 코드" code={sources["gantt-chart/issues"]}>
          <PackagingSchedule />
        </ExampleFrame>
        <ul>
          <li>종료일까지 작업하는 것으로 계산합니다. 1월 15일에 끝나는 작업의 다음 작업은 1월 16일부터 시작할 수 있습니다. 마일스톤은 선행 작업이 끝나는 날과 같아도 됩니다.</li>
          <li>끝나지 않은 선행 작업은 다음 작업의 진행률이 0%보다 크거나, 완료 상태이거나, 시작일이 오늘까지 지났을 때만 표시합니다. 진행률과 상태가 모두 없는 작업은 끝났는지 알 수 없어 확인하지 않습니다.</li>
          <li>담당자의 기간은 assignee가 같고 근무일이 하루 이상 겹칠 때 표시합니다. 완료·보류 작업, 상위 작업과 마일스톤은 제외합니다.</li>
          <li>선후 관계가 순환하면 순환에 포함된 작업에 표시하고, 그 사이의 날짜 충돌은 확인하지 않습니다.</li>
          <li>담당자나 선후 관계가 다른 작업이 같은 기간에 진행되는 것은 문제로 표시하지 않습니다.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-hierarchy"
        title="상위 작업과 마일스톤"
        description="parentId로 묶은 작업을 접고 펼칩니다. 상위 작업의 기간과 진행률은 하위 작업에서 계산하고, 마일스톤은 다이아몬드로 표시합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="상위 작업과 마일스톤 코드" code={sources["gantt-chart/hierarchy"]}>
          <EventSchedule />
        </ExampleFrame>
        <ul>
          <li>상위 작업에 적은 날짜, 진행률과 마일스톤은 사용하지 않습니다. 진행률은 하위 작업의 일수에 비례해 합칩니다.</li>
          <li>접은 상위 작업에는 하위 작업의 화살표를 이어 그리고, showIssues를 켰으면 확인할 하위 작업의 수를 표시합니다.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-status"
        title="작업 상태와 좁은 행"
        description="정상, 지연, 완료, 보류를 문구로 표시하고 정상을 제외한 상태에는 아이콘을 붙입니다. ‘좁게’를 누르면 이름만 한 줄로 남기고 나머지는 막대에 마우스를 올리거나 키보드로 이동할 때 툴팁으로 보여 줍니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="작업 상태와 좁은 행 코드" code={sources["gantt-chart/status"]}>
          <WarehouseSchedule />
        </ExampleFrame>
      </Section>
      <Section
        id="gantt-chart-name-width"
        title="배율과 이름 칸 너비"
        description="일·주·월·분기 배율은 화면이 좁으면 가로로 스크롤하고, ‘전체’는 표시 기간 전체를 화면 너비에 맞춥니다. 이름 칸 옆의 손잡이를 끌거나 손잡이에서 방향키를 눌러 너비를 조절하세요."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="배율과 이름 칸 너비 코드" code={sources["gantt-chart/name-width"]}>
          <TrainingSchedule />
        </ExampleFrame>
      </Section>
      <Section
        id="gantt-chart-baseline"
        title="기준 일정과 핵심 경로"
        description="showBaseline을 켜면 막대 아래에 처음 계획한 기간을 회색 선으로 표시합니다. 핵심 경로는 하루만 늦어져도 전체 종료일이 늦어지는 작업이며 굵은 테두리와 화살표로 표시합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="기준 일정과 핵심 경로 코드" code={sources["gantt-chart/baseline"]}>
          <EquipmentSchedule />
        </ExampleFrame>
        <ul>
          <li>showBaseline의 기본값이 true에서 false로 바뀌었습니다. 기준 일정을 계속 표시하려면 기존 앱에도 showBaseline을 지정하세요. 작업의 baselineStart와 baselineEnd는 그대로 사용합니다.</li>
          <li>전달한 날짜를 가장 빠른 일정으로 보고 마지막 종료일까지 남는 영업일이 없는 작업을 찾습니다. 날짜를 앞당길 수 있는지는 계산하지 않습니다.</li>
          <li>시작일이나 종료일이 없는 작업, 날짜가 잘못된 작업과 선후 관계가 순환하는 작업은 계산에서 제외합니다. 제외한 작업은 findGanttChartCriticalPath의 skippedTaskIds로 확인하세요.</li>
          <li>서로 이어지지 않은 일정을 함께 전달하면 가장 늦게 끝나는 일정만 핵심 경로로 표시합니다.</li>
          <li>마일스톤은 그날 끝나는 선행 작업이 있으면 하루의 끝, 없으면 하루의 시작으로 계산합니다.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-calendar"
        title="휴일과 영업일"
        description="필요한 영업일을 바꾸면 주말과 휴일을 건너뛰어 종료일을 계산합니다. 휴일은 시간 축에 밑줄로, 영업일 수와 휴일 이름은 툴팁에 표시합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="휴일과 영업일 코드" code={sources["gantt-chart/calendar"]}>
          <AuditSchedule />
        </ExampleFrame>
        <ul>
          <li>휴일은 앱에서 전달합니다. 공휴일을 자동으로 불러오지 않습니다.</li>
          <li>막대를 끌 때는 비근무일에도 놓을 수 있습니다. 막아야 하면 validateTaskChange에서 확인하세요.</li>
          <li>토요일에 근무하면 workingDays에 [1, 2, 3, 4, 5, 6]을 전달합니다.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-selection"
        title="작업 선택"
        description="행을 누르거나 Enter, Space로 작업을 선택합니다. 선택한 작업에 이어진 화살표는 더 진하게 표시합니다. 다시 누르면 선택을 해제합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="작업 선택 코드" code={sources["gantt-chart/selection"]}>
          <MaintenanceSchedule />
        </ExampleFrame>
      </Section>
      <Section
        id="gantt-chart-range"
        title="표시 기간 지정"
        description="조회 월을 바꿔 보세요. 기간을 넘는 막대는 가장자리에서 테두리 없이 끊고, 기간 밖의 작업은 이전인지 이후인지 알려 줍니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="표시 기간 지정 코드" code={sources["gantt-chart/range"]}>
          <MonthlySchedule />
        </ExampleFrame>
        <ul>
          <li>이름 아래에는 잘린 막대와 관계없이 작업의 전체 기간과 진행률을 표시합니다.</li>
          <li>화살표는 선행 작업의 종료일과 다음 작업의 시작일이 모두 표시 기간 안에 있을 때 그립니다. 스크린 리더에는 항상 선행 작업의 이름을 알립니다.</li>
          <li>표시 기간은 최대 3년(1,096일)입니다. 더 길면 오늘을 포함하는 구간을 표시하고, 오늘이 기간 밖이거나 rangeStart를 지정했으면 첫날부터 표시합니다.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-dates"
        title="정하지 않은 날짜와 잘못된 날짜"
        description="한쪽 날짜만 있으면 아는 날을 점선 막대로 표시합니다. 날짜가 없거나 잘못된 작업은 막대 대신 이유를 표시하고 나머지 작업은 그대로 보여 줍니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="정하지 않은 날짜와 잘못된 날짜 코드" code={sources["gantt-chart/dates"]}>
          <IncompleteSchedule />
        </ExampleFrame>
        <ul>
          <li>날짜는 2027-07-19처럼 적습니다. 2027/07/19, 시각이 붙은 값과 2027-02-30처럼 없는 날짜는 잘못된 날짜로 표시합니다.</li>
          <li>잘못된 날짜는 표시 기간을 정할 때 제외하므로 다른 작업의 위치에 영향을 주지 않습니다.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-empty"
        title="작업이 없을 때"
        description="‘기본 일정 추가’를 누르면 안내가 차트로 바뀝니다. emptyMessage를 생략하면 기본 안내 문구를 표시합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="작업이 없을 때 코드" code={sources["gantt-chart/empty"]}>
          <EmptySchedule />
        </ExampleFrame>
      </Section>
      <Section
        id="gantt-chart-export"
        title="Excel, PDF, PNG로 내보내기"
        description="‘내보내기’를 눌러 파일 형식을 고르세요. 스크롤 밖에 있거나 가상 스크롤로 그리지 않은 작업도 파일에 넣습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="Excel, PDF, PNG로 내보내기 코드" code={sources["gantt-chart/export"]}>
          <ExportSchedule />
        </ExampleFrame>
        <ul>
          <li>Excel에는 접힌 하위 작업과 표시 기간 밖의 날짜까지 모두 넣습니다. PDF와 PNG에는 펼친 작업을 현재 배율과 표시 기간으로 그립니다. 기준 일정은 세 형식 모두 showBaseline을 켰을 때만 넣습니다.</li>
          <li>파일은 브라우저에서 만들며 서버로 보내지 않습니다. 내보내기 권한은 앱에서 확인하고, 권한이 없으면 exportable을 생략하세요.</li>
          <li>형식을 줄이려면 exportFormats에 xlsx, pdf, png 가운데 필요한 값만 전달합니다. 파일 이름은 exportFileName으로 정하고 확장자는 적지 않습니다.</li>
        </ul>
      </Section>
      <Section
        id="gantt-chart-virtual"
        title="많은 작업"
        description="작업 10,000건 가운데 보이는 행과 앞뒤 일부만 그립니다. 아래로 스크롤하거나 작업에서 End를 눌러 마지막 작업으로 이동해 보세요. 일정 수정과 작업 연결도 그대로 사용할 수 있습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="많은 작업 코드" code={sources["gantt-chart/virtual"]}>
          <InspectionSchedule />
        </ExampleFrame>
        <ul>
          <li>작업이 수백 건이 넘으면 virtualized를 사용합니다. 포커스가 있는 행은 화면 밖으로 스크롤해도 유지하고, 양 끝이 화면 밖인 화살표도 보이는 구간을 지나면 그립니다.</li>
          <li>그리지 않은 행은 브라우저의 페이지 찾기와 인쇄에 나오지 않습니다.</li>
        </ul>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}
