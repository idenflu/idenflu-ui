import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="drawer-api"
      numbered={false}
      title="Drawer API"
      description={"DrawerTitle, DrawerContent, DrawerActions로 패널을 구성합니다. 열기와 닫기는 open으로 제어하거나 defaultOpen으로 패널에 맡깁니다. 제목과 설명, 닫기 버튼은 header로 묶습니다. DrawerContent와 DrawerActions는 div로 렌더링하며 HTML 속성과 ref를 전달합니다. 본문 스크롤 이벤트는 DrawerContent의 onScroll에서 받습니다. DialogTitle, DialogContent, DialogActions도 함께 사용할 수 있습니다."}
    >
      <ReferenceTable
        label="Drawer 속성"
        contracts="Drawer"
        rows={[
          ["open", "undefined", "열림 상태를 외부에서 제어합니다. 생략하면 Drawer가 상태를 직접 관리합니다."],
          ["defaultOpen", "false", "open을 생략했을 때의 처음 열림 상태입니다."],
          ["onOpenChange", "undefined", "Escape, 배경 클릭, method=\"dialog\" 폼 제출로 닫기가 요청되면 false를 전달합니다. open을 지정했다면 호출부에서 갱신합니다. open을 true로 유지하면 패널과 입력값, 포커스가 그대로 남습니다."],
          ["modal", "true", "모달로 열어 배경 조작을 제한하고 포커스를 패널 안에 유지합니다."],
          ["closeOnBackdrop", "true", "모달 배경을 눌렀을 때 닫기를 요청합니다. false여도 Escape를 사용할 수 있습니다. 편집·확인 흐름에서는 false로 두고 닫기 버튼을 제공하며, 미저장 변경이나 처리 상태는 onOpenChange에서 확인합니다."],
          ["initialFocusRef", "undefined", "열릴 때 포커스를 받을 패널 내부 요소를 지정합니다."],
          ["aria-labelledby / aria-describedby", "DrawerTitle ID / undefined", "제목과 보조 설명 요소의 ID를 직접 연결합니다. 생략하면 패널 안의 DrawerTitle을 이름으로 연결하며, aria-labelledby나 aria-label을 지정하면 그 값이 우선합니다."],
          ["side", "right", "패널이 열리는 가장자리입니다. right·left·top·bottom. 논리 방향이 아닌 물리적 화면 가장자리이며, 열릴 때는 이 가장자리에서 안쪽으로 짧게 미끄러지며 나타나고, 닫힐 때는 같은 쪽으로 사라집니다."],
          ["size", "md", "좌우 패널은 너비, 위아래 패널은 높이입니다. sm(320px)·md(480px)·lg(640px)·full 또는 픽셀 숫자입니다. --drawer-size는 Drawer의 style로 패널에 직접 지정하며, 상위 요소에 지정한 값은 적용되지 않습니다."],
          ["motion", "true", "패널과 배경을 여닫을 때 모션을 적용합니다. false이거나 기기에서 동작 줄이기를 켜면 바로 여닫습니다. 닫는 모션은 Chrome·Edge에서만 보이며, 열린 창을 렌더링에서 제거하면 보이지 않습니다."],
          ["variant", "default", "divided는 머리글 아래와 동작 영역 위에 구분선을 둡니다."],
          ["ref", "undefined", "실제 dialog 요소를 가리킵니다. 열고 닫기는 open 또는 defaultOpen으로 정합니다."],
        ]}
      />
      <ReferenceTable
        label="DrawerTitle 속성"
        contracts="DrawerTitle"
        rows={[
          ["as", "h2", "제목의 HTML 계층을 지정합니다."],
          ["id", "자동 ID", "Drawer의 aria-labelledby에 연결할 제목 ID입니다. 생략하면 자동으로 만듭니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="drawer-keyboard"
      numbered={false}
      title="키보드"
      description="Drawer는 Dialog와 같은 모달 동작을 사용합니다. 열린 동안 포커스가 패널 안에서 순환하고, 닫거나 열린 채 렌더링에서 제거하면 열기 전 포커스가 있던 요소로 돌아갑니다. Popover나 DropdownMenu 안에서 열었고 그 팝업이 닫혔다면 팝업을 연 버튼으로 돌아갑니다. 마우스나 터치로 여닫을 때는 옮긴 포커스에 테두리를 표시하지 않습니다."
    >
      <ReferenceTable
        label="Drawer 키보드"
        rows={[
          ["Tab / Shift+Tab", "패널 안", "이동", "포커스할 수 있는 다음·이전 요소로 이동합니다. 마지막 요소 다음에는 첫 요소로, 첫 요소 이전에는 마지막 요소로 돌아갑니다."],
          ["Enter", "다른 폼 안에 둔 패널의 입력란", "제출", "패널에 자체 폼이 없으면 그 안의 첫 type=\"submit\" 버튼을 누릅니다. 그런 버튼이 없으면 바깥 폼을 제출하지 않습니다. 패널만 감싼 폼은 브라우저의 기본 제출을 따릅니다."],
          ["Escape", "패널 안", "닫기", "onOpenChange에 false를 전달합니다. closeOnBackdrop이 false여도 사용할 수 있습니다. 패널 안에서 연 Dialog·달력·메뉴가 있으면 가장 위의 것부터 닫습니다."],
        ]}
      />
    </Section>
  );
}
