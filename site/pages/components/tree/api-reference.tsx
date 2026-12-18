import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="tree-api"
      numbered={false}
      title="Tree API"
      description={"하위 항목이 있는 노드는 펼침 상태를, 잎 노드는 선택 상태를 가집니다. 두 상태는 독립적으로 제어할 수 있습니다."}
    >
      <ReferenceTable
        label="Tree 속성"
        contracts="Tree"
        rows={[
          ["items", "필수", "계층을 구성할 노드 목록입니다."],
          ["label", "필수", "탐색 그룹의 접근 가능한 이름입니다."],
          ["value / defaultValue", "undefined / null", "제어 상태의 선택값 또는 비제어 상태의 초기 선택값입니다. null은 선택 없음입니다."],
          ["onValueChange", "undefined", "버튼이나 링크 항목을 기본 클릭 또는 키보드로 실행하면 노드의 value를 전달합니다. 링크를 새 탭에서 여는 조작은 현재 선택을 바꾸지 않습니다."],
          ["expanded / defaultExpanded", "undefined / []", "제어 상태에서 열린 노드 또는 비제어 상태에서 처음 열어둘 노드의 값 목록입니다."],
          ["onExpandedChange", "undefined", "노드를 열거나 닫으면 열린 노드의 새 값 목록을 전달합니다."],
          ["variant", "tree", "category를 지정하면 하위 노드가 있는 최상위 항목을 접을 수 있는 노드 대신 그룹 제목으로 표시합니다."],
          ["name", "undefined", "선택값을 폼으로 제출할 때 숨은 입력의 이름입니다."],
          ["showSelectedBackground", "true", "현재 잎 노드의 행 전체에 선택 배경을 표시합니다. false는 배경만 끄고 왼쪽 선, 글자색, aria-current와 포커스 표시를 유지합니다. 펼친 그룹에는 선택 배경이 생기지 않습니다."],
          ["className", "undefined", "루트에 추가할 클래스입니다."],
        ]}
      />
      <ReferenceTable
        label="TreeNode 속성"
        contracts="TreeNode"
        rows={[
          ["value", "필수", "선택과 펼침 상태에 사용하는 고유한 값입니다."],
          ["label", "필수", "노드에 표시할 내용입니다."],
          ["children", "undefined", "하위 노드 목록입니다."],
          ["href", "undefined", "잎 노드의 이동 주소입니다. 링크로 렌더링하며 현재 항목에는 aria-current=page를 적용합니다."],
          ["disabled", "false", "잎 노드 선택 또는 접을 수 있는 노드의 열기·닫기를 막습니다."],
        ]}
      />
    </Section>
  );
}
