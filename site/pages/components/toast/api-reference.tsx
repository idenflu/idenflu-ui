import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="toast-api"
      numbered={false}
      title="Toast API"
      description={"Toast의 표시와 표시 기간은 호출부에서 관리합니다. 닫기 버튼은 onClose를 전달할 때 나타납니다. 여러 알림의 순서·중복·자동 닫힘은 ToastProvider와 useToast로 관리할 수 있습니다."}
    >
      <ReferenceTable
        label="Toast 속성"
        contracts="Toast"
        rows={[
          ["children", "undefined", "사용자에게 전달할 알림 메시지입니다."],
          ["severity", "info", "danger를 지정하면 기본 접근성 역할이 alert로 바뀌고, 그 외 상태는 status를 사용합니다."],
          ["action", "undefined", "되돌리기나 자세히 보기 등의 동작을 배치합니다. 기본적으로 메시지 옆에, 화면 너비 600px 이하에서는 메시지 아래에 표시합니다."],
          ["onClose", "undefined", "전달하면 닫기 버튼을 표시하고, 누르면 호출합니다. 호출부에서 알림을 제거합니다."],
          ["closeLabel", "LocaleProvider의 toast.dismiss · '알림 닫기'", "닫기 버튼의 접근 가능한 이름입니다. 이 속성이 LocaleProvider 문구보다 우선합니다."],
          ["role", "severity에 따라 alert 또는 status", "메시지의 우선순위에 맞는 역할을 명시할 수 있습니다."],
          ["ref", "undefined", "알림 루트 div를 가리킵니다."],
          ["variant", "default", "default는 왼쪽 표시선, fill은 배경 전체에 상태 색을 씁니다. fill은 글자, 닫기 버튼, ghost 동작 버튼의 색도 함께 맞춥니다."],
          ["icon", "상태 아이콘", "기본 상태 아이콘 대신 표시할 아이콘입니다. null을 지정하면 아이콘을 숨깁니다. 기본 아이콘은 info·success·warning·danger에 각각 info·check-circle·warning·x-circle입니다. 아이콘은 장식으로 처리하므로 의미는 메시지와 알림 역할로 전달합니다."],
        ]}
      />
      <ReferenceTable
        label="Toast 스타일 토큰"
        rows={[
          ["--ids-toast-on-info / --ids-toast-on-success / --ids-toast-on-warning / --ids-toast-on-danger", "CSS 변수", "--ids-text-on-color", "fill 배경 위의 글자·아이콘·닫기 버튼·ghost 동작 버튼 색입니다. 상태 색을 직접 바꿀 때 배경과 대비가 맞도록 함께 지정합니다."],
        ]}
      />
      <ReferenceTable
        label="ToastProvider 속성"
        contracts="ToastProvider"
        rows={[
          ["children", "undefined", "useToast를 호출할 앱 영역입니다. 알림 영역은 children 뒤에 렌더링되어 Tab 순서상 해당 영역 다음에 옵니다. 모달 Dialog나 Drawer가 열려 있으면 가장 위의 모달 안으로 옮겨 표시합니다."],
          ["max", "3", "동시에 표시할 알림 수입니다. 넘치는 알림은 유실되지 않고 표시한 순서대로 대기했다가 앞의 알림이 닫히면 나타납니다."],
          ["duration", "5000", "자동으로 닫히기까지의 밀리초입니다. null이면 자동으로 닫지 않습니다. 영역에 마우스를 올리거나 포커스가 있는 동안에는 남은 시간이 멈춥니다."],
          ["label", "LocaleProvider의 toast.region · '알림'", "알림이 있을 때 region 랜드마크의 이름입니다. 영역에는 aria-live를 두지 않고 각 알림의 status·alert 역할로 한 번만 낭독합니다."],
          ["className", "undefined", "알림 영역에 클래스를 추가합니다. 여기서 지정한 위치는 알림 영역이 모달로 옮겨져도 유지됩니다. DialogActions나 DrawerActions의 버튼을 가릴 때만 버튼 위로 올라갑니다."],
        ]}
      />
      <ReferenceTable
        label="useToast 반환값"
        contracts="ToastController"
        rows={[
          ["show", "—", "알림을 표시하고 id를 반환합니다. 표시 중이거나 대기 중인 id를 다시 쓰면 새 알림을 추가하지 않고 그 알림을 교체합니다. id를 생략하면 겹치지 않는 id를 만듭니다."],
          ["update", "—", "id로 알림의 일부 옵션을 바꾸고 자동 닫힘 시간을 처음부터 다시 셉니다. 없는 id는 무시합니다."],
          ["dismiss", "—", "id의 알림을, id를 생략하면 모든 알림을 닫습니다. 이미 닫힌 알림을 다시 닫아도 onClose는 한 번만 호출됩니다."],
        ]}
      />
      <ReferenceTable
        label="ToastOptions"
        contracts="ToastOptions"
        rows={[
          ["id", "자동 생성", "같은 알림을 갱신하거나 닫을 때 사용합니다. 연속 요청의 결과를 하나로 묶으려면 같은 id를 지정하세요."],
          ["message", "필수", "알림 메시지입니다."],
          ["severity / variant / icon", "'info' / 'default' / 상태 아이콘", "Toast 속성과 같습니다. danger는 alert, 그 외는 status 역할입니다."],
          ["action", "undefined", "재시도·실행 취소 등의 동작입니다. 동작에 포커스가 있는 동안에는 자동으로 닫히지 않습니다."],
          ["duration", "ToastProvider의 duration", "이 알림만의 자동 닫힘 시간입니다. null이면 닫을 때까지 유지합니다. 조치가 필요한 오류, 또는 다시 시도·실행 취소를 이 알림에서만 할 수 있을 때 사용하세요."],
          ["closable", "true", "false이면 닫기 버튼을 숨깁니다. 자동 닫힘이나 동작으로 닫히도록 하세요."],
          ["onClose", "undefined", "사용자, 시간 만료, dismiss 중 어떤 방법으로든 닫힐 때 한 번 호출됩니다."],
        ]}
      />
      <p className="site-caption">
        알림은 표시될 때 포커스를 가져가지 않습니다. 알림 안의 버튼에 포커스가 있는 상태에서 그 알림이 닫히거나 동작이 사라지면, 알림 영역에 들어오기 전 포커스가 있던 요소로 돌아갑니다.
        닫기 버튼과 영역 이름의 언어는 DatePicker 문서의 LocaleProvider로 바꿉니다.
      </p>
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="toast-keyboard"
      numbered={false}
      title="키보드"
      description="알림은 표시될 때 포커스를 가져가지 않습니다. 알림 안의 버튼은 Tab 순서에 포함됩니다."
    >
      <ReferenceTable
        label="Toast 키보드"
        rows={[
          ["Tab / Shift+Tab", "알림의 버튼", "이동", "action으로 둔 버튼과 닫기 버튼으로 이동합니다. ToastProvider의 알림 영역은 children 뒤에 렌더링되어 앱 영역 다음 순서에 옵니다. 모달이 열려 있으면 모달의 마지막 요소 다음에 오고, 이어서 모달의 처음으로 돌아갑니다."],
          ["Enter / Space", "동작·닫기 버튼", "실행", "action 버튼을 실행하거나 onClose를 호출합니다. 단독 Toast는 닫힌 뒤 호출부에서 포커스를 옮길 위치를 정합니다."],
          ["포커스 이동", "ToastProvider 알림", "자동 닫힘 멈춤", "알림 영역에 포커스가 있는 동안에는 자동으로 닫히지 않습니다. 포커스가 있던 알림이 닫히면 알림 영역에 들어오기 전 요소로 포커스를 돌려줍니다."],
          ["Escape", "모달 위의 ToastProvider 알림", "모달로 복귀", "모달을 닫지 않고, 알림 영역에 들어오기 전 요소로 포커스를 돌려줍니다. 알림은 그대로 있으며 한 번 더 누르면 모달이 닫힙니다."],
        ]}
      />
    </Section>
  );
}
