import { CodeBlock } from "@idenflu/idf-ui-react";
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
          ["onOpenChange", "undefined", "Escape, 배경 클릭, method=\"dialog\" 폼 제출로 닫기가 요청되면 false를 전달합니다. open을 지정했다면 호출부에서 갱신합니다. open을 true로 유지하면 창과 입력값, 포커스가 그대로 남습니다."],
          ["modal", "true", "모달로 열어 배경 조작과 스크롤을 막고 포커스를 대화상자 안에 유지합니다. 모드는 열 때 정해지며 열린 동안 바꾼 값은 다시 열 때 적용합니다. false는 배경 조작·스크롤·Tab 이동을 허용하고 aria-modal=\"false\"를 제공하며, Escape로 닫을 때는 안쪽 팝업을 먼저 닫습니다. 비모달 창도 화면 가운데에 열립니다. 다른 곳에 두려면 className이나 style로 top 또는 bottom을 지정합니다."],
          ["closeOnBackdrop", "false", "모달 배경을 눌렀을 때 닫기를 요청합니다."],
          ["initialFocusRef", "undefined", "열릴 때 포커스를 받을 내부 요소를 지정합니다. 생략하면 브라우저의 기본 포커스를 사용합니다."],
          ["aria-labelledby / aria-describedby", "DialogTitle ID / undefined", "제목과 보조 설명 요소의 ID를 직접 연결합니다. aria-labelledby나 aria-label을 지정하면 DialogTitle 자동 연결보다 우선합니다."],
          ["size", "undefined", "sm(360px)·md(640px)·lg(800px) 또는 픽셀 숫자로 너비를 정합니다. 지정하지 않으면 내용 너비를 따릅니다."],
          ["motion", "true", "창과 배경을 여닫을 때 모션을 적용합니다. false이거나 기기에서 동작 줄이기를 켜면 바로 여닫습니다. 닫는 모션은 Chrome·Edge에서만 보이며, 열린 창을 렌더링에서 제거하면 보이지 않습니다."],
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
      <ReferenceTable
        label="ConfirmDialog 속성"
        contracts="ConfirmDialog"
        rows={[
          ["open", "필수", "열림 상태입니다. 앱이 요청 결과에 따라 바꿉니다."],
          ["onOpenChange", "필수", "취소 버튼, Escape, 배경 클릭으로 취소하면 false를 전달합니다. pending 동안에는 호출하지 않습니다."],
          ["title", "필수", "창의 제목이자 접근 가능한 이름입니다."],
          ["onConfirm", "필수", "확인할 때 호출합니다. Promise를 반환하면 처리 중에 다시 호출하지 않습니다. 진행 표시와 닫기 방지는 pending으로 제어합니다."],
          ["description", "undefined", "작업의 대상과 결과를 설명하고 창의 설명으로 연결합니다."],
          ["confirmLabel", "dialog.confirm 문구", "확인 버튼의 문구입니다."],
          ["cancelLabel", "dialog.cancel 문구", "취소 버튼의 문구입니다."],
          ["retryLabel", "dialog.retry 문구", "error가 있을 때 확인 버튼에 표시합니다."],
          ["pendingLabel", "dialog.pending 문구", "pending 동안 보조 기술에 알립니다. 화면에는 확인 버튼의 진행 표시를 보여 줍니다."],
          ["destructive", "false", "확인 버튼을 위험 색으로 표시하고 취소에 처음 포커스를 둡니다. 창은 alertdialog로 알립니다."],
          ["pending", "false", "확인 버튼에 진행 상태를 표시하고 취소와 닫기 동작을 막습니다."],
          ["error", "undefined", "실패한 이유를 창 안에 알림으로 표시합니다."],
          ["size", "'sm'", "창의 너비입니다. Dialog의 size와 같습니다."],
          ["closeOnBackdrop", "false", "모달 배경을 눌러 취소할 수 있게 합니다."],
          ["motion", "true", "여닫는 모션입니다."],
          ["variant", "'default'", "divided는 구분선을 표시합니다."],
          ["aria-describedby", "undefined", "description과 함께 창의 설명으로 연결할 요소의 ID입니다."],
          ["className", "undefined", "dialog 요소에 클래스를 추가합니다."],
          ["ref", "undefined", "실제 dialog 요소를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="Dialog 구성 요소"
        rows={[
          ["header", "HTML 요소", "—", "제목 옆에 설명이나 닫기 버튼을 둘 때 Dialog의 직접 자식인 header에 DialogTitle과 함께 배치합니다."],
          ["data-dialog-close", "header 안의 닫기 버튼", "—", "\"true\"로 지정한 ghost 버튼을 중립 보조색으로 표시하고 제목 첫 줄 가운데에 맞춥니다. 닫기 동작은 onClick에서 처리합니다. Drawer에도 같습니다."],
          ["DialogContent", "div", "—", "직접 자식으로 두면 높이 제한을 넘을 때 본문만 스크롤하고 제목과 하단 버튼은 제자리에 둡니다. 스크롤 이벤트는 onScroll에서 받습니다. DialogContent가 없으면 창 전체가 스크롤됩니다. 링크나 입력이 없는 긴 본문에는 tabIndex={0}과 접근 가능한 이름을 지정합니다."],
          ["DialogActions", "div", "—", "하단 버튼 영역입니다. 본문의 폼을 제출할 때는 버튼의 form 속성을 폼의 id에 연결합니다."],
          ["form", "HTML 요소", "—", "창 안의 폼은 창 밖의 폼과 따로 제출하고 초기화합니다. 자체 폼이 없는 창을 다른 폼 안에 두면 창 안의 입력도 바깥 폼의 값과 검사에 포함되고, 창 안의 type=\"submit\" 버튼은 바깥 폼을 제출합니다. HTML은 폼 안의 폼을 허용하지 않아 React가 경고하고 서버에서 렌더링한 화면에서는 안쪽 폼이 빠지므로, 자체 폼이 있는 창은 바깥 폼 밖에 둡니다."],
          ["--ids-scroll-lock-left / --ids-scroll-lock-right", "CSS 변수", "—", "모달이 열리면 문서 루트와 본문의 스크롤을 잠그고, 스크롤바가 사라져 늘어난 폭을 루트 좌우 패딩으로 보정하며 이 변수에 기록합니다. 배경의 고정 요소는 left·right에 var(--ids-scroll-lock-left, 0px)·var(--ids-scroll-lock-right, 0px)를 더해 위치를 유지합니다. 마지막 모달이 닫히거나 제거되면 인라인 스타일과 스크롤 위치를 복원합니다. Drawer에도 적용됩니다."],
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
      description="모달로 열면 배경을 조작할 수 없고, 포커스가 대화상자 안에서 순환합니다. 닫거나 열린 채 렌더링에서 제거하면 열기 전 포커스가 있던 요소로 돌아갑니다. Popover나 DropdownMenu 안에서 열었고 그 팝업이 닫혔다면 팝업을 연 버튼으로 돌아갑니다. 마우스나 터치로 여닫을 때는 옮긴 포커스에 테두리를 표시하지 않습니다."
    >
      <ReferenceTable
        label="Dialog 키보드"
        rows={[
          ["Tab / Shift+Tab", "대화상자 안", "이동", "포커스할 수 있는 다음·이전 요소로 이동합니다. 모달에서는 마지막 요소 다음에 첫 요소로, 첫 요소 이전에 마지막 요소로 돌아갑니다. 같은 name의 라디오 그룹은 한 번에 지나갑니다."],
          ["Escape", "대화상자 안", "닫기", "onOpenChange에 false를 전달합니다. 툴팁이나 팝업이 위에 열려 있으면 가장 위의 것부터 닫습니다. IME 조합 중에는 닫지 않습니다."],
          ["Enter", "method=\"dialog\" 폼", "제출·닫기", "입력란의 Enter나 제출 버튼으로 폼을 제출하면 대화상자를 닫고 onOpenChange에 false를 전달합니다."],
          ["Enter", "다른 폼 안에 둔 대화상자의 입력란", "제출", "대화상자에 자체 폼이 없으면 그 안의 첫 type=\"submit\" 버튼을 누릅니다. 그런 버튼이 없으면 바깥 폼을 제출하지 않습니다. 대화상자만 감싼 폼은 브라우저의 기본 제출을 따릅니다."],
        ]}
      />
    </Section>
  );
}

const sizeCss = `/* 설정 화면의 크기 없는 Dialog 너비 */
.settingsPage {
  --ids-dialog-size: 560px;
}

/* 오른쪽 아래에 두는 비모달 Dialog */
.help-dialog {
  inset: auto 24px 24px auto;
  margin: 0;
}`;

export function StyleReference() {
  return (
    <Section
      id="dialog-styles"
      numbered={false}
      title="스타일"
      description="Dialog의 className이나 상위 요소에 지정합니다."
    >
      <ReferenceTable
        label="Dialog 스타일"
        rows={[
          ["--ids-dialog-size", "CSS 변수", "fit-content", "size를 지정하지 않은 Dialog의 너비입니다. 기본값은 내용 너비입니다. 숫자나 sm·md·lg를 지정하면 size가 이 변수보다 우선합니다. 숫자 size는 그 안에서 연 다른 Dialog에 전해지지 않습니다."],
          ["--ids-dialog-shadow", "CSS 변수", "--ids-shadow-dialog", "Dialog 그림자입니다."],
        ]}
      />
      <CodeBlock code={sizeCss} language="css" copy aria-label="Dialog 너비와 위치 CSS 코드" />
      <p className="site-caption">modal=&#123;false&#125;로 연 Dialog도 화면 가운데에 표시합니다. 다른 위치에 두려면 top이나 bottom을 지정하세요. 이때 세로 가운데 정렬은 적용하지 않습니다.</p>
    </Section>
  );
}
