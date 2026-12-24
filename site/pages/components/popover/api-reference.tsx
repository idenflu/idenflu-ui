import { ClassNamesTable, StateTable } from "../style-target-tables";
import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="popover-api"
      numbered={false}
      title="Popover API"
      description={"버튼에서 보조 내용이나 폼 컨트롤을 비모달 대화 상자로 엽니다. Escape, 바깥쪽 클릭, 또는 포커스가 트리거와 팝오버 밖으로 나가면 닫힙니다."}
    >
      <ReferenceTable
        label="Popover 속성"
        contracts="Popover"
        rows={[
          ["trigger", "필수", "클릭 이벤트와 ref를 전달할 수 있는 버튼 요소를 지정합니다. aria-haspopup=\"dialog\", aria-expanded, aria-controls를 추가합니다. 커스텀 컴포넌트는 전달받은 props와 ref를 실제 button에 전달하며, 아이콘만 있는 트리거에는 접근 가능한 이름을 지정합니다."],
          ["children", "필수", "팝오버 안에 표시할 내용을 구성합니다."],
          ["label", "undefined", "팝오버의 접근 가능한 이름입니다. 생략하면 트리거의 이름을 aria-labelledby로 연결합니다."],
          ["open", "undefined", "열림 상태를 외부에서 제어합니다. 생략하면 Popover가 상태를 직접 관리합니다."],
          ["defaultOpen", "false", "open을 생략했을 때의 처음 열림 상태입니다."],
          ["onOpenChange", "undefined", "트리거, Escape, 바깥 클릭, 포커스 이탈로 열기·닫기가 요청되면 다음 상태를 전달합니다."],
          ["id", "undefined", "트리거와 내용을 감싼 루트 div의 id입니다. data-* 속성도 같은 요소에 전달합니다."],
          ["classNames", "undefined", "popup은 내용을 담은 팝업에 클래스를 추가합니다. 너비와 안쪽 여백을 바꿀 때 사용합니다. 닫혀 있는 동안에도 요소는 남고 hidden으로 숨깁니다."],
          ["ref", "undefined", "트리거와 내용을 감싼 루트 div를 가리킵니다."],
          ["placement", "bottom-start", "트리거 아래에서 팝업을 시작점(bottom-start)·가운데(bottom)·끝점(bottom-end)에 맞춥니다. 아래 공간이 부족하면 위로 열고, 위아래 모두 부족하면 더 넓은 쪽에 맞춰 안에서 스크롤합니다."],
        ]}
      />
      <ClassNamesTable label="Popover classNames" rows={[
        ["popup", 'role="dialog"인 팝업입니다.', "닫힌 상태를 포함해 1개"],
      ]} />
      <StateTable label="Popover 상태 속성" rows={[
        ["popup", "hidden", "닫혀 있을 때", "열려 있으면 속성이 없습니다."],
      ]} />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="popover-keyboard"
      numbered={false}
      title="키보드"
      description="팝오버를 열어도 포커스는 트리거에 남고, Tab으로 팝오버 내용에 들어갑니다."
    >
      <ReferenceTable
        label="Popover 키보드"
        rows={[
          ["Enter / Space", "트리거", "열기·닫기", "팝오버를 열거나 닫습니다."],
          ["Tab / Shift+Tab", "트리거·팝오버 내용", "이동·닫기", "트리거와 팝오버 내용 사이를 이동합니다. 포커스가 둘 다 벗어나면 닫힙니다. 팝오버 내용이 포털로 띄운 요소로 이동할 때는 열린 상태를 유지합니다."],
          ["Escape", "트리거·팝오버 내용", "닫기", "가장 위의 팝업부터 닫고 트리거로 포커스를 돌려줍니다. 내부 입력이 Escape를 처리하면 팝오버는 유지됩니다."],
        ]}
      />
    </Section>
  );
}
