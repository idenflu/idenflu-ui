import { ClassNamesTable, StateTable } from "../style-target-tables";
import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="dropdown-menu-api"
      numbered={false}
      title="DropdownMenu API"
      description={"실행할 동작은 DropdownMenuItem으로, 다른 화면으로 이동하는 항목은 DropdownMenuLink로 배치합니다. 항목을 구분할 때 DropdownMenuDivider를 사용합니다. 삭제처럼 위험한 항목은 일반 작업과 구분선으로 나눕니다. 메뉴의 열림 상태는 내부에서 관리하며, open과 onOpenChange로 외부에서 제어할 수도 있습니다."}
    >
      <ReferenceTable
        label="DropdownMenu 속성"
        contracts="DropdownMenu"
        rows={[
          ["trigger", "필수", "클릭·키보드 이벤트와 ref를 전달할 수 있는 버튼 요소를 지정합니다. 커스텀 컴포넌트는 전달받은 props와 ref를 실제 button에 전달해야 합니다."],
          ["children", "필수", "메뉴 항목, 링크와 구분선을 배치합니다."],
          ["label", "undefined", "메뉴의 접근 가능한 이름을 지정합니다. 생략하면 트리거의 이름을 메뉴 이름으로 연결합니다."],
          ["onSelect", "undefined", "DropdownMenuItem을 실행하면 항목의 value를 전달하고 메뉴를 닫습니다. DropdownMenuLink를 누를 때는 호출하지 않습니다."],
          ["id", "undefined", "트리거와 메뉴를 감싼 루트 div의 id입니다. data-* 속성도 같은 요소에 전달합니다."],
          ["classNames", "undefined", "popup은 항목을 담은 메뉴 팝업에 클래스를 추가합니다. 닫혀 있는 동안에도 요소는 남고 hidden으로 숨깁니다."],
          ["ref", "undefined", "트리거와 메뉴를 감싼 루트 div를 가리킵니다."],
          ["placement", "bottom-start", "트리거 아래에서 메뉴를 시작점(bottom-start)·가운데(bottom)·끝점(bottom-end)에 맞춥니다. 아래 공간이 부족하면 위로 열고, 위아래 모두 부족하면 더 넓은 쪽에 맞춰 안에서 스크롤합니다."],
          ["size", "md", "메뉴 항목 높이를 sm·md·lg로 정합니다. 기본 최소 높이는 32·36·40px, 상하 패딩은 4·8·12px이며 트리거 크기는 트리거에서 지정합니다."],
          ["open", "undefined", "열림 상태를 외부에서 제어합니다. 생략하면 메뉴가 상태를 직접 관리합니다."],
          ["defaultOpen", "false", "open을 생략했을 때의 처음 열림 상태입니다."],
          ["onOpenChange", "undefined", "트리거, 항목 실행, Escape, 바깥 클릭, 포커스 이탈로 열기·닫기가 요청되면 다음 상태를 전달합니다."],
        ]}
      />
      <ReferenceTable
        label="DropdownMenuItem 속성"
        contracts="DropdownMenuItem"
        rows={[
          ["value", "필수", "선택 시 onSelect에 전달할 식별자입니다."],
          ["children", "필수", "메뉴 항목의 레이블입니다."],
          ["disabled", "false", "항목 실행을 막고 메뉴의 키보드 탐색 대상에서 제외합니다."],
          ["id", "undefined", "메뉴 항목 button의 id입니다. data-* 속성도 같은 요소에 전달합니다."],
          ["className", "undefined", "메뉴 항목 button에 클래스를 추가합니다."],
          ["ref", "undefined", "메뉴 항목 button을 가리킵니다."],
          ["color", "default", "danger는 삭제처럼 되돌리기 어려운 동작의 텍스트와 아이콘을 위험 색으로 표시합니다."],
          ["icon", "undefined", "항목 앞에 표시할 아이콘입니다. 장식용이며 보조 기술에서 숨깁니다."],
        ]}
      />
      <ReferenceTable
        label="DropdownMenuLink 속성"
        contracts="DropdownMenuLink"
        rows={[
          ["children", "undefined", "이동할 곳의 이름입니다."],
          ["href", "undefined", "이동할 주소입니다. render를 쓸 때는 라우터 링크에 주소를 지정합니다."],
          ["render", "undefined", "앱의 라우터가 제공하는 링크 요소입니다. 이 요소는 전달받은 className, 이벤트와 ref를 실제 a 요소에 연결해야 합니다."],
          ["icon", "undefined", "이름 앞에 표시할 아이콘입니다. 장식용이며 보조 기술에서 숨깁니다."],
          ["target", "undefined", "_blank를 지정하면 새 탭에서 엽니다. 새 탭에서 열린다는 것을 이름으로 알립니다."],
          ["onClick", "undefined", "링크를 누를 때 호출합니다. 이동을 취소해도 메뉴는 닫힙니다."],
          ["ref", "undefined", "메뉴 항목 a를 가리킵니다."],
        ]}
      />
      <ClassNamesTable label="DropdownMenu classNames" rows={[
        ["popup", 'role="menu"인 팝업입니다.', "닫힌 상태를 포함해 1개"],
      ]} />
      <StateTable label="DropdownMenu 상태 속성" rows={[
        ["popup", "hidden", "닫혀 있을 때", "열려 있으면 속성이 없습니다."],
      ]} />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="dropdown-menu-keyboard"
      numbered={false}
      title="키보드"
      description="포인터로 열면 트리거에 포커스가 남고, 키보드로 열면 메뉴 항목으로 포커스가 이동합니다."
    >
      <ReferenceTable
        label="DropdownMenu 키보드"
        rows={[
          ["Enter / Space / ↓", "트리거", "열기", "메뉴를 열고 첫 번째 활성 항목에 포커스합니다. 열린 메뉴의 트리거에서 Enter·Space는 메뉴를 닫고, ↓는 첫 번째 활성 항목으로 이동합니다."],
          ["↑", "트리거", "열기", "메뉴를 열고 마지막 활성 항목에 포커스합니다. 열린 메뉴의 트리거에서는 마지막 활성 항목으로 이동합니다."],
          ["↓ / ↑ / Home / End", "메뉴 항목", "이동", "비활성 항목과 구분선을 건너뛰며 다음·이전·처음·마지막 항목으로 이동합니다. 끝에서는 반대쪽 끝으로 돌아갑니다."],
          ["문자 입력", "메뉴 항목", "이동", "입력한 문자로 시작하는 다음 활성 항목으로 이동합니다. 0.5초 안에 이어 입력하면 단어로 찾고, 같은 문자를 반복하면 그 문자로 시작하는 항목을 차례로 이동합니다. 아이콘과 띄어쓰기는 비교하지 않습니다. 한글은 ㅎ, ㅏ, ㄴ처럼 누른 순서대로 비교하며, 자판이 영문이어도 같은 글쇠의 한글 이름을 찾습니다."],
          ["Enter / Space", "메뉴 항목", "실행", "onSelect에 value를 전달하고 메뉴를 닫은 뒤 트리거로 포커스를 돌려줍니다. DropdownMenuLink에서는 링크를 열고 메뉴를 닫습니다."],
          ["Escape / Tab", "메뉴 항목", "닫기", "Escape는 메뉴를 닫고 트리거로 포커스를 돌려줍니다. Tab으로 메뉴 밖으로 이동해도 메뉴가 닫힙니다."],
        ]}
      />
    </Section>
  );
}
