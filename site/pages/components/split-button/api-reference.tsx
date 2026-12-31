import { ClassNamesTable, StateTable } from "../style-target-tables";
import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="split-button-api"
      numbered={false}
      title="SplitButton API"
      description="기본 작업 버튼과 추가 작업 메뉴 버튼을 한 묶음으로 표시합니다. ref, id, name, value, data-*, type, onClick 같은 버튼 속성은 기본 작업 버튼에 전달합니다."
    >
      <ReferenceTable
        label="SplitButton 속성"
        contracts="SplitButton"
        rows={[
          ["children", "필수", "기본 작업의 이름입니다."],
          ["menu", "필수", "메뉴에 놓을 DropdownMenuItem, DropdownMenuLink, DropdownMenuDivider를 구성합니다. 항목의 disabled, color, icon은 DropdownMenu와 같게 동작합니다."],
          ["onClick", "undefined", "기본 작업 버튼을 누르면 호출합니다. 메뉴 버튼을 누르거나 메뉴 항목을 고를 때는 호출하지 않습니다."],
          ["onSelect", "undefined", "DropdownMenuItem을 고르면 항목의 value를 전달하고 메뉴를 닫습니다. 고른 항목이 기본 작업을 바꾸지는 않습니다. 호출 직후 초점을 메뉴 버튼에 돌려주므로, 여기에서 폼을 제출하면서 검증에 걸린 입력에 초점을 남기려면 queueMicrotask로 제출을 미룹니다."],
          ["type", "'button'", "기본 작업 버튼의 type입니다. submit을 지정해도 메뉴 버튼과 메뉴 항목은 폼을 제출하지 않습니다."],
          ["menuLabel", "'{children} 추가 작업'", "메뉴 버튼의 접근 가능한 이름이며 메뉴의 이름으로도 읽힙니다. children이 문자열이 아니면 기본값은 '추가 작업'이므로, 화면에 SplitButton이 여러 개라면 지정해 구분합니다."],
          ["menuPlacement", "'bottom-end'", "메뉴를 메뉴 버튼의 시작점(bottom-start)·가운데(bottom)·끝점(bottom-end)에 맞춥니다. 아래 공간이 부족하면 위로 엽니다."],
          ["variant", "'default'", "default는 채운 버튼, soft는 옅은 배경, outline은 테두리 버튼입니다. 두 버튼에 함께 적용합니다."],
          ["color", "'primary'", "primary, secondary, danger를 두 버튼에 함께 적용합니다."],
          ["size", "상위 컨트롤 크기, 없으면 'md'", "sm, md, lg의 높이를 두 버튼에 함께 적용합니다. 크기를 지정한 ButtonGroup 안에서는 그룹의 크기를 따릅니다."],
          ["fullWidth", "false", "컨테이너 너비를 채우고 남는 너비를 기본 작업 버튼에 줍니다. 메뉴 버튼의 너비는 그대로입니다."],
          ["loading", "false", "기본 작업 버튼에 스피너를 표시하고 두 버튼을 모두 비활성화합니다. 열린 메뉴는 닫습니다. 처리하는 동안 초점이 있던 버튼으로 돌아갑니다. 그사이 다른 곳으로 초점을 옮기거나 다른 곳을 누르면 돌려놓지 않습니다."],
          ["disabled", "false", "두 버튼을 모두 비활성화합니다. 특정 추가 작업만 막으려면 해당 DropdownMenuItem에 disabled를 지정합니다."],
          ["className", "undefined", "두 버튼을 감싼 role=\"group\" 요소에 클래스를 추가합니다."],
          ["classNames", "undefined", "action, trigger, popup 키로 내부 요소에 클래스를 추가합니다."],
          ["ref", "undefined", "기본 작업 button을 가리킵니다. form.requestSubmit()의 제출 버튼으로도 사용할 수 있습니다."],
        ]}
      />
      <ClassNamesTable
        label="SplitButton classNames"
        rows={[
          ["action", "기본 작업 버튼입니다.", "1개"],
          ["trigger", "추가 작업 메뉴를 여는 버튼입니다.", "1개"],
          ["popup", "role=\"menu\"인 팝업입니다.", "닫힌 상태를 포함해 1개"],
        ]}
      />
      <StateTable
        label="SplitButton 상태 속성"
        rows={[
          ["action", "aria-busy=\"true\"", "loading일 때", "\"false\"이거나 속성이 없습니다."],
          ["action·trigger", "disabled", "disabled 또는 loading일 때", "속성이 없습니다."],
          ["trigger", "aria-expanded=\"true\"", "메뉴가 열려 있을 때", "닫혀 있으면 \"false\"입니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="split-button-keyboard"
      numbered={false}
      title="키보드"
      description="기본 작업 버튼과 메뉴 버튼은 각각 Tab으로 이동합니다."
    >
      <ReferenceTable
        label="SplitButton 키보드"
        rows={[
          ["Tab / Shift+Tab", "두 버튼", "이동", "기본 작업 버튼 다음에 메뉴 버튼으로 이동합니다."],
          ["Enter / Space", "기본 작업 버튼", "실행", "기본 작업을 한 번 실행합니다."],
          ["Enter / Space / ↓ / ↑", "메뉴 버튼", "열기", "메뉴를 열고 첫 항목(↑는 마지막 항목)에 초점을 둡니다."],
          ["↓ / ↑ / Home / End / 첫 글자", "메뉴 항목", "탐색", "사용할 수 있는 항목 사이를 이동합니다."],
          ["Enter / Space", "메뉴 항목", "선택", "onSelect를 호출하고 메뉴를 닫은 뒤 메뉴 버튼으로 초점을 돌려줍니다."],
          ["Escape", "메뉴", "닫기", "아무 작업도 실행하지 않고 메뉴 버튼으로 초점을 돌려줍니다."],
          ["Tab", "메뉴", "닫기·이동", "메뉴를 닫고 다음 요소로 이동합니다."],
        ]}
      />
    </Section>
  );
}
