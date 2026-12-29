import { ClassNamesTable, StateTable } from "../style-target-tables";
import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="filter-bar-api"
      numbered={false}
      title="FilterBar API"
      description="FilterBar는 검색 영역(form role=search)에 필드, 작업과 적용된 조건 요약을 배치합니다. 조건 값, 조회 시점, 초기값, 로딩과 권한은 호출 화면이 관리하고, FilterBar는 제출과 해제 이벤트만 전달합니다."
    >
      <ReferenceTable
        label="FilterBar 속성"
        contracts="FilterBar"
        rows={[
          ["label", "필수", "검색 영역의 접근 가능한 이름입니다. 같은 화면에 검색 영역이 여럿이면 ‘프로젝트 필터 검색’처럼 대상을 구분합니다."],
          ["children", "undefined", "검색 조건 필드입니다. 필드와 작업은 같은 줄에 놓이고 공간이 모자라면 다음 줄로 넘어가며, 필드의 기본 너비는 12rem에서 남은 공간을 나눕니다. 필드의 className으로 flex-basis나 너비를 바꿀 수 있습니다. 여러 필드의 열을 맞추려면 container를 지정한 Grid 하나에 필드를 담습니다. Grid가 한 줄을 모두 사용하고 작업 버튼은 다음 줄에 놓입니다."],
          ["details", "undefined", "접고 펼칠 상세 조건 필드입니다. 지정하면 기본 필드 뒤에 펼침 버튼을 표시하고, 펼친 영역은 그 아래 한 줄을 모두 사용합니다. 기본 필드처럼 바로 넣거나 container를 지정한 Grid 하나에 담습니다. 접어도 필드를 유지하므로 입력값이 남고 폼 제출에 포함됩니다. 접힌 필드의 네이티브 검증 오류로 제출이 막히면 영역이 열립니다."],
          ["detailsLabel", "상세 필터", "펼침 버튼의 문구이자 상세 영역(role=group)의 접근 가능한 이름입니다. 기본 문구는 LocaleProvider의 filterBar.details 메시지를 사용합니다."],
          ["detailsOpen", "undefined", "상세 조건의 펼침 여부를 앱에서 관리합니다. onDetailsOpenChange와 함께 지정합니다. 영역 안에 포커스가 있을 때 접으면 펼침 버튼으로 옮깁니다."],
          ["defaultDetailsOpen", "false", "처음에 상세 조건을 펼칠지 정합니다."],
          ["onDetailsOpenChange", "undefined", "펼침 버튼을 누르거나 접힌 필드의 검증 오류로 펼침 여부를 바꿀 때 다음 값을 전달합니다. 조회는 실행하지 않습니다."],
          ["actionLayout", "auto", "작업의 위치와 너비입니다. auto는 공간이 있으면 마지막 필드 줄의 끝에, 부족하면 다음 줄에 놓습니다. bottom은 항상 필드 아래 별도 줄의 끝에 놓고, stretch는 필드 아래 한 줄을 작업 수만큼 같은 너비로 나눕니다. 다른 배치가 필요하면 classNames.actions에 CSS를 지정합니다."],
          ["actions", "undefined", "조회·초기화·추가 작업입니다. 작업은 함께 묶여 마지막 필드 줄의 끝에 놓이고, 공간이 모자라면 다음 줄의 끝으로 함께 이동합니다. 제출 버튼은 type=\"submit\"으로 지정합니다."],
          ["onSubmit", "undefined", "Enter나 type=\"submit\" 버튼으로 제출하면 호출합니다. FilterBar가 페이지 이동을 막은 뒤 호출하며, 조회 중 중복 제출을 막거나 제출 버튼을 비활성화하는 것은 호출 화면에서 정합니다. 생략하면 Enter로 아무것도 제출하지 않는 즉시 반영형으로 동작합니다. 선택 팝업의 Enter는 항목을 고르는 데만 쓰이고 제출하지 않습니다."],
          ["filters", "[]", "현재 결과에 적용된 조건입니다. 편집 중인 필드 값이 아니라 마지막으로 반영한 조건을 전달합니다. 각 조건은 ‘이름 · 값’ 칩으로 표시하며 긴 값은 칩 안에서 줄바꿈합니다. 비어 있으면 요약 영역을 표시하지 않습니다."],
          ["filtersLabel", "undefined", "적용 조건 요약의 제목입니다. 요약 묶음(role=group)의 접근 가능한 이름으로도 사용하므로 filters를 표시할 때 지정합니다."],
          ["onFilterRemove", "undefined", "조건의 X 버튼을 누르면 해당 FilterBarFilter와 함께 호출합니다. 조건 값을 바꾸고 다시 조회할지는 호출 화면에서 정합니다. 조건이 filters에서 빠지면 포커스를 다음 조건, 이전 조건, 첫 필드 순서로 옮기며, 조회가 끝난 뒤 빠져도 그동안 다른 곳으로 이동하지 않았다면 같은 순서로 옮깁니다. 생략하면 조건을 표시만 합니다."],
          ["onFiltersClear", "undefined", "지정하면 적용 조건 끝에 전체 해제 버튼을 표시하고 누르면 호출합니다. 화면이 정한 기본값으로 한 번에 되돌리고, 요약이 사라지면 포커스를 첫 필드로 옮깁니다."],
          ["clearFiltersLabel", "필터 초기화", "전체 해제 버튼의 문구입니다. 기본 문구는 LocaleProvider의 dataGrid.resetFilters 메시지를 사용합니다."],
          ["id / className", "자동 ID / undefined", "id는 검색 영역과 요약 제목의 id에 사용합니다. data-*도 바깥 form에 전달합니다. className은 바깥 form에 추가하며, FilterBar는 배치만 담당하므로 테두리·배경·여백은 이 클래스로 지정합니다."],
          ["classNames", "undefined", "fields는 children을 감싼 필드 묶음, details는 상세 조건 영역, actions는 조회·초기화 작업 영역에 클래스를 추가합니다. 각각 내용을 전달했을 때 하나씩 있습니다. 필드의 너비는 필드의 className으로 정합니다."],
          ...focusProps,
          ["ref", "undefined", "바깥 form 요소를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="FilterBarFilter 속성"
        contracts="FilterBarFilter"
        rows={[
          ["id", "필수", "조건을 구분하는 고유 값입니다. onFilterRemove에서 어떤 조건인지 확인할 때 사용합니다. 여러 값을 고른 조건은 ‘status:active’처럼 값마다 id를 만들면 하나씩 해제할 수 있습니다."],
          ["label", "필수", "조건 이름입니다. 필드 라벨과 같거나 더 짧게 적습니다. 예: 담당 팀"],
          ["value", "필수", "적용한 값을 사람이 읽을 수 있는 문구로 적습니다. 선택 값은 코드가 아닌 옵션 라벨을 전달합니다. X 버튼 이름은 ‘담당 팀 필터 해제: 플랫폼 개발’처럼 label과 value로 만듭니다."],
          ["group", "undefined", "같은 값을 지정한 조건을 한 묶음으로 표시하고 label은 한 번만 보여 줍니다. 이름이 같은 다른 필드와 섞이지 않도록 ‘status’처럼 필드를 구분하는 값을 지정합니다. 묶음은 첫 조건의 자리에 놓이고 값은 filters의 순서를 따릅니다. X 버튼의 이름에는 label과 value가 모두 들어갑니다."],
          ["removable", "true", "false면 X 버튼 없이 표시합니다. 화면이 고정한 조건처럼 사용자가 지울 수 없는 조건에 사용합니다."],
        ]}
      />
      <ClassNamesTable label="FilterBar classNames" rows={[
        ["fields", "children으로 지정한 검색 조건 필드를 감싼 영역입니다.", "필드가 있을 때 1개"],
        ["details", "details로 지정한 상세 조건을 감싼 영역입니다. 접었을 때도 유지됩니다.", "상세 조건이 있을 때 1개"],
        ["actions", "actions로 지정한 작업을 감싼 영역입니다.", "작업이 있을 때 1개"],
      ]} />
      <StateTable label="FilterBar 상태 속성" rows={[
        ["classNames.details", "hidden", "상세 조건을 접었을 때", "속성 없음"],
      ]} />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="filter-bar-keyboard"
      numbered={false}
      title="키보드"
      description="필드와 버튼은 각 컴포넌트의 키 동작을 사용합니다. 적용된 조건은 X 버튼만 포커스를 받습니다."
    >
      <ReferenceTable
        label="FilterBar 키보드"
        rows={[
          ["Tab / Shift+Tab", "필드 · 작업 · X 버튼", "이동", "필드, 상세 필터 버튼, 펼친 상세 조건, 작업, 적용된 조건의 X 버튼, 전체 해제 버튼 순서로 이동합니다."],
          ["Enter", "텍스트 필드", "제출", "onSubmit이 있으면 한 번 제출합니다. 즉시 반영형에서는 아무것도 제출하지 않습니다. 열린 선택 팝업의 Enter는 항목만 고릅니다."],
          ["Enter / Space", "상세 필터 버튼", "펼치기 · 접기", "상세 조건을 펼치거나 접으며 포커스는 버튼에 남습니다. aria-expanded로 상태를 알리고, 접힌 필드는 Tab 순서에서 빠집니다."],
          ["Enter / Space", "X 버튼 · 전체 해제", "해제", "onFilterRemove나 onFiltersClear를 호출합니다. 조건이 사라지면 다음 조건, 이전 조건, 첫 필드 순서로 포커스가 이동합니다."],
        ]}
      />
    </Section>
  );
}
