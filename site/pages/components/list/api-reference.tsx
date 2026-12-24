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
          ["aria-pressed", "undefined", "여러 항목을 켜고 끄는 목록에서 선택 상태를 전달합니다. 선택한 항목은 aria-current와 같은 배경과 왼쪽 선으로 표시합니다. 항목 하나만 고르는 목록에는 aria-current를 사용합니다."],
          ["onClick", "undefined", "항목을 누르면 호출합니다."],
          ["disabled", "false", "항목 버튼을 비활성화합니다."],
          ["type", "button", "폼 안에서도 기본 동작은 일반 버튼입니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="list-keyboard"
      numbered={false}
      title="키보드"
      description="List와 SelectableList는 별도 키 처리를 추가하지 않고 네이티브 button과 스크롤 동작을 사용합니다."
    >
      <ReferenceTable
        label="List 키보드"
        rows={[
          ["Tab / Shift+Tab", "SelectableListItem", "이동", "다음·이전 항목 버튼으로 이동합니다. 비활성 항목은 건너뜁니다. 목록 안에서 스크롤해야 하는 항목은 포커스할 때 보이는 위치로 이동합니다."],
          ["Enter / Space", "SelectableListItem", "실행", "onClick을 호출합니다. 현재 선택은 호출부에서 aria-current로 표시합니다."],
          ["Tab", "높이를 제한한 List", "포커스", "maxHeight나 fillHeight를 지정하면 목록이 Tab 순서에 들어가 키보드로 스크롤할 수 있습니다."],
          ["↑ / ↓ · PageUp / PageDown · Home / End", "높이를 제한한 List", "스크롤", "포커스한 목록을 브라우저 기본 동작으로 스크롤합니다."],
        ]}
      />
    </Section>
  );
}
