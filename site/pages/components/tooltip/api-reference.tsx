import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="tooltip-api"
      numbered={false}
      title="Tooltip API"
      description={"트리거에 키보드로 포커스하거나 포인터를 올리면 보조 설명을 표시합니다. 설명은 트리거의 접근 가능한 이름을 보완합니다. Escape는 열린 툴팁을 먼저 닫고, 다음 Escape부터 툴팁을 감싼 Dialog나 팝업을 닫습니다. 클릭이나 Escape로 숨긴 뒤 트리거에 포커스가 남아 있어도 다시 호버하면 enterDelay 후 표시합니다."}
    >
      <ReferenceTable
        label="Tooltip 속성"
        contracts="Tooltip"
        rows={[
          ["content", "필수", "트리거를 설명할 내용을 지정합니다. 트리거의 접근 가능한 설명으로 연결하며, 트리거의 aria-label과 같은 문자열이면 이름과 중복되지 않도록 연결하지 않습니다."],
          ["children", "필수", "aria-describedby를 전달할 수 있는 트리거 요소 하나입니다. 키보드로 접근할 수 있는 요소를 사용합니다."],
          ["enterDelay / leaveDelay", "0", "포인터 진입 시 열기와 포인터 또는 포커스 이탈 시 닫기를 지연하는 밀리초입니다. 포커스로 열 때는 즉시 표시합니다. Escape나 클릭으로 닫을 때는 즉시 숨깁니다."],
          ["id", "undefined", "트리거를 감싼 span의 id입니다. data-* 속성도 같은 요소에 전달합니다. 트리거의 id는 트리거에 직접 지정합니다."],
          ["ref", "undefined", "트리거를 감싼 span을 가리킵니다."],
          ["open", "undefined", "표시 여부를 외부에서 제어합니다. 생략하면 호버와 포커스에 따라 표시합니다."],
          ["defaultOpen", "false", "open을 생략했을 때의 처음 표시 상태입니다."],
          ["onOpenChange", "undefined", "호버, 포커스, 클릭, Escape로 표시·숨김이 요청되면 다음 상태를 전달합니다."],
          ["placement", "top", "트리거를 기준으로 툴팁을 top·bottom·left·right에 표시합니다. 그쪽 공간이 부족하고 반대쪽이 더 넓으면 반대쪽에 표시합니다. 위·아래는 트리거의 가로 중앙, 좌·우는 세로 중앙에 맞추고 화면 가장자리에서는 위치를 보정합니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="tooltip-keyboard"
      numbered={false}
      title="키보드"
      description="툴팁은 포커스를 받지 않습니다. 트리거에 키보드 포커스가 들어오면 enterDelay와 관계없이 바로 표시합니다. Escape로 창을 닫아 포커스가 돌아온 경우도 같습니다. 마우스로 누르거나 창을 닫아 돌아온 포커스에는 표시하지 않습니다."
    >
      <ReferenceTable
        label="Tooltip 키보드"
        rows={[
          ["Tab / Shift+Tab", "트리거", "표시·숨김", "트리거로 이동하면 툴팁을 표시하고, 포커스가 트리거를 벗어나면 leaveDelay 뒤에 숨깁니다. 포인터가 트리거 위에 있으면 유지합니다."],
          ["Enter / Space", "트리거", "실행·숨김", "트리거를 실행하면 툴팁을 숨깁니다. 포커스는 트리거에 남고, 다시 포커스하면 표시합니다."],
          ["Escape", "트리거", "숨김", "열린 툴팁을 먼저 숨깁니다. 툴팁이 닫힌 뒤의 Escape는 툴팁을 감싼 Dialog나 팝업을 닫습니다."],
        ]}
      />
    </Section>
  );
}
