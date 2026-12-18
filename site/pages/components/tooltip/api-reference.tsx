import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="tooltip-api"
      numbered={false}
      title="Tooltip API"
      description={"트리거에 포커스하거나 포인터를 올리면 보조 설명을 표시합니다. 설명은 트리거의 접근 가능한 이름을 보완합니다. Escape는 열린 툴팁을 먼저 닫고, 다음 Escape부터 툴팁을 감싼 Dialog나 팝업을 닫습니다."}
    >
      <ReferenceTable
        label="Tooltip 속성"
        contracts="Tooltip"
        rows={[
          ["content", "필수", "트리거를 설명할 내용을 지정합니다."],
          ["children", "필수", "aria-describedby를 전달할 수 있는 트리거 요소 하나입니다. 키보드로 접근할 수 있는 요소를 사용합니다."],
          ["enterDelay / leaveDelay", "0", "포인터 진입 시 열기와 포인터 또는 포커스 이탈 시 닫기를 지연하는 밀리초입니다. 포커스로 열 때는 즉시 표시합니다."],
          ["ref", "undefined", "트리거를 감싼 span을 가리킵니다."],
          ["open", "undefined", "표시 여부를 외부에서 제어합니다. 생략하면 호버와 포커스에 따라 표시합니다."],
          ["defaultOpen", "false", "open을 생략했을 때의 처음 표시 상태입니다."],
          ["onOpenChange", "undefined", "호버, 포커스, 클릭, Escape로 표시·숨김이 요청되면 다음 상태를 전달합니다."],
          ["placement", "top", "트리거를 기준으로 툴팁을 top·bottom·left·right에 표시합니다. 그쪽 공간이 부족하고 반대쪽이 더 넓으면 반대쪽에 표시합니다."],
        ]}
      />
    </Section>
  );
}
