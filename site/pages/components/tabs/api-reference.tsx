import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="tabs-api"
      numbered={false}
      title="Tabs API"
      description={"각 탭의 값과 패널 내용을 items에 전달합니다. 닫기 요청을 받으면 호출부에서 목록을 갱신합니다. 확인을 받은 뒤 제거하거나 제거하지 않을 수 있으며, 탭이 items에서 빠질 때까지 선택·패널·포커스를 유지합니다. 가로 탭이 넘치면 목록 끝에 전체 탭 버튼을 기본으로 표시합니다. 버튼은 탭 목록 밖의 형제 요소(.idsTabs-allTabs)이며, 탭 목록은 버튼 폭만큼 끝 여백을 둡니다. 세로 탭이나 모든 탭이 보일 때는 표시하지 않고 공간도 차지하지 않습니다. 목록에서 고른 탭은 onValueChange로 전달하며 value 제어 규칙은 탭 클릭과 같습니다."}
    >
      <ReferenceTable
        label="Tabs 속성"
        contracts="Tabs"
        rows={[
          ["items", "필수", "탭과 패널을 구성합니다."],
          ["label", "필수", "탭 목록의 접근 가능한 이름입니다."],
          ["value", "undefined", "외부에서 제어할 때 현재 선택된 탭의 값입니다."],
          ["defaultValue", "첫 번째 활성 탭 값 또는 빈 문자열", "내부 상태를 사용할 때의 초기 선택값입니다."],
          ["onValueChange", "undefined", "선택이 바뀌면 새 탭의 value를 전달합니다. 닫기를 요청한 선택 탭이 items에서 빠지면 새로 선택할 인접 탭의 value를 한 번 전달합니다. 부모가 이미 유효한 새 value를 지정했다면 다시 호출하지 않습니다. 닫기 요청만으로도 호출하지 않습니다."],
          ["onClose", "undefined", "닫기 버튼이나 Delete 키로 닫기를 요청하면 그 탭의 value를 전달합니다. 호출부가 items에서 바로 또는 나중에 제거하며, 제거하지 않으면 탭을 그대로 유지합니다."],
          ["orientation", "horizontal", "탭 목록의 방향을 정합니다. 가로 탭은 왼쪽·오른쪽, 세로 탭은 위·아래 방향키로 이동합니다."],
          ["size", "md", "탭 버튼의 높이를 sm·md·lg로 정합니다."],
          ["ref", "undefined", "탭 목록과 패널을 감싼 루트 div를 가리킵니다."],
          ["className", "undefined", "루트에 추가할 클래스입니다."],
        ]}
      />
      <ReferenceTable
        label="TabOption 속성"
        contracts="TabOption"
        rows={[
          ["value", "필수", "탭 선택과 닫기 요청에 사용하는 고유한 값입니다."],
          ["label / content", "필수", "탭 버튼의 이름과 선택 시 표시할 패널 내용입니다."],
          ["disabled", "false", "탭을 비활성화하고 키보드 탐색에서 건너뜁니다."],
          ["closable", "false", "Tabs의 onClose와 함께 사용해 탭 닫기 버튼과 Delete 키를 활성화합니다."],
          ["closeLabel", "탭 레이블 + 탭 닫기 또는 탭 닫기", "닫기 버튼의 접근 가능한 이름을 지정합니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="tabs-keyboard"
      numbered={false}
      title="키보드"
      description="탭 목록은 선택한 탭 하나만 Tab 순서에 둡니다. 방향키로 포커스를 옮기면 그 탭을 바로 선택합니다."
    >
      <ReferenceTable
        label="Tabs 키보드"
        rows={[
          ["Tab / Shift+Tab", "탭 목록", "진입·이동", "선택한 탭으로 들어갑니다. 다음 Tab은 선택한 탭의 패널로 이동하며, 가로 탭이 넘치면 그 전에 전체 탭 버튼을 거칩니다. 닫기 버튼은 Tab 순서에 넣지 않습니다."],
          ["← / →", "가로 탭", "이전·다음 탭", "이전·다음 탭을 선택하고 포커스를 옮깁니다. 끝에서는 반대쪽 끝으로 돌아가고 비활성 탭은 건너뜁니다."],
          ["↑ / ↓", "세로 탭", "이전·다음 탭", "orientation이 vertical일 때 위·아래 방향키로 이동합니다. 끝에서는 반대쪽 끝으로 돌아가고 비활성 탭은 건너뜁니다."],
          ["Home / End", "탭", "처음·마지막 탭", "사용할 수 있는 첫 탭이나 마지막 탭을 선택합니다."],
          ["Delete", "포커스가 있는 closable 탭", "탭 닫기 요청", "onClose가 있을 때 탭의 value를 전달합니다. 선택한 탭이 items에서 빠지면 앞쪽의 활성 탭을, 없으면 뒤쪽의 활성 탭을 선택합니다. 포커스가 탭 목록에 있거나 탭과 함께 사라졌으면 선택한 탭으로 옮기고, 다른 입력에 있으면 그대로 둡니다."],
          ["Enter / Space", "전체 탭 버튼", "목록 열기", "가로 탭이 넘칠 때만 표시합니다. 목록을 열면 현재 탭 항목으로 포커스를 옮깁니다. 현재 탭은 확인 표시와 강조로, 비활성 탭은 흐린 글자로 구분하며 비활성 탭은 고를 수 없습니다."],
          ["↑ / ↓ / Home / End", "전체 탭 목록", "항목 이동", "이전·다음·처음·마지막 항목으로 이동합니다. 비활성 탭은 건너뛰고 끝에서는 반대쪽 끝으로 돌아갑니다."],
          ["Enter / Space", "전체 탭 목록 항목", "탭 선택", "목록을 닫고 그 탭을 선택한 뒤 탭으로 포커스를 옮겨 제목이 보이게 합니다. 부모가 선택을 바꾸지 않으면 기존 탭으로 포커스를 옮깁니다."],
          ["Escape", "전체 탭 목록", "취소", "선택을 바꾸지 않고 목록을 닫은 뒤 전체 탭 버튼으로 포커스를 돌려줍니다."],
        ]}
      />
    </Section>
  );
}
