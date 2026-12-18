import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="selection-api"
      numbered={false}
      title="Checkbox / Radio / Switch API"
      description={"Checkbox, Radio, Switch는 네이티브 input을 사용합니다. 같은 name을 사용하는 Radio는 한 그룹으로 선택됩니다."}
    >
      <ReferenceTable
        label="Checkbox / Radio / Switch 속성"
        contracts={["Checkbox", "Radio", "Switch"]}
        rows={[
          ["label", "필수", "입력의 레이블입니다."],
          ["description", "undefined", "입력에 접근성 설명을 연결합니다."],
          ["checked / defaultChecked", "undefined", "제어 상태의 현재 선택 여부 또는 비제어 상태의 초기 선택 여부입니다."],
          ["name / value", "undefined / on", "제출 필드의 이름과 선택 시 제출할 값입니다."],
          ["onChange", "undefined", "선택 상태가 바뀌면 입력 이벤트를 전달합니다. event.currentTarget.checked로 상태를 읽습니다."],
          ["disabled / required", "false", "조작과 제출을 막거나 네이티브 필수값 검증을 사용합니다."],
          ["ref", "undefined", "실제 input을 가리킵니다."],
          ["size", "상위 컨트롤 크기", "sm·md·lg 크기입니다. 지정하지 않으면 상위 컨트롤 크기를 따릅니다."],
          ["containerClassName", "undefined", "라벨과 설명을 감싸는 바깥 요소에 추가할 클래스입니다. className은 입력 요소에 붙습니다."],
        ]}
      />
      <ReferenceTable
        label="Checkbox 속성"
        contracts="Checkbox"
        rows={[
          ["indeterminate", "false", "일부 하위 항목만 선택된 혼합 상태를 표시합니다. checked와 별도로 관리합니다."],
        ]}
      />
    </Section>
  );
}
