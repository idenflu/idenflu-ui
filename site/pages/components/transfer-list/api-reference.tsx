import { Section } from "../../../components/Section";
import { focusProps, ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function APIReference() {
  return (
    <Section
      id="transfer-list-api"
      numbered={false}
      title="TransferList API"
      description="두 목록과 버튼을 fieldset으로 묶습니다. value를 지정하면 앱이 값을 관리하고, 생략하면 defaultValue에서 시작해 TransferList가 관리합니다. 체크, 검색어와 되돌리기 기록은 항상 TransferList가 관리합니다."
    >
      <ReferenceTable
        label="TransferList 속성"
        contracts="TransferList"
        rows={[
          ["items", "필수", "고를 수 있는 모든 항목입니다. 이미 고른 항목도 포함하며, 왼쪽 목록은 이 배열의 순서를 따릅니다."],
          ["label", "필수", "두 목록을 묶는 제목입니다. 묶음의 접근 가능한 이름으로도 사용합니다."],
          ["hideLabel", "false", "제목을 화면에서 숨기고 접근 가능한 이름은 유지합니다. 필수 표시도 숨깁니다."],
          ["value", "undefined", "고른 항목의 value 목록입니다. 배열 순서대로 표시합니다. items에 없는 value는 표시하거나 제출하지 않지만, 항목을 늦게 불러와도 사라지지 않도록 배열에는 남깁니다."],
          ["defaultValue", "[]", "비제어형의 처음 목록입니다. 폼을 초기화하면 이 값으로 돌아갑니다."],
          ["onValueChange", "undefined", "추가, 제거, 순서 변경이나 되돌리기로 바뀐 전체 목록을 전달합니다. 체크하거나 검색할 때는 호출하지 않습니다. 앱이 값을 반영하지 않으면 체크를 유지합니다."],
          ["sourceLabel", "'선택 가능한 항목'", "고를 항목이 있는 목록의 이름입니다. 검색 입력과 체크박스의 접근 가능한 이름에도 사용합니다."],
          ["targetLabel", "'선택한 항목'", "고른 항목이 있는 목록의 이름입니다."],
          ["searchable", "true", "두 목록에 검색 입력을 표시합니다."],
          ["reorderable", "true", "고른 항목의 순서를 버튼과 Alt+↑·↓로 바꿀 수 있게 합니다."],
          ["id", "자동 생성", "fieldset의 id입니다. data-* 속성도 fieldset에 전달합니다."],
          ["name", "undefined", "폼 제출 이름입니다. 고른 항목마다 같은 이름으로 하나씩, 표시한 순서대로 제출합니다."],
          ["disabled", "false", "값을 바꾸는 조작과 검색을 막고 폼 제출에서 제외합니다. 목록은 스크롤해 볼 수 있습니다."],
          ["readOnly", "false", "옮기는 버튼과 체크박스를 숨깁니다. 탐색과 검색은 할 수 있고 값은 제출합니다. 필수 검사는 하지 않습니다."],
          ["required", "false", "고른 항목이 없으면 폼 제출을 막고 안내합니다. 포커스는 왼쪽 목록으로 이동합니다."],
          ["requiredMark", "LocaleProvider의 requiredMark, 없으면 field.required 문구", "필수 제목 옆에 표시할 내용입니다. false나 null은 표시를 숨기며 필수 검사는 유지합니다."],
          ["size", "상위 컨트롤 크기, 없으면 'md'", "검색 입력, 버튼과 항목의 높이입니다."],
          ["helperText / error", "undefined", "목록 아래에 표시하고 설명으로 연결합니다. error는 필수 안내보다 먼저 표시하며 폼 제출을 막지 않습니다."],
          ["className / classNames", "undefined", "className은 fieldset, classNames는 아래 표의 내부 요소에 클래스를 추가합니다."],
          ["aria-describedby / aria-invalid", "undefined", "외부 설명과 오류 상태를 묶음에 연결합니다. 오류 문구가 있으면 aria-invalid는 true입니다."],
          ["ref", "undefined", "두 목록과 버튼을 묶은 fieldset입니다."],
          ...focusProps,
        ]}
      />
      <ReferenceTable
        label="TransferListItem 항목"
        contracts="TransferListItem"
        rows={[
          ["value", "필수", "값과 폼 제출에 사용하는 식별자입니다. 전체 항목에서 겹치지 않는 비어 있지 않은 문자열을 지정합니다."],
          ["label", "필수", "화면에 표시하는 이름입니다. 긴 이름은 줄을 바꿔 모두 보여 줍니다."],
          ["description", "undefined", "이름 아래에 표시하며 검색에도 사용합니다. 동명이인의 소속처럼 항목을 구분할 때 적습니다."],
          ["disabled", "false", "현재 목록에 고정합니다. 오른쪽 목록에 있으면 값과 폼 제출에 포함합니다."],
        ]}
      />
      <ClassNamesTable
        label="TransferList classNames"
        rows={[
          ["label", "묶음 제목인 legend입니다.", "1개"],
          ["list", "항목이 스크롤되는 영역입니다. 목록 높이는 이 클래스에 block-size로 지정합니다.", "2개"],
          ["item", "목록의 각 항목입니다.", "보이는 항목마다 1개"],
          ["helperText", "목록 아래의 도움말입니다.", "helperText가 있을 때 1개"],
          ["error", "목록 아래의 오류 문구입니다.", "오류가 있을 때 1개"],
        ]}
      />
      <StateTable
        label="TransferList 상태 속성"
        rows={[
          ["className", 'aria-invalid="true"', "error가 있거나 필수 안내를 표시할 때", "aria-invalid로 전달한 값을 쓰며, 없으면 속성을 생략합니다."],
          ["className", 'aria-disabled="true"', "disabled일 때", "속성을 생략합니다."],
          ["className", 'data-readonly="true"', "readOnly일 때", "속성을 생략합니다."],
          ["list", 'aria-disabled="true"', "disabled일 때", "속성을 생략합니다."],
          ["item", 'aria-selected="true"', "체크했을 때", '"false"입니다. 읽기 전용이면 생략합니다.'],
          ["item", 'aria-disabled="true"', "항목이나 TransferList가 disabled일 때", "속성을 생략합니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="transfer-list-keyboard"
      numbered={false}
      title="키보드와 터치"
      description="목록마다 Tab으로 한 번만 멈추고, 안에서는 방향키로 이동합니다. 화면을 읽어 주는 도구에는 옮긴 개수와 바뀐 위치를 알립니다."
    >
      <ReferenceTable
        label="TransferList 키보드와 터치"
        rows={[
          ["ArrowDown", "검색 입력", "목록으로 이동", "검색 결과가 있는 목록으로 포커스를 옮깁니다."],
          ["ArrowUp / ArrowDown", "목록", "이동", "이전·다음 항목으로 이동합니다. 첫 항목과 마지막 항목에서 멈춥니다."],
          ["Home / End", "목록", "이동", "첫 항목이나 마지막 항목으로 이동합니다."],
          ["글자 입력", "목록", "이름으로 이동", "입력한 글자로 시작하는 항목으로 이동합니다."],
          ["Space", "목록", "체크", "현재 항목을 체크하거나 해제합니다."],
          ["Shift + ArrowUp / ArrowDown / Home / End", "목록", "범위 체크", "현재 항목부터 이동한 항목까지 체크합니다."],
          ["Ctrl + A / Command + A", "목록", "모두 체크", "검색 결과에서 옮길 수 있는 항목을 모두 체크합니다. 이미 모두 체크했으면 해제합니다."],
          ["Enter", "목록", "다른 목록으로 이동", "체크한 항목을 옮깁니다. 체크한 항목이 없으면 현재 항목을 옮깁니다. 포커스는 목록에 남습니다."],
          ["Alt + ArrowUp / ArrowDown", "오른쪽 목록", "순서 변경", "체크한 항목의 순서를 한 칸 바꿉니다. 체크한 항목이 없으면 현재 항목을 옮깁니다. Mac에서는 Option 키를 사용합니다."],
          ["누르기", "항목", "체크", "마우스와 터치 모두 한 번 눌러 체크합니다. Shift를 누른 채 클릭하면 현재 항목부터 범위를 체크합니다."],
        ]}
      />
      <p>누른 버튼으로 더 할 일이 없으면 포커스는 항목을 고르던 목록으로 이동합니다. 순서 변경과 되돌리기 버튼은 다시 누를 수 있는 동안 포커스를 유지합니다.</p>
    </Section>
  );
}
