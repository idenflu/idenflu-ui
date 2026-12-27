import { Alert, AlertDescription, AlertTitle, CodeBlock, Link } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference, KeyboardReference } from "./api-reference";
import { EquipmentSchedule } from "./baseline.example";
import { AuditSchedule } from "./calendar.example";
import { IncompleteSchedule } from "./dates.example";
import { PipeSchedule } from "./editing.example";
import { EmptySchedule } from "./empty.example";
import { EventSchedule } from "./hierarchy.example";
import { PackagingSchedule } from "./issues.example";
import { TrainingSchedule } from "./name-width.example";
import { GanttChartPlaygroundDemos } from "./playground-demo";
import { ProjectSchedule } from "./project.example";
import { MonthlySchedule } from "./range.example";
import { MaintenanceSchedule } from "./selection.example";
import { WarehouseSchedule } from "./status.example";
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
        description="막대의 진한 부분은 진행률, 화살표는 먼저 끝나야 하는 작업에서 다음 작업으로 이어지는 순서입니다. 업무 흐름 정리는 1월 15일에 끝나지만 화면 설계는 1월 13일에 시작해 붉은 점선으로 표시됩니다. 화면 설계 막대를 1월 16일 이후로 끌어 충돌을 없애 보세요."
      >
        <ProjectSchedule />
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="프로젝트 일정 코드" code={sources["gantt-chart/project"]} />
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
          <li>하루 단위의 일정만 표시합니다. 시간 단위 일정은 <Link href="#/patterns/calendar">일정 관리</Link>를 참고하세요.</li>
          <li>작업의 날짜를 바꿔도 후속 작업의 날짜는 따라 바뀌지 않습니다. 충돌을 표시할 뿐이므로 함께 옮겨야 하면 앱에서 계산해 새 tasks를 전달하세요.</li>
          <li>같은 작업을 간트 차트, 칸반 보드와 표로 전환하고 PNG, SVG, CSV로 저장하는 화면은 <Link href="#/patterns/project-planning">프로젝트 일정 관리</Link>를 참고하세요.</li>
        </ul>
      </Section>
      <GanttChartPlaygroundDemos />
      <Section
        id="gantt-chart-editing"
        title="일정과 진행률 수정"
        description="막대를 끌면 기간이 옮겨지고, 양 끝을 끌면 시작일과 종료일이, 막대 아래쪽의 둥근 손잡이를 끌면 진행률이 5% 단위로 바뀝니다. 끄는 동안 바뀔 날짜를 미리 보여 주고 Escape를 누르면 취소합니다."
      >
        <PipeSchedule />
        <ul>
          <li>키보드로는 작업에서 F2를 누르고, 터치로는 연필 버튼을 눌러 날짜와 진행률을 입력합니다. 앱의 편집 화면을 열려면 onTaskEdit을 전달하세요.</li>
          <li>터치에서는 작업을 한 번 누른 뒤에 막대를 끌 수 있습니다. 누르지 않은 작업에서는 차트가 스크롤됩니다.</li>
          <li>readOnly인 작업과 하위 작업이 있는 작업은 바꿀 수 없습니다. 막대가 48px보다 짧으면 진행률 손잡이를 숨기므로 수정 창에서 입력합니다.</li>
          <li>onTasksChange는 손을 뗄 때 한 번 호출합니다. 저장에 실패하면 이전 tasks를 다시 전달해 되돌리세요.</li>
        </ul>
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="일정과 진행률 수정 코드" code={sources["gantt-chart/editing"]} />
      </Section>
      <Section
        id="gantt-chart-issues"
        title="날짜 충돌과 확인할 문제"
        description="표시 문구 승인은 시안 제작이 끝나기 전에 시작하고, 같은 담당자의 인쇄 발주와 겹칩니다. ‘확인할 작업’을 눌러 문제가 있는 작업으로 이동한 뒤 막대를 옮겨 보세요."
      >
        <PackagingSchedule />
        <ul>
          <li>종료일까지 작업하는 것으로 계산합니다. 1월 15일에 끝나는 작업의 다음 작업은 1월 16일부터 시작할 수 있습니다. 마일스톤은 선행 작업이 끝나는 날과 같아도 됩니다.</li>
          <li>끝나지 않은 선행 작업은 다음 작업의 진행률이 0%보다 크거나, 완료 상태이거나, 시작일이 오늘까지 지났을 때만 표시합니다. 진행률과 상태가 모두 없는 작업은 끝났는지 알 수 없어 확인하지 않습니다.</li>
          <li>담당자의 기간은 assignee가 같고 근무일이 하루 이상 겹칠 때 표시합니다. 완료·보류 작업, 상위 작업과 마일스톤은 제외합니다.</li>
          <li>선후 관계가 순환하면 순환에 포함된 작업에 표시하고, 그 사이의 날짜 충돌은 확인하지 않습니다.</li>
          <li>담당자나 선후 관계가 다른 작업이 같은 기간에 진행되는 것은 문제로 표시하지 않습니다.</li>
        </ul>
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="날짜 충돌과 확인할 문제 코드" code={sources["gantt-chart/issues"]} />
      </Section>
      <Section
        id="gantt-chart-hierarchy"
        title="상위 작업과 마일스톤"
        description="parentId로 묶은 작업을 접고 펼칩니다. 상위 작업의 기간과 진행률은 하위 작업에서 계산하고, 마일스톤은 다이아몬드로 표시합니다."
      >
        <EventSchedule />
        <ul>
          <li>상위 작업에 적은 날짜, 진행률과 마일스톤은 사용하지 않습니다. 진행률은 하위 작업의 일수에 비례해 합칩니다.</li>
          <li>접은 상위 작업에는 하위 작업의 화살표를 이어 그리고, showIssues를 켰으면 확인할 하위 작업의 수를 표시합니다.</li>
        </ul>
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="상위 작업과 마일스톤 코드" code={sources["gantt-chart/hierarchy"]} />
      </Section>
      <Section
        id="gantt-chart-status"
        title="작업 상태와 좁은 행"
        description="정상, 지연, 완료, 보류를 문구로 표시하고 정상을 제외한 상태에는 아이콘을 붙입니다. ‘좁게’를 누르면 이름만 한 줄로 남기고 나머지는 막대에 마우스를 올리거나 키보드로 이동할 때 툴팁으로 보여 줍니다."
      >
        <WarehouseSchedule />
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="작업 상태와 좁은 행 코드" code={sources["gantt-chart/status"]} />
      </Section>
      <Section
        id="gantt-chart-name-width"
        title="배율과 이름 칸 너비"
        description="일·주·월·분기 배율은 화면이 좁으면 가로로 스크롤하고, ‘전체’는 표시 기간 전체를 화면 너비에 맞춥니다. 이름 칸 옆의 손잡이를 끌거나 손잡이에서 방향키를 눌러 너비를 조절하세요."
      >
        <TrainingSchedule />
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="배율과 이름 칸 너비 코드" code={sources["gantt-chart/name-width"]} />
      </Section>
      <Section
        id="gantt-chart-baseline"
        title="기준 일정과 핵심 경로"
        description="막대 아래의 회색 선은 처음 계획한 기간입니다. 핵심 경로는 하루만 늦어져도 전체 종료일이 늦어지는 작업이며 굵은 테두리와 화살표로 표시합니다."
      >
        <EquipmentSchedule />
        <ul>
          <li>전달한 날짜를 가장 빠른 일정으로 보고 마지막 종료일까지 남는 영업일이 없는 작업을 찾습니다. 날짜를 앞당길 수 있는지는 계산하지 않습니다.</li>
          <li>시작일이나 종료일이 없는 작업, 날짜가 잘못된 작업과 선후 관계가 순환하는 작업은 계산에서 제외합니다. 제외한 작업은 findGanttChartCriticalPath의 skippedTaskIds로 확인하세요.</li>
          <li>서로 이어지지 않은 일정을 함께 전달하면 가장 늦게 끝나는 일정만 핵심 경로로 표시합니다.</li>
          <li>마일스톤은 그날 끝나는 선행 작업이 있으면 하루의 끝, 없으면 하루의 시작으로 계산합니다.</li>
        </ul>
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="기준 일정과 핵심 경로 코드" code={sources["gantt-chart/baseline"]} />
      </Section>
      <Section
        id="gantt-chart-calendar"
        title="휴일과 영업일"
        description="필요한 영업일을 바꾸면 주말과 휴일을 건너뛰어 종료일을 계산합니다. 휴일은 시간 축에 밑줄로, 영업일 수와 휴일 이름은 툴팁에 표시합니다."
      >
        <AuditSchedule />
        <ul>
          <li>휴일은 앱에서 전달합니다. 공휴일을 자동으로 불러오지 않습니다.</li>
          <li>막대를 끌 때는 비근무일에도 놓을 수 있습니다. 막아야 하면 validateTaskChange에서 확인하세요.</li>
          <li>토요일에 근무하면 workingDays에 [1, 2, 3, 4, 5, 6]을 전달합니다.</li>
        </ul>
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="휴일과 영업일 코드" code={sources["gantt-chart/calendar"]} />
      </Section>
      <Section
        id="gantt-chart-selection"
        title="작업 선택"
        description="행을 누르거나 Enter, Space로 작업을 선택합니다. 선택한 작업에 이어진 화살표는 더 진하게 표시합니다. 다시 누르면 선택을 해제합니다."
      >
        <MaintenanceSchedule />
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="작업 선택 코드" code={sources["gantt-chart/selection"]} />
      </Section>
      <Section
        id="gantt-chart-range"
        title="표시 기간 지정"
        description="조회 월을 바꿔 보세요. 기간을 넘는 막대는 가장자리에서 테두리 없이 끊고, 기간 밖의 작업은 이전인지 이후인지 알려 줍니다."
      >
        <MonthlySchedule />
        <ul>
          <li>이름 아래에는 잘린 막대와 관계없이 작업의 전체 기간과 진행률을 표시합니다.</li>
          <li>화살표는 선행 작업의 종료일과 다음 작업의 시작일이 모두 표시 기간 안에 있을 때 그립니다. 스크린 리더에는 항상 선행 작업의 이름을 알립니다.</li>
          <li>표시 기간은 최대 3년(1,096일)입니다. 더 길면 오늘을 포함하는 구간을 표시하고, 오늘이 기간 밖이거나 rangeStart를 지정했으면 첫날부터 표시합니다.</li>
        </ul>
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="표시 기간 지정 코드" code={sources["gantt-chart/range"]} />
      </Section>
      <Section
        id="gantt-chart-dates"
        title="정하지 않은 날짜와 잘못된 날짜"
        description="한쪽 날짜만 있으면 아는 날을 점선 막대로 표시합니다. 날짜가 없거나 잘못된 작업은 막대 대신 이유를 표시하고 나머지 작업은 그대로 보여 줍니다."
      >
        <IncompleteSchedule />
        <ul>
          <li>날짜는 2027-07-19처럼 적습니다. 2027/07/19, 시각이 붙은 값과 2027-02-30처럼 없는 날짜는 잘못된 날짜로 표시합니다.</li>
          <li>잘못된 날짜는 표시 기간을 정할 때 제외하므로 다른 작업의 위치에 영향을 주지 않습니다.</li>
        </ul>
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="정하지 않은 날짜와 잘못된 날짜 코드" code={sources["gantt-chart/dates"]} />
      </Section>
      <Section
        id="gantt-chart-empty"
        title="작업이 없을 때"
        description="‘기본 일정 추가’를 누르면 안내가 차트로 바뀝니다. emptyMessage를 생략하면 기본 안내 문구를 표시합니다."
      >
        <EmptySchedule />
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="작업이 없을 때 코드" code={sources["gantt-chart/empty"]} />
      </Section>
      <Section
        id="gantt-chart-virtual"
        title="많은 작업"
        description="작업 1,000건 가운데 보이는 행과 앞뒤 일부만 그립니다. 아래로 스크롤하거나 작업에서 End를 눌러 마지막 작업으로 이동해 보세요."
      >
        <InspectionSchedule />
        <ul>
          <li>작업이 수백 건이 넘으면 virtualized를 사용합니다. 포커스가 있는 행은 화면 밖으로 스크롤해도 유지하고, 양 끝이 화면 밖인 화살표도 보이는 구간을 지나면 그립니다.</li>
          <li>그리지 않은 행은 브라우저의 페이지 찾기와 인쇄에 나오지 않습니다.</li>
        </ul>
        <CodeBlock language="tsx" copy maxHeight={320} aria-label="많은 작업 코드" code={sources["gantt-chart/virtual"]} />
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}
