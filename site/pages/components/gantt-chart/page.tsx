import { Alert, AlertDescription, AlertTitle, CodeBlock, Link } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference, KeyboardReference } from "./api-reference";
import { IncompleteSchedule } from "./dates.example";
import { EmptySchedule } from "./empty.example";
import { ProjectSchedule } from "./project.example";
import { MonthlySchedule } from "./range.example";
import { MaintenanceSchedule } from "./selection.example";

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
        description="막대의 진한 부분은 진행률, 화살표는 먼저 끝나야 하는 작업에서 다음 작업으로 이어지는 순서입니다. 일·주 배율을 바꾸고 가로로 스크롤한 뒤 ‘오늘’을 눌러 보세요."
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
          <li>막대를 끌어 기간을 바꾸거나 선행 작업에 맞춰 날짜를 다시 계산하지 않습니다. 기간은 앱의 입력 화면에서 바꾸고 새 tasks를 전달하세요.</li>
          <li>모든 작업을 한 번에 그립니다. 수백 건이 넘으면 단계나 담당자로 나누어 전달하세요.</li>
        </ul>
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
      <APIReference />
      <KeyboardReference />
    </>
  );
}
