import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function APIReference() {
  return (
    <Section
      id="gantt-chart-api"
      numbered={false}
      title="GanttChart API"
      description="작업마다 한 행을 만들고 시간 축에 막대를 놓습니다. 날짜는 시간대가 없는 하루 단위로 계산합니다."
    >
      <ReferenceTable
        label="GanttChart 속성"
        contracts="GanttChart"
        rows={[
          ["label", "필수", "차트의 접근 가능한 이름입니다."],
          ["tasks", "필수", "표시할 순서대로 정렬한 작업입니다. GanttChart는 순서를 바꾸지 않습니다."],
          ["scale", "undefined", "앱에서 관리하는 시간 축의 배율입니다. onScaleChange와 함께 사용합니다."],
          ["defaultScale", "'day'", "scale을 생략했을 때 처음 적용할 배율입니다."],
          ["onScaleChange", "undefined", "사용자가 배율을 바꾸면 새 배율을 전달합니다."],
          ["showToolbar", "true", "배율 전환과 오늘 버튼을 차트 위에 표시합니다. 오늘 버튼은 오늘이 표시 기간 안에 있을 때만 나옵니다."],
          ["rangeStart", "가장 이른 작업이 있는 주의 월요일", "표시할 기간의 첫날입니다. YYYY-MM-DD 형식이 아니면 기본값을 사용합니다."],
          ["rangeEnd", "가장 늦은 작업이 있는 주의 일요일", "표시할 기간의 마지막 날입니다. rangeStart보다 빠르면 두 값을 모두 무시합니다. 생략했을 때 기간이 짧으면 일 배율은 2주, 주 배율은 8주까지 늘려 표시합니다."],
          ["today", "브라우저의 오늘 날짜", "오늘로 표시할 날짜입니다. 서버의 업무일을 기준으로 할 때 지정합니다. null이면 표시선과 버튼을 숨깁니다. 기본값은 화면을 열 때 한 번 읽습니다."],
          ["selectionMode", "'none'", "single이면 행을 누르거나 Enter, Space로 작업 하나를 선택합니다. 다시 누르면 해제합니다."],
          ["selectedTaskId", "undefined", "앱에서 관리하는 선택한 작업의 ID입니다. null이면 선택하지 않은 상태입니다."],
          ["defaultSelectedTaskId", "null", "selectedTaskId를 생략했을 때 처음 선택할 작업의 ID입니다."],
          ["onSelectedTaskIdChange", "undefined", "작업을 선택하면 ID를, 해제하면 null을 전달합니다."],
          ["maxHeight", "undefined", "시간 축을 포함한 차트 영역의 최대 높이입니다. 숫자는 px입니다. 작업이 넘치면 시간 축을 위에 남기고 스크롤합니다."],
          ["emptyMessage", "LocaleProvider의 ganttChart.empty", "작업이 없을 때 차트 대신 표시할 내용입니다."],
          ["id", "undefined", "바깥 요소의 id입니다. data-* 속성도 같은 요소에 전달합니다."],
          ["onFocus / onBlur", "undefined", "포커스가 차트에 들어오거나 완전히 벗어날 때 한 번 호출합니다. 작업 사이를 이동할 때는 호출하지 않습니다."],
          ["className", "undefined", "도구 모음과 차트를 감싼 바깥 요소에 클래스를 추가합니다."],
          ["classNames", "undefined", "행, 이름 셀과 막대에 클래스를 추가합니다."],
          ["ref", "undefined", "바깥 div를 가리킵니다. focus()를 호출할 수 있습니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartTask 항목"
        contracts="GanttChartTask"
        rows={[
          ["id", "필수", "작업의 고유 ID입니다. 선택과 선후 관계가 이 값을 따릅니다."],
          ["name", "필수", "작업 이름입니다. 길면 줄을 바꿔 모두 표시합니다."],
          ["start", "undefined", "시작일입니다. YYYY-MM-DD로 적습니다."],
          ["end", "undefined", "종료일입니다. YYYY-MM-DD로 적으며 이 날까지 기간에 포함합니다."],
          ["progress", "undefined", "진행률(%)입니다. 0~100을 벗어나면 가까운 값으로 맞추고 소수는 반올림합니다."],
          ["dependsOn", "undefined", "먼저 끝나야 하는 작업의 ID 목록입니다. 목록에 없는 ID와 자기 자신은 무시합니다."],
          ["description", "undefined", "담당자나 상태처럼 이름 아래에 표시할 짧은 설명입니다."],
        ]}
      />
      <ClassNamesTable
        label="GanttChart classNames"
        rows={[
          ["row", "작업 한 건의 행입니다. 시간 축의 행은 포함하지 않습니다.", "작업마다 1개"],
          ["name", "이름, 설명, 기간과 진행률이 들어 있는 셀입니다. 가로로 스크롤해도 남습니다.", "작업마다 1개"],
          ["bar", "기간을 나타내는 막대입니다. 위치와 너비는 GanttChart가 정합니다.", "표시 기간에 걸친 작업마다 1개"],
        ]}
      />
      <StateTable
        label="GanttChart 상태 속성"
        rows={[
          ["row", 'aria-selected="true"', "선택한 작업", 'selectionMode가 single이면 "false", none이면 속성을 생략합니다.'],
          ["row", 'data-selected="true"', "선택한 작업", "속성을 생략합니다."],
          ["bar", 'data-open="true"', "시작일이나 종료일을 정하지 않은 작업", "속성을 생략합니다."],
          ["bar", 'data-cut-start="true"', "표시 기간보다 먼저 시작한 작업", "속성을 생략합니다."],
          ["bar", 'data-cut-end="true"', "표시 기간보다 늦게 끝나는 작업", "속성을 생략합니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="gantt-chart-keyboard"
      numbered={false}
      title="키보드"
      description="Tab으로 작업 목록에 한 번 들어갑니다. 선택한 작업이 있으면 그 작업에서 시작합니다."
    >
      <ReferenceTable
        label="GanttChart 키보드"
        rows={[
          ["Tab / Shift+Tab", "차트", "포커스 이동", "배율, 오늘 버튼과 작업 목록 사이를 이동합니다. 작업 목록에서는 한 행에만 멈춥니다."],
          ["ArrowUp / ArrowDown", "작업 행", "작업 이동", "이전·다음 작업으로 이동하고 막대가 가려져 있으면 시간 축을 스크롤합니다."],
          ["Home / End", "작업 행", "작업 이동", "첫 작업과 마지막 작업으로 이동합니다."],
          ["ArrowLeft / ArrowRight", "작업 행", "시간 축 스크롤", "보이는 기간의 절반만큼 왼쪽이나 오른쪽으로 스크롤합니다."],
          ["Enter / Space", "작업 행", "선택", "selectionMode가 single일 때 작업을 선택하거나 해제합니다."],
        ]}
      />
    </Section>
  );
}
