import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function APIReference() {
  return (
    <Section
      id="gantt-chart-api" part="React API"
      numbered={false}
      title="GanttChart API"
      description="작업마다 한 행을 만들고 시간 축에 막대를 놓습니다. 날짜는 시간대가 없는 하루 단위로 계산합니다."
    >
      <ReferenceTable
        label="GanttChart 속성"
        contracts="GanttChart"
        rows={[
          ["label", "필수", "차트의 접근 가능한 이름입니다."],
          ["tasks", "필수", "표시할 순서대로 정렬한 작업입니다. 하위 작업은 상위 작업 바로 아래에 모으고 나머지 순서는 바꾸지 않습니다."],
          ["scale", "undefined", "앱에서 관리하는 시간 축의 배율입니다. day, week, month, quarter와 표시 기간 전체를 너비에 맞추는 fit이 있습니다. onScaleChange와 함께 사용합니다."],
          ["defaultScale", "'day'", "scale을 생략했을 때 처음 적용할 배율입니다."],
          ["onScaleChange", "undefined", "사용자가 배율을 바꾸면 새 배율을 전달합니다."],
          ["showToolbar", "true", "배율 전환, 확인할 작업, 모두 접기와 오늘 버튼을 차트 위에 표시합니다. 작업 관리, 작업 연결, 이동 실행 취소, 열 설정과 내보내기 버튼도 여기에 나오므로 false이면 함께 숨깁니다. 그 밖의 버튼은 문제, 상위 작업이나 오늘이 차트에 있을 때만 나오고, 오늘 버튼은 fit에서 숨깁니다."],
          ["rangeStart", "가장 이른 작업이 있는 주의 월요일", "표시할 기간의 첫날입니다. YYYY-MM-DD 형식이 아니면 기본값을 사용합니다. month와 quarter 배율은 그 달과 분기의 첫날부터 표시합니다. editable이면 일·주 배율에서 막대를 옮길 여유를 7일 더합니다."],
          ["rangeEnd", "가장 늦은 작업이 있는 주의 일요일", "표시할 기간의 마지막 날입니다. rangeStart보다 빠르면 두 값을 모두 무시합니다. 생략했을 때 기간이 짧으면 일 배율은 2주, 주 배율은 8주, 월 배율은 6개월, 분기 배율은 1년까지 늘려 표시합니다."],
          ["today", "브라우저의 오늘 날짜", "오늘로 표시할 날짜입니다. 서버의 업무일을 기준으로 할 때 지정합니다. null이면 표시선과 버튼을 숨깁니다. 기본값은 화면을 열 때 한 번 읽습니다."],
          ["calendar", "월요일부터 금요일까지 근무", "근무하는 요일과 휴일입니다. 비근무일 표시, 영업일 수, 담당자의 겹친 기간과 핵심 경로에 사용합니다."],
          ["showWeekdays", "false", "날짜 단위 눈금에 요일을 함께 표시합니다."],
          ["density", "'default'", "compact는 이름을 한 줄로 줄이고 설명, 기간과 문제 문구를 툴팁으로 옮깁니다. 스크린 리더에는 그대로 전달합니다."],
          ["tooltip", "true", "막대에 마우스를 올리거나 키보드로 이동하면 상세 정보를 표시합니다. 터치에서는 막대를 눌러 여닫습니다."],
          ["showBaseline", "false", "baselineStart와 baselineEnd가 있는 작업에 기준 일정과 종료일의 차이를 표시합니다. 생략하면 표시 기간을 정할 때도 기준 일정을 제외합니다. 내보낸 파일에도 켰을 때만 넣습니다."],
          ["columns", "undefined", "앱에서 관리하는 작업 정보 열입니다. id, assignee, start, end, duration, progress를 표시할 순서로 전달하며 중복은 무시합니다. id는 순서와 관계없이 작업 이름 앞에 고정합니다. onColumnsChange 없이 전달하면 열을 고정합니다. 빈 배열이거나 차트가 좁으면 작업 이름 아래에 요약하며, 좁은 차트에서 id는 작업 이름 위에 표시합니다."],
          ["defaultColumns", "undefined", "columns를 생략했을 때 처음 표시할 작업 정보 열입니다. 지정하면 도구 모음에 ‘열 설정’을 표시합니다. 세 속성을 모두 생략하면 열을 나누지 않습니다."],
          ["onColumnsChange", "undefined", "‘열 설정’에서 열을 켜거나 끄면 표시할 열의 전체 목록을 전달합니다. 지정하면 도구 모음에 ‘열 설정’을 표시합니다. 차트가 좁아 열이 접힐 때는 호출하지 않습니다."],
          ["taskIdMode", "undefined", "작업 ID 열의 형식입니다. wbs는 1.1 같은 계층 번호, sequence는 전체 작업의 순번, id는 작업의 실제 id를 표시합니다. 지정하면 형식을 고정하고, 생략하면 wbs로 시작해 ‘열 설정’에서 바꿀 수 있습니다. 열 목록에 id가 있을 때만 적용합니다."],
          ["showCriticalPath", "false", "핵심 경로의 작업과 이어진 화살표를 강조합니다."],
          ["showIssues", "false", "날짜 충돌, 끝나지 않은 선행 작업, 담당자의 겹친 기간과 순환 관계를 표시합니다. 일부만 확인하려면 GanttChartIssueType 배열을 전달합니다."],
          ["collapsed", "undefined", "앱에서 관리하는 접힌 상위 작업의 ID 목록입니다. onCollapsedChange와 함께 사용합니다."],
          ["defaultCollapsed", "[]", "collapsed를 생략했을 때 처음 접어 둘 상위 작업의 ID 목록입니다."],
          ["onCollapsedChange", "undefined", "상위 작업을 접거나 펼치면 접힌 작업의 전체 ID 목록을 전달합니다."],
          ["nameWidth", "undefined", "앱에서 관리하는 이름 칸의 너비(px)입니다. 96px부터 차트 너비의 70%까지 적용합니다. 작업 정보 열이 있으면 이름 칸과 열을 합쳐 차트 너비의 70%를 넘지 않습니다. onNameWidthChange와 함께 사용합니다."],
          ["defaultNameWidth", "차트 너비의 38%, 약 112~256px", "nameWidth를 생략했을 때 처음 적용할 너비(px)이며, 지정하면 손잡이를 표시합니다. 손잡이에서 Enter를 누르거나 더블클릭하면 이 너비로 돌아갑니다. 상위 작업이 있으면 생략했을 때 최소 너비가 136px입니다."],
          ["onNameWidthChange", "undefined", "너비를 바꾸면 새 너비(px)를 전달합니다. 끄는 동안에도 호출합니다. 지정하면 손잡이를 표시합니다."],
          ["readOnly", "false", "모든 작업의 일정과 진행률, 작업 목록, 순서와 연결을 바꿀 수 없게 합니다. editable, reorderable, onTaskListChange, onDependenciesChange보다 우선하며, 변경 버튼과 손잡이를 숨기고 열려 있던 수정 창은 저장하지 않고 닫습니다. 탐색, 선택, 배율, 열 설정, 접기, 작업 ID 복사와 내보내기는 그대로 사용할 수 있습니다. 한 작업만 막으려면 작업의 readOnly를 지정합니다."],
          ["editable", "false", "막대를 끌거나 수정 창을 열어 일정과 진행률을 바꿀 수 있게 합니다. onTasksChange와 함께 사용합니다."],
          ["onTasksChange", "undefined", "막대나 일정 수정 창에서 일정이나 진행률을 바꾸면 새 작업 목록과 바뀐 내용을 전달합니다. 끄는 동안에는 호출하지 않습니다. 앱이 tasks를 갱신해야 변경이 남습니다."],
          ["validateTaskChange", "undefined", "바꿀 수 없는 이유를 반환하면 변경을 막고 그 문구를 표시합니다. 작업 수정 창에서 날짜나 진행률을 바꿀 때도 호출합니다. 끄는 동안 여러 번 호출하므로 계산만 합니다."],
          ["onTaskEdit", "undefined", "수정 버튼이나 F2를 누르면 기본 수정 창 대신 호출합니다."],
          ["onTaskListChange", "undefined", "작업을 추가, 수정, 복제, 삭제하거나 순서와 단계를 바꾸면 새 작업 목록과 바뀐 내용(GanttChartTaskListChange)을 전달합니다. 전달하면 작업 관리 버튼을 표시하며, 작업이 없을 때도 첫 작업을 추가할 수 있습니다. onTasksChange와 같은 함수를 전달할 수 있습니다."],
          ["reorderable", "false", "작업 이름 앞에 손잡이를 표시해 순서와 상위 작업을 바꿀 수 있게 합니다. onTaskListChange를 함께 지정해야 하며 editable과는 관계없습니다. 하위 작업도 함께 옮기고 parentId와 목록 순서만 바꿉니다. 최상위로 옮긴 작업의 parentId는 null입니다. readOnly인 작업에는 손잡이를 표시하지 않습니다."],
          ["onDependenciesChange", "undefined", "작업 연결을 추가, 수정하거나 삭제하면 새 작업 목록과 바뀐 연결(GanttChartDependenciesChange)을 전달합니다. 전달하면 막대의 연결점과 작업 연결 버튼을 표시합니다. 바뀐 작업의 선행 작업은 dependencies에 적고 dependsOn은 지웁니다."],
          ["exportable", "false", "내보내기 버튼을 표시합니다. 작업이 없으면 표시하지 않습니다."],
          ["exportFormats", "['xlsx', 'pdf', 'png']", "선택할 수 있는 파일 형식입니다. 배열 순서대로 표시하며, 빈 배열이면 버튼을 표시하지 않습니다."],
          ["exportFileName", "'gantt-chart'", "저장할 파일 이름입니다. 확장자는 형식에 맞춰 붙이고 파일 이름에 쓸 수 없는 문자는 _로 바꿉니다."],
          ["selectionMode", "'none'", "single이면 행을 누르거나 Enter, Space로 작업 하나를 선택합니다. 다시 누르면 해제합니다."],
          ["selectedTaskId", "undefined", "앱에서 관리하는 선택한 작업의 ID입니다. null이면 선택하지 않은 상태입니다."],
          ["defaultSelectedTaskId", "null", "selectedTaskId를 생략했을 때 처음 선택할 작업의 ID입니다."],
          ["onSelectedTaskIdChange", "undefined", "작업을 선택하면 ID를, 해제하면 null을 전달합니다."],
          ["virtualized", "false", "보이는 행과 앞뒤 일부만 렌더링합니다. true나 행의 예상 높이와 미리 렌더링할 행 수를 담은 객체를 전달합니다."],
          ["maxHeight", "undefined, virtualized에서는 480", "시간 축을 포함한 차트 영역의 최대 높이입니다. 숫자는 px입니다. 작업이 넘치면 시간 축을 위에 남기고 스크롤합니다."],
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
          ["id", "필수", "작업의 고유 ID입니다. 선택과 선후 관계가 이 값을 따릅니다. 작업 ID 열의 형식을 바꿔도 이 값은 바뀌지 않습니다."],
          ["name", "필수", "작업 이름입니다. 길면 줄을 바꿔 모두 표시합니다."],
          ["start", "undefined", "시작일입니다. YYYY-MM-DD로 적습니다."],
          ["end", "undefined", "종료일입니다. YYYY-MM-DD로 적으며 이 날까지 기간에 포함합니다."],
          ["progress", "undefined", "진행률(%)입니다. 0~100을 벗어나면 가까운 값으로 맞추고 소수는 반올림합니다."],
          ["dependsOn", "undefined", "먼저 끝나야 하는 작업의 ID 목록입니다. 목록에 없는 ID와 자기 자신은 무시합니다. dependencies를 지정하면 사용하지 않습니다."],
          ["dependencies", "undefined", "선행 작업과 잇는 방식의 목록입니다. 지정하면 빈 배열이어도 dependsOn 대신 사용합니다. 같은 선행 작업을 여러 번 적으면 처음 것만 사용합니다."],
          ["description", "undefined", "담당자나 상태처럼 이름 아래에 표시할 짧은 설명입니다."],
          ["parentId", "undefined", "상위 작업의 ID입니다. 목록에 없는 ID이거나 순환하면 최상위 작업으로 표시합니다."],
          ["milestone", "false", "기간 대신 하루를 다이아몬드로 표시합니다. end를 사용하고, end가 없으면 start를 사용합니다."],
          ["status", "undefined", "normal, delayed, done, onHold 가운데 하나입니다. 날짜나 진행률에서 추정하지 않습니다."],
          ["assignee", "undefined", "담당자입니다. 겹친 기간을 확인하고 툴팁과 담당자 열에 표시합니다. 열을 쓰지 않는 행에 표시하려면 description에 적습니다."],
          ["baselineStart", "undefined", "처음 계획한 시작일입니다. baselineEnd와 함께 지정하고 showBaseline을 켜야 표시합니다."],
          ["baselineEnd", "undefined", "처음 계획한 종료일입니다. 이 날까지 기간에 포함합니다. baselineStart와 함께 지정하고 showBaseline을 켜야 표시합니다."],
          ["readOnly", "false", "일정과 진행률, 작업 정보와 선행 작업을 바꿀 수 없게 합니다. 이 작업을 옮기거나 하위 작업을 넣고 뺄 수 없고, 이 작업이나 이 작업의 선행 작업을 삭제하거나 하위 작업을 추가할 수도 없습니다. 복제한 작업에는 이 값을 넣지 않습니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartDependency 항목"
        contracts="GanttChartDependency"
        rows={[
          ["taskId", "필수", "선행 작업의 ID입니다."],
          ["type", "필수", "두 작업을 잇는 방식입니다. FS는 선행 작업이 끝난 뒤 시작, SS는 시작한 뒤 시작, FF는 끝난 뒤 종료, SF는 시작한 뒤 종료합니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartCalendar 항목"
        contracts="GanttChartCalendar"
        rows={[
          ["workingDays", "[1, 2, 3, 4, 5]", "근무하는 요일입니다. 일요일 0부터 토요일 6까지 적습니다. 유효한 요일이 없으면 기본값을 사용합니다."],
          ["holidays", "[]", "요일과 관계없이 근무하지 않는 날입니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartHoliday 항목"
        contracts="GanttChartHoliday"
        rows={[
          ["date", "필수", "날짜입니다. YYYY-MM-DD로 적으며 형식이 잘못되면 무시합니다."],
          ["name", "undefined", "시간 축과 툴팁에 표시할 휴일 이름입니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartTaskChange 항목"
        contracts="GanttChartTaskChange"
        rows={[
          ["type", "필수", "바꾼 방법입니다. move는 기간 이동, start와 end는 한쪽 날짜, progress는 진행률, edit은 수정 창입니다."],
          ["previous", "필수", "바꾸기 전의 작업입니다."],
          ["task", "필수", "바꾼 값을 적용한 작업입니다. 바뀌지 않은 항목은 그대로 유지합니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartTaskListChange 항목"
        rows={[
          ["type: 'add'", "{ task }", "-", "추가한 작업입니다."],
          ["type: 'edit'", "{ previous, task }", "-", "작업 수정 창에서 바꾸기 전과 바꾼 뒤의 작업입니다."],
          ["type: 'duplicate'", "{ source, task, tasks }", "-", "원본, 원본에 대응하는 새 작업과 하위 작업까지 포함한 새 작업 전체입니다."],
          ["type: 'remove'", "{ task, tasks, updatedTasks }", "-", "삭제하려고 고른 작업, 하위 작업까지 포함해 삭제한 작업 전체와 삭제한 작업과의 연결을 지운 나머지 작업입니다."],
          ["type: 'reorder'", "{ previous, task, fromParentId, toParentId, fromIndex, toIndex, undo }", "-", "옮기기 전과 옮긴 뒤의 작업과 위치입니다. 순번은 같은 상위 작업 안에서 0부터 세고, 최상위의 상위 작업 ID는 null입니다. ‘이동 실행 취소’로 되돌렸으면 undo가 true입니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartDependenciesChange 항목"
        contracts="GanttChartDependenciesChange"
        rows={[
          ["type", "필수", "작업 연결 변경을 나타내는 'dependencies'입니다."],
          ["changes", "필수", "한 번에 저장한 연결의 변경 목록입니다. 연결을 다른 작업으로 옮기면 삭제와 추가로 나누어 전달하고, 선행 작업의 순서만 바뀌면 빈 배열입니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartDependencyChange 항목"
        contracts="GanttChartDependencyChange"
        rows={[
          ["type", "필수", "add는 추가, edit은 같은 선행 작업의 연결 방식 변경, remove는 삭제입니다."],
          ["task", "필수", "선행 작업을 기다리는 작업입니다. 바꾼 뒤의 값입니다."],
          ["previous", "필수", "바꾸기 전의 연결입니다. add이면 null입니다."],
          ["dependency", "필수", "바꾼 연결입니다. remove이면 null입니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartVirtualizationOptions 항목"
        contracts="GanttChartVirtualizationOptions"
        rows={[
          ["estimateRowHeight", "64, compact에서는 36", "아직 렌더링하지 않은 행의 예상 높이(px)입니다. 16~1000 안에서 적용합니다."],
          ["overscan", "8", "보이는 영역의 앞뒤로 미리 렌더링할 행 수입니다. 0~100 안에서 적용합니다."],
        ]}
      />
      <ReferenceTable
        label="일정 계산 함수"
        rows={[
          ["findGanttChartIssues", "(tasks, options?) => GanttChartIssue[]", "options: {}", "showIssues와 같은 기준으로 문제를 찾습니다. options에는 today, types, calendar를 전달합니다. today를 생략하면 시작한 것이 확실한 작업의 선행 작업만 확인합니다."],
          ["findGanttChartCriticalPath", "(tasks, { calendar }?) => GanttChartCriticalPath", "calendar: 월~금", "핵심 경로의 작업 ID와 계산에서 제외한 작업 ID를 반환합니다."],
          ["countGanttChartWorkdays", "(start, end, calendar?) => number | null", "calendar: 월~금", "두 날을 모두 포함한 영업일 수입니다. 날짜 형식이 잘못되면 null입니다."],
          ["addGanttChartWorkdays", "(date, days, calendar?) => string | null", "calendar: 월~금", "영업일을 더하거나 뺀 날짜입니다. 0을 더하면 그날이나 다음 영업일입니다. 입력이 잘못되었거나 결과가 0000년~9999년을 벗어나면 null입니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartIssue 항목"
        contracts="GanttChartIssue"
        rows={[
          ["type", "필수", "dateConflict, predecessorIncomplete, assigneeOverlap, dependencyCycle 가운데 하나입니다."],
          ["taskId", "필수", "문제를 표시할 작업의 ID입니다."],
          ["relatedTaskIds", "필수", "원인이 된 다른 작업의 ID 목록입니다. dependencyCycle에서는 순환 안의 선행 작업만 넣습니다."],
          ["days", "undefined", "dateConflict에서 시작일을 늦춰야 하는 일수입니다. FF와 SF 연결에서는 종료일을 늦춰야 하는 일수입니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartIssueOptions 항목"
        contracts="GanttChartIssueOptions"
        rows={[
          ["today", "undefined", "기준일입니다. 이 날까지 시작했어야 하는 작업의 선행 작업도 확인합니다."],
          ["types", "모든 종류", "확인할 문제의 종류입니다."],
          ["calendar", "undefined", "담당자의 기간이 근무일에 겹치는지 판단할 기준입니다."],
        ]}
      />
      <ReferenceTable
        label="GanttChartCriticalPath 항목"
        contracts="GanttChartCriticalPath"
        rows={[
          ["taskIds", "필수", "늦어지면 전체 종료일도 늦어지는 작업의 ID입니다. 상위 작업은 넣지 않습니다."],
          ["skippedTaskIds", "필수", "날짜가 없거나 잘못되었거나 선후 관계가 순환해 제외한 작업의 ID입니다."],
        ]}
      />
      <ClassNamesTable
        label="GanttChart classNames"
        rows={[
          ["row", "작업 한 건의 행입니다. 시간 축의 행은 포함하지 않습니다.", "작업마다 1개"],
          ["name", "이름, 설명, 기간과 진행률이 들어 있는 셀입니다. 가로로 스크롤해도 남습니다.", "작업마다 1개"],
          ["bar", "기간을 나타내는 막대나 마일스톤입니다. 위치와 너비는 GanttChart가 정합니다.", "표시 기간에 걸친 작업마다 1개"],
        ]}
      />
      <StateTable
        label="GanttChart 상태 속성"
        rows={[
          ["row", 'aria-selected="true"', "선택한 작업", 'selectionMode가 single이면 "false", none이면 속성을 생략합니다.'],
          ["row", 'data-selected="true"', "선택한 작업", "속성을 생략합니다."],
          ["row", 'aria-expanded="true"', "펼친 상위 작업", '접으면 "false", 하위 작업이 없으면 속성을 생략합니다.'],
          ["row", 'data-target="true"', "onTaskListChange를 지정했을 때 ‘작업 관리’를 적용할 작업", "속성을 생략합니다."],
          ["bar", 'data-status="delayed"', "status를 지정한 작업", "normal, delayed, done, onHold 가운데 지정한 값이며 없으면 속성을 생략합니다."],
          ["bar", 'data-summary="true"', "하위 작업이 있는 작업", "속성을 생략합니다."],
          ["bar", 'data-milestone="true"', "마일스톤", "속성을 생략합니다."],
          ["bar", 'data-critical="true"', "showCriticalPath를 켰을 때 핵심 경로의 작업", "속성을 생략합니다."],
          ["bar", 'data-dragging="true"', "막대를 끄는 동안", "속성을 생략합니다."],
          ["bar", 'data-blocked="true"', "끄는 중 validateTaskChange가 이유를 반환했을 때", "속성을 생략합니다."],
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
      id="gantt-chart-keyboard" part="동작과 스타일"
      numbered={false}
      title="키보드"
      description="Tab으로 작업 목록에 한 번 들어갑니다. 선택한 작업이 있으면 그 작업에서 시작합니다."
    >
      <ReferenceTable
        label="GanttChart 키보드"
        rows={[
          ["Tab / Shift+Tab", "차트", "포커스 이동", "도구 모음의 버튼, 이름 칸 손잡이와 작업 목록 사이를 이동합니다. 작업 목록에서는 한 행에만 멈춥니다."],
          ["ArrowUp / ArrowDown", "작업 행", "작업 이동", "이전·다음 작업으로 이동하고 막대가 가려져 있으면 시간 축을 스크롤합니다."],
          ["Home / End", "작업 행", "작업 이동", "첫 작업과 마지막 작업으로 이동합니다."],
          ["ArrowRight / ArrowLeft", "상위 작업 행", "펼치기 / 접기", "접힌 작업을 펼치고 펼친 작업을 접습니다. 오른쪽에서 왼쪽으로 쓰는 화면에서는 방향이 반대입니다."],
          ["ArrowLeft / ArrowRight", "그 밖의 작업 행", "시간 축 스크롤", "보이는 기간의 절반만큼 왼쪽이나 오른쪽으로 스크롤합니다."],
          ["Enter / Space", "작업 행", "선택", "selectionMode가 single일 때 작업을 선택하거나 해제합니다."],
          ["F2", "수정할 수 있는 작업 행", "일정 수정", "수정 창을 엽니다. 닫으면 작업으로 포커스가 돌아옵니다."],
          ["F2", "일정을 바꿀 수 없는 작업 행", "작업 수정", "onTaskListChange를 지정했을 때 작업 수정 창을 엽니다. editable이 아닌 차트의 작업과 상위 작업에 적용하며 readOnly인 작업은 제외합니다."],
          ["Delete / Backspace", "작업 행", "작업 삭제", "onTaskListChange를 지정했을 때 삭제할지 확인합니다. 삭제하면 그 자리에 온 작업으로, 취소하면 원래 작업으로 이동합니다."],
          ["Ctrl+C / ⌘C", "작업 행", "작업 ID 복사", "작업 ID 열을 켰을 때 표시된 값을 복사하고 결과를 알립니다. 브라우저가 클립보드 쓰기를 허용해야 합니다. 글자를 선택했으면 선택한 글자를 복사합니다."],
          ["Tab", "옮길 수 있는 작업 행", "손잡이로 이동", "reorderable과 onTaskListChange를 지정했을 때 현재 작업의 순서와 단계 손잡이로 이동합니다."],
          ["Enter / Space", "순서와 단계 손잡이", "잡기 / 놓기", "작업을 잡고, 다시 누르면 미리 본 위치에 놓습니다."],
          ["ArrowUp / ArrowDown", "작업을 잡은 손잡이", "순서 이동", "놓을 위치를 위아래로 옮깁니다."],
          ["ArrowRight / ArrowLeft", "작업을 잡은 손잡이", "단계 이동", "바로 위 작업의 하위 작업으로 넣거나 한 단계 위로 올립니다. 오른쪽에서 왼쪽으로 쓰는 화면에서는 방향이 반대입니다."],
          ["Escape / Tab", "작업을 잡은 손잡이", "취소", "작업을 원래 위치에 둡니다."],
          ["Escape", "막대를 끄는 중", "취소", "바꾸기 전의 일정으로 돌아갑니다. 끄지 않을 때는 열린 툴팁을 닫습니다."],
          ["ArrowLeft / ArrowRight", "이름 칸 손잡이", "너비 조절", "8px씩 바꿉니다."],
          ["Home / End", "이름 칸 손잡이", "너비 조절", "가장 좁은 너비와 가장 넓은 너비로 바꿉니다."],
          ["Enter", "이름 칸 손잡이", "처음 너비", "defaultNameWidth로 돌아갑니다. 지정하지 않았으면 기본 너비로 돌아갑니다."],
        ]}
      />
    </Section>
  );
}
