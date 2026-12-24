import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function APIReference() {
  return (
    <>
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
            ["label", "필수", "트리(role=\"tree\")의 접근 가능한 이름입니다."],
            ["value / defaultValue", "undefined / null", "제어 상태의 선택값 또는 비제어 상태의 초기 선택값입니다. null은 선택 없음입니다."],
            ["onValueChange", "undefined", "잎 항목이나 링크 항목을 기본 클릭 또는 Enter·Space로 실행하면 노드의 value를 전달합니다. 방향키로 포커스만 옮기면 호출하지 않습니다. 링크를 새 탭에서 여는 조작은 현재 선택을 바꾸지 않습니다."],
            ["expanded / defaultExpanded", "undefined / []", "제어 상태에서 열린 노드 또는 비제어 상태에서 처음 열어둘 노드의 값 목록입니다."],
            ["onExpandedChange", "undefined", "노드를 열거나 닫으면 열린 노드의 새 값 목록을 전달합니다. 현재 항목이 바뀌어 expandToCurrent가 그룹을 펼칠 때도 호출합니다."],
            ["expandToCurrent", "false", "처음 표시할 때와 현재 항목이 바뀔 때 그 항목의 상위 그룹을 펼칩니다. 다른 그룹의 상태는 유지하고, 사용자가 접은 그룹은 현재 항목이 다시 바뀔 때까지 접어 둡니다. expanded를 직접 제어하면 onExpandedChange로 펼칠 목록만 전달하므로 앱이 목록을 반영해야 합니다."],
            ["variant", "tree", "category를 지정하면 하위 노드가 있는 최상위 항목을 접을 수 있는 노드 대신 그룹 제목으로 표시합니다."],
            ["name", "undefined", "선택값을 폼으로 제출할 때 숨은 입력의 이름입니다."],
            ["showSelectedBackground", "true", "현재 잎 노드의 행 전체에 선택 배경을 표시합니다. false는 배경만 끄고 왼쪽 선, 글자색, aria-current와 포커스 표시를 유지합니다. 펼친 그룹에는 선택 배경이 생기지 않습니다."],
            ["size", "md", "항목의 높이를 sm·md·lg로 정합니다."],
            ["className", "undefined", "루트에 추가할 클래스입니다."],
            ["classNames", "undefined", "그룹과 항목, 분류 제목에 클래스를 추가합니다. 키마다 붙는 요소는 아래 표에서 확인하세요."],
            ["id", "undefined", "트리 루트 div의 id입니다. data-*도 루트에 전달합니다."],
            ["ref", "undefined", "트리 루트 div를 가리킵니다."],
            ...focusProps,
          ]}
        />
        <ReferenceTable
          label="TreeNode 속성"
          contracts="TreeNode"
          rows={[
            ["value", "필수", "선택과 펼침 상태에 사용하는 고유한 값입니다."],
            ["label", "필수", "노드에 표시할 내용입니다."],
            ["children", "undefined", "하위 노드 목록입니다. 접을 수 있는 노드는 aria-expanded를 가진 treeitem으로 렌더링하고, 하위 목록(role=\"group\")을 aria-owns로 연결합니다."],
            ["href", "undefined", "잎 노드의 이동 주소입니다. treeitem 역할의 링크로 렌더링하며 현재 항목에는 aria-current=page를 적용합니다. href가 없는 잎 노드의 현재 항목에는 aria-current=true를 적용합니다."],
            ["disabled", "false", "잎 노드 선택 또는 접을 수 있는 노드의 열기·닫기를 막습니다. aria-disabled로 알리며 방향키 포커스는 받을 수 있습니다."],
          ]}
        />
        <ClassNamesTable
          label="Tree classNames"
          rows={[
            ["branch", "그룹 제목과 하위 목록을 묶은 요소입니다.", "하위 항목이 있는 노드마다 1개"],
            ["summary", "그룹을 펼치고 접는 줄입니다.", "하위 항목이 있는 노드마다 1개"],
            ["label", "summary 안의 이름입니다.", "하위 항목이 있는 노드마다 1개"],
            ["children", "그룹의 하위 목록입니다. 단계가 깊어지면 안에 다시 놓입니다.", "하위 항목이 있는 노드마다 1개"],
            ["item", "하위 항목이 없는 항목이나 링크입니다.", "잎 노드마다 1개"],
            ["categoryGroup", "분류 제목과 항목을 묶은 요소입니다.", "variant가 category일 때 분류마다 1개"],
            ["categoryLabel", "분류 제목입니다.", "variant가 category일 때 분류마다 1개"],
          ]}
        />
        <StateTable
          label="Tree 상태 속성"
          rows={[
            ["summary", "aria-expanded=\"true\"", "그룹을 펼쳤을 때", "접은 그룹은 \"false\"입니다."],
            ["children", "hidden", "그룹을 접었을 때", "속성이 없습니다."],
            ["item", "aria-current=\"page\" 또는 \"true\"", "현재 항목. href가 있으면 page, 없으면 true입니다.", "속성이 없습니다."],
            ["summary, item", "aria-disabled=\"true\"", "비활성 노드", "속성이 없습니다."],
          ]}
        />
      </Section>
      <Section
        id="tree-keyboard"
        numbered={false}
        title="키보드"
        description="WAI-ARIA tree 패턴을 따릅니다. 트리 전체가 하나의 Tab 정지점이고, 방향키는 화면에 보이는 항목 사이를 이동합니다."
      >
        <ReferenceTable
          label="Tree 키보드"
          rows={[
            ["Tab / Shift+Tab", "트리", "진입·이탈", "마지막으로 포커스한 항목, 없으면 현재 항목, 없으면 첫 항목으로 들어갑니다. 다음 Tab은 트리를 벗어납니다."],
            ["↓ / ↑", "보이는 항목", "다음·이전", "펼친 그룹의 하위 항목을 포함해 보이는 순서대로 이동합니다. 비활성 항목에도 포커스는 이동합니다."],
            ["→", "그룹", "펼치기·이동", "닫힌 그룹은 펼치고, 펼친 그룹에서는 첫 하위 항목으로 이동합니다."],
            ["←", "그룹·하위 항목", "접기·이동", "펼친 그룹은 접고, 그 밖의 항목에서는 상위 그룹으로 이동합니다."],
            ["Home / End", "보이는 항목", "처음·마지막", "보이는 첫 항목 또는 마지막 항목으로 이동합니다."],
            ["Enter / Space", "항목", "실행", "그룹은 펼치거나 접고, 잎 항목은 선택합니다. 링크 항목은 주소로 이동합니다. 비활성 항목은 반응하지 않습니다."],
            ["*", "그룹", "같은 단계 펼치기", "포커스한 항목과 같은 단계의 닫힌 그룹을 모두 펼칩니다."],
            ["문자 입력", "보이는 항목", "이름으로 이동", "입력한 문자로 시작하는 다음 항목으로 이동합니다. 0.5초 안에 이어 입력하면 단어로 찾고, 같은 문자를 반복하면 그 문자로 시작하는 항목을 차례로 이동합니다. 한글은 ㅎ, ㅏ, ㄴ처럼 누른 순서대로 비교하며, 자판이 영문이어도 같은 글쇠의 한글 이름을 찾습니다."],
          ]}
        />
      </Section>
    </>
  );
}
