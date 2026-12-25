import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function TreeGridAPIReference() {
  return <>
    <Section
      id="tree-grid-api"
      numbered={false}
      title="TreeGrid API"
      description="행과 자식 관계, 펼친 행의 ID를 전달합니다."
    >
      <ReferenceTable
        label="TreeGrid 속성"
        contracts="TreeGrid<T>"
        rows={[
          ["label", "필수", "표(role=\"treegrid\")의 접근 가능한 이름입니다."],
          ["columns", "필수", "표시할 열입니다. 첫 열에 계층과 펼침 버튼을 표시하고 행의 이름으로 사용합니다."],
          ["rows", "필수", "최상위 행입니다."],
          ["getRowId", "필수", "행의 고유 ID를 반환합니다. 모든 단계를 통틀어 고유하고 데이터를 갱신해도 같아야 합니다."],
          ["getChildRows", "필수", "바로 아래 행을 반환합니다. undefined, null, 빈 배열이면 펼침 버튼이 없는 말단 행입니다."],
          ["expanded / defaultExpanded", "undefined / []", "앱이 관리하는 펼친 행의 ID 목록 또는 처음 펼칠 행의 ID 목록입니다."],
          ["onExpandedChange", "undefined", "사용자가 행을 펼치거나 접으면 펼친 행의 전체 ID 목록을 전달합니다. 접힌 상위 행 안에 있거나 지금 데이터에 없는 행의 ID도 유지합니다. 데이터만 바뀌면 호출하지 않습니다."],
          ["emptyMessage", "dataGrid.empty 문구", "행이 없을 때 표시할 내용입니다."],
          ["size", "md", "셀의 위아래 여백으로 행 높이를 정합니다."],
          ["showColumnDividers", "false", "본문의 열 사이에 세로 구분선을 표시합니다."],
          ["id", "undefined", "바깥 스크롤 영역의 id입니다. data-*도 같은 요소에 전달합니다."],
          ["className", "undefined", "바깥 스크롤 영역에 추가할 클래스입니다."],
          ["classNames", "undefined", "행, 열 제목, 셀과 펼침 버튼에 클래스를 추가합니다."],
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
        ]}
      />
      <ClassNamesTable
        label="TreeGrid classNames"
        rows={[
          ["row", "본문의 행입니다.", "보이는 행마다 1개"],
          ["headerCell", "열 제목입니다.", "열마다 1개"],
          ["cell", "본문의 셀입니다.", "보이는 행의 열마다 1개"],
          ["toggle", "하위 행을 펼치고 접는 버튼입니다.", "하위 행이 있는 행마다 1개"],
        ]}
      />
      <StateTable
        label="TreeGrid 상태 속성"
        rows={[
          ["row", "aria-expanded=\"true\"", "하위 행을 펼쳤을 때", "접은 행은 \"false\"이고, 말단 행에는 속성이 없습니다."],
          ["row", "aria-level=\"1\"부터", "항상. 최상위 행이 1입니다.", "없습니다."],
        ]}
      />
    </Section>
    <Section
      id="tree-grid-keyboard"
      numbered={false}
      title="키보드"
      description="Tab으로는 한 셀에만 들어가고 방향키로 보이는 행과 열을 이동합니다. 포커스한 행이 접히면 화면에 보이는 가장 가까운 상위 행으로 포커스를 옮깁니다."
    >
      <ReferenceTable
        label="TreeGrid 키보드"
        rows={[
          ["Tab / Shift+Tab", "표", "진입·이탈", "마지막으로 포커스한 셀, 없으면 첫 행의 첫 셀로 들어갑니다. 셀 안에 링크나 버튼이 있으면 차례로 지난 뒤 표를 벗어납니다."],
          ["↓ / ↑", "셀", "아래·위 행", "같은 열을 유지하며 보이는 행 사이를 이동합니다."],
          ["→", "첫 열", "펼치기·이동", "접힌 행은 펼치고, 펼친 행과 말단 행에서는 다음 열로 이동합니다."],
          ["←", "첫 열", "접기·이동", "펼친 행은 접고, 그 밖의 행에서는 상위 행으로 이동합니다."],
          ["→ / ←", "나머지 열", "다음·이전 열", "같은 행의 옆 셀로 이동합니다."],
          ["Home / End", "셀", "첫·마지막 열", "같은 행의 첫 셀 또는 마지막 셀로 이동합니다."],
          ["Ctrl+Home / Ctrl+End", "셀", "표의 처음·끝", "첫 행의 첫 셀 또는 마지막 행의 마지막 셀로 이동합니다."],
          ["Enter / Space", "첫 열", "펼치기·접기", "하위 행이 있는 행을 펼치거나 접습니다."],
        ]}
      />
    </Section>
  </>;
}
