import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="dialog-api"
      numbered={false}
      title="Dialog API"
      description={"Dialog 안의 DialogTitle은 자동으로 Dialog의 aria-labelledby에 연결됩니다. DialogContent에 본문을, DialogActions에 닫기·확인 등의 버튼을 배치합니다."}
    >
      <ReferenceTable
        label="Dialog 속성"
        contracts="Dialog"
        rows={[
          ["open", "undefined", "열림 상태를 외부에서 제어합니다. 생략하면 Dialog가 상태를 직접 관리합니다."],
          ["defaultOpen", "false", "open을 생략했을 때의 처음 열림 상태입니다."],
          ["onOpenChange", "undefined", "Escape, 배경 클릭, method=\"dialog\" 폼 제출로 닫기가 요청되면 false를 전달합니다. open을 지정했다면 호출부에서 갱신합니다."],
          ["modal", "true", "모달로 열어 배경 조작을 제한하고 포커스를 대화상자 안에 유지합니다."],
          ["closeOnBackdrop", "false", "모달 배경을 눌렀을 때 닫기를 요청합니다."],
          ["initialFocusRef", "undefined", "열릴 때 포커스를 받을 내부 요소를 지정합니다."],
          ["aria-labelledby / aria-describedby", "DialogTitle ID / undefined", "제목과 보조 설명 요소의 ID를 직접 연결합니다. aria-labelledby나 aria-label을 지정하면 DialogTitle 자동 연결보다 우선합니다."],
          ["size", "undefined", "sm(360px)·md(640px)·lg(800px) 또는 픽셀 숫자로 너비를 정합니다. 지정하지 않으면 내용 너비를 따릅니다."],
          ["variant", "default", "divided는 머리글 아래와 동작 영역 위에 구분선을 둡니다."],
          ["ref", "undefined", "실제 dialog 요소를 가리킵니다. 열고 닫기는 open 또는 defaultOpen으로 정합니다."],
        ]}
      />
      <ReferenceTable
        label="DialogTitle 속성"
        contracts="DialogTitle"
        rows={[
          ["as", "h2", "제목의 HTML 계층을 지정합니다."],
          ["id", "자동 ID", "Dialog의 aria-labelledby에 연결할 제목 ID입니다. 생략하면 자동으로 만듭니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="dialog-keyboard"
      numbered={false}
      title="키보드"
      description="모달로 열면 배경을 조작할 수 없고, 포커스가 대화상자 안에서 순환합니다. 닫으면 열기 전 포커스가 있던 요소로 돌아갑니다."
    >
      <ReferenceTable
        label="Dialog 키보드"
        rows={[
          ["Tab / Shift+Tab", "대화상자 안", "이동", "포커스할 수 있는 다음·이전 요소로 이동합니다. 모달에서는 마지막 요소 다음에 첫 요소로, 첫 요소 이전에 마지막 요소로 돌아갑니다. 같은 name의 라디오 그룹은 한 번에 지나갑니다."],
          ["Escape", "대화상자 안", "닫기", "onOpenChange에 false를 전달합니다. 툴팁이나 팝업이 위에 열려 있으면 가장 위의 것부터 닫습니다. IME 조합 중에는 닫지 않습니다."],
          ["Enter", "method=\"dialog\" 폼", "제출·닫기", "입력란의 Enter나 제출 버튼으로 폼을 제출하면 대화상자를 닫고 onOpenChange에 false를 전달합니다."],
        ]}
      />
    </Section>
  );
}
