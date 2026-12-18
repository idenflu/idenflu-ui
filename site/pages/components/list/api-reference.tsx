import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="list-api"
      numbered={false}
      title="SelectableList API"
      description={"List와 ListItem은 ul과 li를 렌더링하며 ref도 각 요소를 가리킵니다. SelectableList는 버튼 그룹을 구성하며 선택 상태는 호출부에서 관리합니다."}
    >
      <ReferenceTable
        label="SelectableList 속성"
        contracts="SelectableList"
        rows={[
          ["aria-label / aria-labelledby", "undefined", "선택 버튼 그룹에 이름을 붙입니다."],
          ["children", "undefined", "SelectableListItem 버튼을 배치합니다."],
          ["ref", "undefined", "버튼 그룹 div를 가리킵니다."],
          ["maxHeight", "undefined", "목록의 최대 높이입니다. 숫자는 픽셀이며 넘치면 목록 안에서 스크롤합니다."],
          ["fillHeight", "false", "높이가 정해진 세로 flex 레이아웃에서 남은 높이를 채우고 목록 안에서 스크롤합니다."],
        ]}
      />
      <ReferenceTable
        label="SelectableListItem 속성"
        contracts="SelectableListItem"
        rows={[
          ["aria-pressed", "undefined", "토글 가능한 항목의 선택 상태를 전달합니다."],
          ["onClick", "undefined", "항목을 누르면 호출합니다."],
          ["disabled", "false", "항목 버튼을 비활성화합니다."],
          ["type", "button", "폼 안에서도 기본 동작은 일반 버튼입니다."],
        ]}
      />
    </Section>
  );
}
