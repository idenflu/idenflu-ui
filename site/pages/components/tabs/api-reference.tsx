import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function APIReference() {
  return (
    <Section
      id="tabs-api"
      numbered={false}
      title="Tabs API"
      description={"각 탭의 값과 패널 내용을 items에 전달합니다. 닫을 수 있는 탭을 제거할 때는 호출부에서 목록을 갱신합니다. 가로 탭이 넘치면 양 끝에 이동 버튼을, 맨 끝에 전체 탭 버튼을 기본으로 표시합니다. 두 버튼은 showScrollButtons와 showAllTabsButton으로 각각 숨길 수 있습니다. 탭 목록은 표시한 버튼의 폭만큼 양 끝에 여백을 둡니다. 터치 화면에서는 이동 버튼 대신 음영을 표시합니다. 추가한 작업이 없으면 모든 탭이 보일 때 표시하지 않고 공간도 차지하지 않습니다. 세로 탭에는 항상 표시하지 않습니다. menuItems나 onCloseMany로 작업을 추가하면 가로 탭이 모두 보여도 전체 탭 버튼을 표시합니다. 목록에서 고른 탭은 onValueChange로 전달하며 value 제어 규칙은 탭 클릭과 같습니다."}
    >
      <ReferenceTable
        label="Tabs 속성"
        contracts="Tabs"
        rows={[
          ["items", "필수", "TabOption은 패널을 내부에 만듭니다. 외부에 패널을 두려면 ExternalTabOption을 사용하세요. 모든 항목이 외부 패널을 사용하면 탭 목록과 조작 버튼만 렌더링합니다."],
          ["label", "필수", "탭 목록의 접근 가능한 이름입니다."],
          ["value", "undefined", "선택한 탭의 값입니다. null을 전달하면 모든 탭의 선택을 해제하고 첫 번째 활성 탭으로 키보드 진입을 허용합니다."],
          ["defaultValue", "첫 번째 활성 탭 값 또는 빈 문자열", "내부 상태를 사용할 때의 초기 선택값입니다."],
          ["onValueChange", "undefined", "사용자가 탭을 선택하면 새 탭의 value를 전달합니다. 닫기를 요청하거나 items에서 탭을 제거해도 호출하지 않습니다."],
          ["onClose", "undefined", "닫기 버튼이나 Delete 키를 누르면 대상 탭의 value를 전달합니다. 닫기를 확정하면 items에서 탭을 제거하세요. 선택한 탭을 닫고 특정 탭으로 이동하려면 value도 함께 갱신하세요. null 외의 값이 목록에 없거나 비활성 탭을 가리키면 첫 번째 활성 탭을 표시합니다."],
          ["onCloseMany", "undefined", "전체 탭 메뉴에 ‘다른 탭 닫기’와 ‘모두 닫기’를 추가합니다. 실행하면 닫을 탭의 값을 items 순서로 담은 배열과 종류를 한 번 전달하며 onClose는 호출하지 않습니다. closable이 아니거나 비활성인 탭은 제외하고, 닫을 탭이 없으면 항목을 비활성화합니다. value가 null이면 남길 탭이 없으므로 ‘다른 탭 닫기’를 비활성화합니다. 닫기를 확정하면 items와 value를 갱신하세요."],
          ["menuItems", "undefined", "전체 탭 메뉴의 탭 목록 아래에 추가할 작업입니다. 작업이 있으면 가로 탭이 모두 보여도 전체 탭 버튼을 표시합니다. 빈 배열은 생략한 것과 같습니다."],
          ["orientation", "horizontal", "탭 목록의 방향을 정합니다. 가로 탭은 왼쪽·오른쪽, 세로 탭은 위·아래 방향키로 이동합니다."],
          ["size", "md", "탭 버튼의 높이를 sm·md·lg로 정합니다."],
          ["showScrollButtons", "true", "가로 탭이 넘칠 때 이전·다음 이동 버튼을 표시합니다. false이면 버튼과 그 여백을 없앱니다. 방향키와 밀어서 이동하는 동작은 유지합니다. 터치 화면에서는 true여도 버튼 대신 음영을 표시합니다."],
          ["showAllTabsButton", "true", "가로 탭이 넘치거나 menuItems 또는 onCloseMany로 추가한 작업이 있을 때 전체 탭 버튼을 표시합니다. false이면 작업이 있어도 버튼과 그 여백을 없앱니다."],
          ["ref", "undefined", "탭 목록과 패널을 감싼 루트 div를 가리킵니다."],
          ["className", "undefined", "루트에 추가할 클래스입니다."],
          ["classNames", "undefined", "탭 목록, 탭, 패널, 닫기 버튼과 이동 버튼에 클래스를 추가합니다. 키마다 붙는 요소는 아래 표에서 확인하세요."],
          ["id", "undefined", "루트 div의 id입니다. data-*도 루트에 전달합니다. 내부 패널은 탭과 패널의 id를 따로 만듭니다."],
          ...focusProps,
        ]}
      />
      <ReferenceTable
        label="TabOption 속성"
        contracts="TabOption"
        rows={[
          ["value", "필수", "탭 선택과 닫기 요청에 사용하는 고유한 값입니다."],
          ["label / content", "필수", "탭 버튼의 이름과 선택 시 표시할 패널 내용입니다."],
          ["disabled", "false", "탭을 비활성화하고 키보드 탐색에서 건너뜁니다."],
          ["closable", "false", "Tabs의 onClose와 함께 쓰면 탭 닫기 버튼과 Delete 키를 활성화합니다. onCloseMany와 함께 쓰면 일괄 닫기 대상에 포함합니다."],
          ["closeLabel", "탭 레이블 + 탭 닫기 또는 탭 닫기", "닫기 버튼의 접근 가능한 이름을 지정합니다."],
        ]}
      />
      <ReferenceTable
        label="ExternalTabOption 속성"
        contracts="ExternalTabOption"
        rows={[
          ["value / label", "필수", "탭의 고유한 값과 탭 버튼의 이름입니다."],
          ["disabled / closable", "false", "TabOption과 같은 방식으로 비활성화와 닫기를 제어합니다."],
          ["closeLabel", "TabOption과 동일", "닫기 버튼의 접근 가능한 이름입니다."],
          ["tabId", "필수", "탭 버튼의 고유 id입니다. 앱은 외부 패널에 role=tabpanel과 aria-labelledby={tabId}를 지정합니다."],
          ["panelId", "필수", "외부 패널의 id입니다. 탭 버튼의 aria-controls가 이 id를 가리킵니다. 앱이 선택값에 따라 패널 표시와 숨김을 관리합니다. content는 생략하고 나머지 속성은 TabOption과 같습니다."],
        ]}
      />
      <ReferenceTable
        label="TabsMenuItem 속성"
        contracts="TabsMenuItem"
        rows={[
          ["value", "필수", "작업을 구분하는 고유한 값입니다. 탭의 value와 같아도 됩니다."],
          ["label", "필수", "메뉴에 표시할 작업 이름입니다."],
          ["disabled", "false", "작업을 실행할 수 없게 하고 키보드 이동에서 제외합니다."],
          ["onSelect", "필수", "작업을 실행하면 메뉴를 닫고 전체 탭 버튼으로 포커스를 옮긴 다음 현재 선택한 탭의 value를 전달합니다. 선택한 탭이 없으면 null을 전달합니다. 탭 선택은 바꾸지 않습니다."],
        ]}
      />
      <ClassNamesTable
        label="Tabs classNames"
        rows={[
          ["list", "탭 버튼을 담은 목록입니다. 탭이 넘치면 이 영역이 스크롤됩니다.", "1개"],
          ["tab", "탭 버튼입니다.", "탭마다 1개"],
          ["panel", "탭의 내용입니다. 숨긴 내부 패널에도 붙습니다.", "내부 패널마다 1개"],
          ["closeButton", "탭의 닫기 버튼입니다.", "onClose가 있을 때 closable 탭마다 1개"],
          ["scrollButton", "이전·다음 이동 버튼입니다.", "이동 버튼을 표시할 때 2개"],
          ["allTabsButton", "전체 탭 메뉴를 여는 버튼입니다. scrollButton과 함께 헤더 높이에 맞출 수 있습니다.", "전체 탭 버튼을 표시할 때 1개"],
        ]}
      />
      <StateTable
        label="Tabs 상태 속성"
        rows={[
          ["className", "data-orientation=\"horizontal\" 또는 \"vertical\"", "항상 탭 목록의 방향을 표시합니다.", "생략하지 않습니다."],
          ["tab", "aria-selected=\"true\"", "선택한 탭", "선택하지 않은 탭은 \"false\"입니다."],
          ["tab", "aria-keyshortcuts=\"Delete\"", "닫을 수 있는 탭", "속성이 없습니다."],
          ["tab, closeButton", "disabled", "비활성 탭", "속성이 없습니다."],
          ["panel", "hidden", "선택하지 않은 탭의 패널", "속성이 없습니다."],
          ["closeButton", "data-selected=\"true\"", "선택한 탭의 닫기 버튼", "속성이 없습니다."],
          ["closeButton", "data-tab-hover=\"true\"", "탭에 포인터를 올렸을 때", "속성이 없습니다."],
          ["scrollButton", "aria-disabled=\"true\"", "그 방향에 더 볼 탭이 없을 때", "속성이 없습니다."],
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
      description="선택한 탭 하나만 Tab 순서에 둡니다. value가 null이면 첫 번째 활성 탭으로 진입합니다. 방향키로 포커스를 옮기면 그 탭을 바로 선택합니다."
    >
      <ReferenceTable
        label="Tabs 키보드"
        rows={[
          ["Tab / Shift+Tab", "탭 목록", "진입·이동", "선택한 탭으로 들어갑니다. 다음 Tab은 선택한 탭의 패널로 이동하며, 전체 탭 버튼이 있으면 그 전에 버튼을 거칩니다. 방향키로 옮긴 탭은 자동으로 보이므로 이동 버튼은 Tab 순서에 넣지 않습니다. 닫기 버튼도 넣지 않습니다."],
          ["← / →", "가로 탭", "이전·다음 탭", "이전·다음 탭을 선택하고 포커스를 옮깁니다. 끝에서는 반대쪽 끝으로 돌아가고 비활성 탭은 건너뜁니다."],
          ["↑ / ↓", "세로 탭", "이전·다음 탭", "orientation이 vertical일 때 위·아래 방향키로 이동합니다. 끝에서는 반대쪽 끝으로 돌아가고 비활성 탭은 건너뜁니다."],
          ["Home / End", "탭", "처음·마지막 탭", "사용할 수 있는 첫 탭이나 마지막 탭을 선택합니다."],
          ["Delete", "포커스가 있는 closable 탭", "탭 닫기 요청", "onClose로 탭의 value를 전달합니다. 탭을 제거하면 선택된 탭으로 포커스를 옮깁니다. 다른 입력란으로 이동한 경우에는 그곳에 포커스를 유지합니다."],
          ["Enter / Space", "전체 탭 버튼", "메뉴 열기", "가로 탭이 넘치거나 추가한 작업이 있을 때 표시합니다. 메뉴를 열면 현재 탭 항목으로 포커스를 옮깁니다. 현재 탭은 확인 표시와 강조로, 비활성 탭은 흐린 글자로 구분하며 비활성 탭은 고를 수 없습니다."],
          ["↑ / ↓ / Home / End", "전체 탭 메뉴", "항목 이동", "탭과 그 아래의 작업을 차례로 이동합니다. 비활성 항목은 건너뛰고 끝에서는 반대쪽 끝으로 돌아갑니다."],
          ["Enter / Space", "전체 탭 목록 항목", "탭 선택", "목록을 닫고 그 탭을 선택한 뒤 탭으로 포커스를 옮겨 제목이 보이게 합니다. 부모가 선택을 바꾸지 않으면 기존 탭으로 포커스를 옮깁니다."],
          ["Enter / Space", "전체 탭 메뉴의 작업", "작업 실행", "메뉴를 닫고 전체 탭 버튼으로 포커스를 돌려준 뒤 작업을 한 번 실행합니다. 선택한 탭은 바꾸지 않습니다. 일괄 닫기 요청에 따라 탭을 제거하면 선택한 탭으로 포커스를 옮깁니다."],
          ["Escape", "전체 탭 메뉴", "취소", "선택을 바꾸지 않고 메뉴를 닫은 뒤 전체 탭 버튼으로 포커스를 돌려줍니다."],
        ]}
      />
    </Section>
  );
}
