import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="selection-api"
      numbered={false}
      title="Checkbox / Radio / Switch API"
      description={"Checkbox, Radio, Switch는 네이티브 input을 사용합니다. 같은 name을 사용하는 Radio는 한 그룹으로 선택됩니다. 개별 error 속성은 없으며 오류는 묶음을 감싼 fieldset 단위로 표시합니다."}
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
          ["hideLabel", "false", "레이블 글자를 화면에서 숨기고 입력의 접근 가능한 이름으로 유지합니다. 표의 행 선택처럼 주변 문맥이 레이블을 대신할 때 사용합니다."],
          ["className", "undefined", "컨트롤·레이블·설명을 감싼 바깥 요소(.idsSelection)에 클래스를 추가합니다. 필드와 같은 기준입니다."],
          ["classNames", "undefined", "label은 컨트롤과 레이블 글자를 감싼 label 요소, input은 실제 input, description은 설명에 기본 클래스 뒤로 클래스를 추가합니다."],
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

export function KeyboardReference() {
  return (
    <Section
      id="selection-keyboard"
      numbered={false}
      title="키보드"
      description="Checkbox, Radio, Switch는 네이티브 input의 키보드 동작을 그대로 사용합니다. 라벨을 눌러도 같은 입력을 조작합니다."
    >
      <ReferenceTable
        label="Checkbox / Radio / Switch 키보드"
        rows={[
          ["Tab / Shift+Tab", "입력", "이동", "다음·이전 컨트롤로 이동합니다. 같은 name의 Radio 그룹은 한 번에 지나가며, 선택한 Radio에 포커스합니다. 비활성 입력은 건너뜁니다."],
          ["Space", "입력", "전환·선택", "Checkbox와 Switch는 선택 상태를 바꾸고 onChange를 호출합니다. Radio는 포커스한 항목을 선택합니다. Switch는 role=\"switch\"인 체크박스 입력입니다."],
          ["방향키", "Radio 그룹", "이동·선택", "같은 name의 이전·다음 Radio로 이동하며 선택합니다. 비활성 Radio는 건너뜁니다."],
        ]}
      />
    </Section>
  );
}
