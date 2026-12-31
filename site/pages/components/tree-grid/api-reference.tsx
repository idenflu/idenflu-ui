import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function TreeGridAPIReference() {
  return <>
    <Section
      id="tree-grid-api"
      numbered={false}
      title="TreeGrid API"
      description="행과 자식 관계, 펼친 행의 ID를 전달합니다. 선택, 정렬, 검색과 하위 행 불러오기는 지정할 때만 동작합니다."
    >
      <ReferenceTable
        label="TreeGrid 속성"
        contracts="TreeGrid<T>"
        rows={[
          ["label", "필수", "표(role=\"treegrid\")의 접근 가능한 이름입니다."],
          ["columns", "필수", "표시할 열입니다. 첫 열에 계층과 펼침 버튼을 표시하고 행의 이름으로 사용합니다."],
          ["rows", "필수", "최상위 행입니다."],
          ["getRowId", "필수", "행의 고유 ID를 반환합니다. 모든 단계를 통틀어 고유하고 데이터를 갱신해도 같아야 합니다."],
          ["getChildRows", "필수", "바로 아래 행을 반환합니다. undefined, null, 빈 배열이면 펼침 버튼이 없는 말단 행입니다. 아직 불러오지 않은 행은 getChildRowsStatus로 구분합니다."],
          ["expanded / defaultExpanded", "undefined / []", "앱이 관리하는 펼친 행의 ID 목록 또는 처음 펼칠 행의 ID 목록입니다."],
          ["onExpandedChange", "undefined", "사용자가 행을 펼치거나 접으면 펼친 행의 전체 ID 목록을 전달합니다. 접힌 상위 행 안에 있거나 지금 데이터에 없는 행의 ID도 유지합니다. 데이터만 바뀌면 호출하지 않습니다."],
          ["getChildRowsStatus", "undefined", "하위 행을 나중에 불러오는 행의 상태를 반환합니다. 상태가 있으면 하위 행이 없어도 펼칠 수 있고, 대기, 실패와 빈 결과를 그 행 아래에 표시합니다. undefined를 반환하면 getChildRows만으로 판단합니다."],
          ["onLoadChildRows", "undefined", "상태가 idle인 행이 펼쳐져 보이거나 사용자가 다시 시도하면 그 행을 전달합니다. 상태를 loading으로 바꾸고 요청을 시작하세요. 상태가 idle로 남아 있어도 펼쳐진 동안에는 한 번만 호출합니다."],
          ["selectionMode", "none", "single은 한 행, multiple은 여러 행을 선택합니다. none이면 선택 표시가 없고 선택 ID도 화면에 반영하지 않습니다. 상위 행을 선택해도 하위 행은 선택하지 않습니다."],
          ["selectedRowIds / defaultSelectedRowIds", "undefined / []", "앱이 관리하는 선택한 행의 ID 목록 또는 처음 선택할 행의 ID 목록입니다. single에서는 첫 ID만 사용합니다."],
          ["onSelectedRowIdsChange", "undefined", "사용자가 행을 선택하거나 해제하면 선택한 행의 전체 ID 목록을 전달합니다. multiple에서는 접힌 상위 행 안에 있거나 지금 데이터에 없는 행의 ID도 유지합니다. 데이터만 바뀌면 호출하지 않습니다."],
          ["isRowSelectable", "모든 행", "선택할 수 있는 행이면 true를 반환합니다. 선택할 수 없는 행은 selectedRowIds에 있어도 선택으로 표시하지 않고, 스크린 리더에 선택할 수 없다고 알립니다. 펼치기는 그대로 할 수 있습니다."],
          ["sort / defaultSort", "undefined / null", "앱이 관리하는 정렬 또는 처음 적용할 정렬입니다. null이거나 columnId가 sortable인 열이 아니면 전달한 순서로 표시합니다."],
          ["onSortChange", "undefined", "사용자가 열 제목을 누르면 { columnId, direction }을, 원래 순서로 돌아가면 null을 전달합니다."],
          ["query", "undefined", "검색어입니다. 모든 단계에서 일치하는 행과 그 상위 경로만 표시하고 경로를 임시로 펼칩니다. 일치하는 행의 하위 행은 모두 남깁니다. 검색 중의 펼침은 expanded와 onExpandedChange에 반영하지 않으며, 비우면 검색 전 펼침 상태로 돌아갑니다. 선택은 바꾸지 않고, 아직 받지 않은 하위 행은 요청하지 않습니다. 결과 개수는 스크린 리더에 알립니다."],
          ["getSearchText", "모든 열의 accessor 값", "행에서 검색할 문구를 반환합니다. 배열은 문구마다 따로 비교하므로 두 열에 걸친 검색어는 찾지 않습니다."],
          ["noResultsMessage", "dataGrid.noResults 문구", "query와 일치하는 행이 없을 때 표시할 내용입니다."],
          ["emptyMessage", "dataGrid.empty 문구", "행이 없을 때 표시할 내용입니다."],
          ["size", "md", "셀의 위아래 여백으로 행 높이를 정합니다."],
          ["showColumnDividers", "false", "본문의 열 사이에 세로 구분선을 표시합니다."],
          ["stickyFirstColumn", "false", "가로로 스크롤해도 첫 열을 앞쪽에 고정합니다. RTL에서는 오른쪽에 고정합니다. 첫 열과 나머지 중 가장 넓은 열을 함께 보일 공간이 없으면 고정을 해제합니다."],
          ["maxHeight", "undefined", "머리글을 포함한 표의 최대 높이입니다. 숫자는 px입니다. 넘치는 행은 머리글을 고정한 채 표 안에서 스크롤합니다."],
          ["id", "undefined", "바깥 스크롤 영역의 id입니다. data-*도 같은 요소에 전달합니다."],
          ["className", "undefined", "바깥 스크롤 영역에 추가할 클래스입니다."],
          ["classNames", "undefined", "행, 열 제목, 셀, 펼침 버튼과 상태 행에 클래스를 추가합니다."],
          ["ref", "undefined", "바깥 스크롤 영역을 가리킵니다."],
          ...focusProps,
        ]}
      />
      <ReferenceTable
        label="TreeGridColumn 속성"
        contracts="TreeGridColumn<T>"
        rows={[
          ["id", "필수", "열의 고유 ID입니다."],
          ["header", "필수", "열 제목입니다."],
          ["accessor", "필수", "셀의 값입니다. 첫 열의 값은 펼침 버튼의 이름에도 사용합니다. null과 undefined는 대시로 표시합니다."],
          ["cell", "undefined", "셀에 표시할 내용입니다. 생략하면 accessor 값을 표시합니다."],
          ["align", "start", "제목과 셀의 텍스트 정렬입니다. 계층을 표시하는 첫 열은 항상 start입니다."],
          ["width", "첫 열 240, 나머지 열 160", "열의 최소 너비(px)입니다. 남는 너비는 이 값의 비율로 나누고, 모자라면 표를 가로로 스크롤합니다."],
          ["sortable", "false", "열 제목을 누를 때마다 오름차순, 내림차순, 원래 순서로 바꿉니다. 같은 상위 행에 속한 행끼리만 정렬합니다."],
          ["sortAccessor", "accessor", "정렬에 쓸 값입니다. 표시하는 값과 순서가 다를 때 지정합니다. null, undefined, 빈 문자열과 NaN은 방향과 관계없이 마지막에 둡니다."],
        ]}
      />
      <ReferenceTable
        label="TreeGridSort"
        contracts="TreeGridSort"
        rows={[
          ["columnId", "필수", "정렬할 열의 ID입니다."],
          ["direction", "필수", "오름차순은 asc, 내림차순은 desc입니다."],
        ]}
      />
      <ClassNamesTable
        label="TreeGrid classNames"
        rows={[
          ["row", "본문의 행입니다.", "보이는 행마다 1개"],
          ["headerCell", "열 제목입니다.", "열마다 1개"],
          ["cell", "본문의 셀입니다.", "보이는 행의 열마다 1개"],
          ["toggle", "하위 행을 펼치고 접는 버튼입니다.", "하위 행이 있거나 getChildRowsStatus가 상태를 반환한 행마다 1개"],
          ["statusRow", "하위 행의 대기, 실패나 빈 결과를 알리는 행입니다. row와 cell은 붙지 않습니다.", "상태를 표시하는 상위 행마다 1개"],
        ]}
      />
      <StateTable
        label="TreeGrid 상태 속성"
        rows={[
          ["row", "aria-expanded=\"true\"", "하위 행을 펼쳤을 때", "접은 행은 \"false\"이고, 말단 행에는 속성이 없습니다."],
          ["row", "aria-level=\"1\"부터", "항상. 최상위 행이 1입니다.", "없습니다."],
          ["row", "aria-selected=\"true\"", "행을 선택했을 때", "선택하지 않은 행은 \"false\"이고, selectionMode가 none이거나 선택할 수 없는 행에는 속성이 없습니다."],
          ["row", "data-selected=\"true\"", "행을 선택했을 때", "속성이 없습니다."],
          ["headerCell", "aria-sort=\"ascending\" / \"descending\"", "그 열로 정렬했을 때", "정렬하지 않은 sortable 열은 \"none\"이고, 나머지 열에는 속성이 없습니다."],
          ["headerCell, cell", "data-pinned=\"start\"", "stickyFirstColumn을 켠 표의 첫 열. 공간이 모자라 고정을 해제해도 남습니다.", "속성이 없습니다."],
          ["statusRow", "data-status=\"loading\" / \"error\" / \"empty\"", "하위 행을 기다리거나, 실패했거나, 결과가 비었을 때", "행 자체가 없습니다."],
        ]}
      />
    </Section>
    <Section
      id="tree-grid-keyboard"
      numbered={false}
      title="키보드"
      description="정렬할 수 있는 열 제목은 Tab으로 차례로 지납니다. 본문에는 한 셀에만 들어가고 방향키로 보이는 행과 열을 이동합니다. 포커스한 행이 접히거나 검색 결과에서 빠지면 화면에 보이는 가장 가까운 상위 행으로 포커스를 옮깁니다."
    >
      <ReferenceTable
        label="TreeGrid 키보드"
        rows={[
          ["Tab / Shift+Tab", "표", "진입·이탈", "마지막으로 포커스한 셀, 없으면 첫 행의 첫 셀로 들어갑니다. 셀 안에 링크나 재시도 버튼이 있으면 차례로 지난 뒤 표를 벗어납니다."],
          ["↓ / ↑", "셀", "아래·위 행", "같은 열을 유지하며 보이는 행 사이를 이동합니다."],
          ["→", "첫 열", "펼치기·이동", "접힌 행은 펼치고, 펼친 행과 말단 행에서는 다음 열로 이동합니다."],
          ["←", "첫 열", "접기·이동", "펼친 행은 접고, 그 밖의 행에서는 상위 행으로 이동합니다."],
          ["→ / ←", "나머지 열", "다음·이전 열", "같은 행의 옆 셀로 이동합니다."],
          ["Home / End", "셀", "첫·마지막 열", "같은 행의 첫 셀 또는 마지막 셀로 이동합니다."],
          ["Ctrl+Home / Ctrl+End", "셀", "표의 처음·끝", "첫 행의 첫 셀 또는 마지막 행의 마지막 셀로 이동합니다."],
          ["Enter", "첫 열", "펼치기·접기", "하위 행이 있는 행을 펼치거나 접습니다."],
          ["Space", "셀", "펼치기·접기 또는 선택", "선택을 켜면 어느 열에서든 행을 선택하거나 해제합니다. 켜지 않으면 첫 열에서 Enter와 같습니다. 선택을 켰을 때는 Shift+Space도 같습니다."],
          ["Enter / Space", "열 제목", "정렬", "오름차순, 내림차순, 원래 순서로 바꿉니다. 포커스는 열 제목에 남습니다."],
          ["Enter / Space", "실패한 상태 행", "다시 시도", "그 행의 하위 행만 다시 불러옵니다."],
          ["←", "상태 행", "상위 행으로 이동", "하위 행을 펼친 행의 첫 셀로 이동합니다."],
        ]}
      />
    </Section>
  </>;
}
