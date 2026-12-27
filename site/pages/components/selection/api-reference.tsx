import { ClassNamesTable, StateTable } from "../style-target-tables";
import { Section } from "../../../components/Section";
import { focusProps, labelPositionProps, ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="selection-api"
      numbered={false}
      title="Checkbox / Radio / Switch API"
      description={"Checkbox, Radio, Switch는 네이티브 input을 사용합니다. 같은 name을 사용하는 Radio는 한 그룹으로 선택됩니다. 개별 error 속성은 없으며 필수 여부와 오류는 CheckboxGroup·RadioGroup에 지정합니다."}
    >
      <ReferenceTable
        label="Checkbox / Radio / Switch 속성"
        contracts={["Checkbox", "Radio", "Switch"]}
        rows={[
          ["label", "필수", "입력의 레이블입니다."],
          ["description", "undefined", "입력에 접근성 설명을 연결합니다."],
          ["checked / defaultChecked", "undefined", "제어 상태의 현재 선택 여부 또는 비제어 상태의 초기 선택 여부입니다."],
          ["name / value", "undefined / on", "제출 필드의 이름과 선택 시 제출할 값입니다. CheckboxGroup·RadioGroup이 선택을 관리할 때는 묶음 안에서 항목을 구분하는 고유한 value를 지정합니다."],
          ["onChange", "undefined", "선택 상태가 바뀌면 입력 이벤트를 전달합니다. event.currentTarget.checked로 상태를 읽습니다."],
          ["disabled / required", "false", "조작과 제출을 막거나 네이티브 필수값 검증을 사용합니다."],
          ["readOnly", "false", "클릭과 키로 선택을 바꾸지 못하며 onChange와 묶음의 onValueChange를 호출하지 않습니다. 포커스와 폼 제출은 유지합니다. Checkbox와 Switch는 입력에 aria-readonly를 지정합니다. 라디오 묶음 전체를 읽기 전용으로 만들려면 모든 Radio에 지정합니다."],
          ["ref", "undefined", "실제 input을 가리킵니다."],
          ["size", "상위 컨트롤 크기", "sm·md·lg 크기입니다. 지정하지 않으면 상위 컨트롤 크기를 따릅니다."],
          ["hideLabel", "false", "레이블 글자를 화면에서 숨기고 입력의 접근 가능한 이름으로 유지합니다. 표의 행 선택처럼 주변 문맥이 레이블을 대신할 때 사용합니다."],
          ["className", "undefined", "컨트롤·레이블·설명을 감싼 바깥 요소에 클래스를 추가합니다. 필드와 같은 기준입니다."],
          ["classNames", "undefined", "label은 컨트롤과 레이블 글자를 감싼 label 요소, control은 체크 상자·라디오·스위치 모양을 담은 영역, input은 실제 input, description은 설명에 기본 클래스 뒤로 클래스를 추가합니다."],
        ]}
      />
      <ReferenceTable
        label="Checkbox 속성"
        contracts="Checkbox"
        rows={[
          ["indeterminate", "false", "일부 하위 항목만 선택된 혼합 상태를 표시합니다. checked와 별도로 관리합니다."],
        ]}
      />
      <ClassNamesTable label="Checkbox / Radio / Switch classNames" rows={[
        ["label", "입력과 라벨 글자를 감싼 label입니다.", "1개"],
        ["control", "입력과 선택 표시를 감싼 영역입니다.", "1개"],
        ["input", "실제 입력 요소입니다.", "1개"],
        ["description", "항목 설명입니다.", "표시할 때 1개"],
      ]} />
      <StateTable label="Checkbox / Radio / Switch 상태 속성" rows={[
        ["input", ":checked", "선택한 항목", "선택하지 않으면 일치하지 않습니다."],
        ["input", ":disabled", "항목 또는 묶음이 비활성일 때", "활성 항목은 일치하지 않습니다."],
      ]} />
    </Section>
  );
}

export function GroupAPIReference() {
  return (
    <Section
      id="selection-group-api"
      numbered={false}
      title="CheckboxGroup / RadioGroup API"
      description={"항목을 fieldset으로 묶고 label을 legend로 표시해 묶음의 접근 가능한 이름으로 사용합니다. CheckboxGroup은 Checkbox와 Switch를, RadioGroup은 Radio를 받으며 다른 종류의 항목에는 name·required·선택값을 전달하지 않습니다. value·defaultValue·onValueChange 중 하나를 지정하면 묶음이 항목의 value로 선택 상태를 정하고, 모두 생략하면 항목의 checked·onChange를 그대로 사용합니다. 묶음이 선택을 정할 때는 항목마다 고유한 value가 필요하며, 제목만 제공하고 항목이 각자 상태를 관리하는 묶음에서는 value를 생략할 수 있습니다."}
    >
      <ReferenceTable
        label="CheckboxGroup / RadioGroup 속성"
        contracts={["CheckboxGroup", "RadioGroup"]}
        rows={[
          ["label", "필수", "묶음 제목입니다. legend로 표시하고 aria-labelledby로 묶음의 접근 가능한 이름이 됩니다."],
          ["children", "필수", "묶을 Checkbox·Switch 또는 Radio입니다. 묶음이 선택을 정할 때 value가 없거나 앞 항목과 같은 value를 쓰는 항목은 다른 항목과 함께 선택되지 않도록 묶음 선택에서 제외합니다. 제외한 항목은 각자의 checked·defaultChecked·onChange로 동작하고 선택값에 들어가지 않으며, 묶음이 원인을 콘솔 오류로 한 번 알립니다. 설명 문구는 helperText나 항목의 description을 사용합니다."],
          ["id", "자동 생성", "fieldset의 id입니다. 제목·도움말·오류의 id도 이 값으로 만듭니다. data-*도 fieldset에 전달합니다."],
          ...focusProps,
          ["name", "undefined", "name을 지정하지 않은 항목에 전달할 제출 이름입니다. 항목의 name이 우선합니다. RadioGroup에서 생략하면 방향키 이동을 위해 생성한 이름을 공유하므로, 폼으로 제출할 때는 지정합니다."],
          ["required", "false", "제목 옆에 필수 표시를 추가합니다. RadioGroup은 aria-required와 Radio의 네이티브 required를 적용하고, CheckboxGroup은 현재 언어의 field.required 문구를 묶음 설명으로 연결합니다. 체크박스 묶음의 최소 선택 검증은 앱에서 error로 표시합니다."],
          ["requiredMark", "LocaleProvider의 requiredMark, 없으면 field.required 문구", "required일 때 제목 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다 우선합니다. false·null은 표시와 여백을 없애고 undefined는 공통 설정을 따릅니다. 표시를 바꾸거나 숨겨도 CheckboxGroup의 설명에는 field.required 문구가 남습니다."],
          ["disabled", "false", "fieldset을 비활성화해 모든 항목의 조작과 제출을 막습니다."],
          ["helperText", "undefined", "항목 아래의 도움말입니다. aria-describedby로 묶음에 연결하며, 항목에는 각자의 description만 연결합니다."],
          ["error", "undefined", "항목 아래의 오류 문구입니다. 묶음을 aria-invalid로 표시하고 설명으로 연결하며, 선택하지 않은 항목의 테두리를 오류 색으로 바꿉니다. undefined, null, 불리언 값과 빈 문자열은 오류가 없는 것으로 봅니다."],
          ["aria-invalid", "undefined", "error 문구 없이 묶음을 오류 상태로 표시합니다. 오류 문구를 다른 곳에 둘 때 aria-describedby와 함께 사용합니다."],
          ["aria-describedby", "undefined", "묶음 설명으로 함께 연결할 외부 요소 ID입니다. helperText·error보다 앞에 연결합니다."],
          ["orientation", "vertical", "vertical은 항목을 세로로 쌓습니다. horizontal은 한 줄에 놓고 줄이 모자라면 다음 줄로 넘기며, 한 줄보다 긴 라벨은 항목 안에서 줄바꿈합니다."],
          ["size", "상위 컨트롤 크기", "항목의 sm·md·lg 크기와 클릭 영역 높이입니다. 클릭 영역은 같은 크기의 입력 필드와 높이가 같습니다. 항목의 size가 우선합니다."],
          ["hideLabel", "false", "제목을 화면에서 숨기고 묶음의 접근 가능한 이름으로 유지합니다. 숨긴 제목에는 필수 표시를 그리지 않습니다."],
          ...labelPositionProps,
          ["className", "undefined", "제목·항목·문구를 감싼 fieldset에 클래스를 추가합니다."],
          ["classNames", "undefined", "label은 제목, helperText는 도움말, error는 오류 문구에 기본 클래스 뒤로 클래스를 추가합니다."],
          ["ref", "undefined", "fieldset 요소를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="CheckboxGroup 선택값"
        contracts="CheckboxGroup"
        rows={[
          ["value / defaultValue", "undefined", "선택한 항목의 value 목록입니다. value는 제어 상태, defaultValue는 비제어 상태의 처음 목록이며 폼을 초기화하면 처음 목록으로 돌아갑니다."],
          ["onValueChange", "undefined", "항목을 선택하거나 해제하면 새 value 목록을 전달합니다. 목록은 선택한 순서를 따릅니다."],
        ]}
      />
      <ReferenceTable
        label="RadioGroup 선택값"
        contracts="RadioGroup"
        rows={[
          ["value / defaultValue", "undefined", "선택한 Radio의 value입니다. null은 선택하지 않은 상태입니다. 폼을 초기화하면 defaultValue로 돌아갑니다."],
          ["onValueChange", "undefined", "다른 Radio를 선택하면 그 value를 전달합니다."],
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
          ["방향키", "Radio 그룹", "이동·선택", "같은 name의 이전·다음 Radio로 이동하며 선택합니다. 비활성 Radio는 건너뜁니다. RadioGroup은 안의 Radio에 같은 name을 전달합니다."],
        ]}
      />
    </Section>
  );
}
