import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="popover-api"
      numbered={false}
      title="Popover API"
      description={"버튼에서 보조 내용이나 폼 컨트롤을 엽니다. Escape 또는 바깥쪽 클릭으로 닫을 수 있습니다."}
    >
      <ReferenceTable
        label="Popover 속성"
        contracts="Popover"
        rows={[
          ["trigger", "필수", "클릭 이벤트와 ref를 전달할 수 있는 버튼 요소를 지정합니다."],
          ["children", "필수", "팝오버 안에 표시할 내용을 구성합니다."],
          ["label", "undefined", "팝오버 영역의 접근 가능한 이름입니다."],
          ["open", "undefined", "외부 상태로 열림을 제어합니다."],
          ["defaultOpen", "false", "외부에서 열림 상태를 제어하지 않을 때 초기값입니다."],
          ["onOpenChange", "undefined", "열기·닫기 요청이 발생하면 다음 상태를 전달합니다."],
          ["align", "start", "트리거를 기준으로 팝업을 start·center·end에 맞춥니다."],
        ]}
      />
    </Section>
  );
}
