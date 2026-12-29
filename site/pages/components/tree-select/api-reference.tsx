import { Section } from "../../../components/Section";
import { publicAPINote } from "../../../public-api";
import { focusProps, labelPositionProps, ReferenceTable } from "../field-api-table";
import { fieldStyleRows } from "../field-styles";

export function TreeSelectAPIReference() {
  return (
    <>
      <Section
        id="tree-select-api"
        numbered={false}
        title="TreeSelect API"
        description="필드와 상태 표시는 Select를, 팝업 안의 계층 탐색은 Tree를 따릅니다. 앱이 제공한 계층 데이터에서 항목 하나를 선택합니다. 상위 항목은 selectableParents를 켰을 때 선택할 수 있습니다."
      >
        <p className="site-caption">{publicAPINote}</p>
        <ReferenceTable
          label="TreeSelect 속성"
          contracts="TreeSelect"
          rows={[
            ["items", "필수", "계층 데이터입니다. 하위 항목이 있는 노드는 펼치고 접는 가지, 없는 노드는 선택할 수 있는 말단 항목입니다. 노드 구조는 다음 표를 확인하세요."],
            ["label / hideLabel", "필수 / false", "필드·팝업·트리의 접근 가능한 이름입니다. hideLabel은 화면의 라벨과 라벨 여백만 제거합니다."],
            ...labelPositionProps,
            ["value / defaultValue", "undefined / ''", "선택한 항목의 value입니다. 빈 문자열은 선택 없음이며, 목록에 없는 값은 선택으로 표시하지 않습니다. 가지의 value는 selectableParents일 때만 선택으로 봅니다. value는 부모가 제어하고 defaultValue는 비제어 상태의 초기값입니다. 두 방식을 섞지 마세요."],
            ["onValueChange", "undefined", "항목을 고르면 그 value를, 선택 지우기는 ''를 한 번 전달합니다. 이미 선택한 항목을 다시 고르거나 가지를 펼치고 접기, 검색어 입력·지우기, Escape로 닫기, 한글 조합 중 Enter로는 호출하지 않습니다."],
            ["selectableParents", "false", "하위 항목이 있는 가지도 선택할 수 있게 합니다. 가지의 이름을 누르거나 Enter·Space를 누르면 선택하고, 화살표 아이콘이나 →·←로 펼치고 접습니다. 가지를 골라도 하위 항목은 함께 선택하지 않습니다."],
            ["defaultExpanded", "[]", "처음 열 때 펼쳐 둘 가지의 value 목록입니다. 목록을 열 때마다 현재 선택 항목의 상위 가지도 함께 펼칩니다. 탐색 중 펼친 상태는 닫았다 열어도 유지하고 form.reset()으로 처음 값을 복원합니다."],
            ["id", "자동 생성", "트리거 버튼의 id입니다. 라벨·도움말·오류·팝업의 id도 이 값으로 만듭니다. data-*도 트리거 버튼에 전달합니다."],
            ...focusProps,
            ["name", "undefined", "선택한 항목의 value 하나만 제출합니다. 화면에 보이는 라벨이나 경로는 제출하지 않습니다."],
            ["placeholder", "LocaleProvider의 select.placeholder · '선택하세요'", "선택값이 없을 때 표시합니다. label을 대신하지 않습니다."],
            ["disabled / readOnly / required", "false", "readOnly는 포커스와 값 제출을 유지하면서 팝업을 열지 않습니다. disabled 값은 제출되지 않습니다. required는 라벨에 필수 표시를 추가하며 수정 가능한 필드에서 선택 가능한 항목을 골라야 통과합니다."],
            ["requiredMark", "LocaleProvider의 requiredMark, 없으면 field.required 문구", "required일 때 라벨 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다 우선합니다. false·null은 표시와 여백을 없애고 undefined는 공통 설정을 따릅니다. 필수 검증과 접근 가능한 이름은 바뀌지 않습니다."],
            ["clearable", "false", "값이 있을 때 필드 안에 선택 지우기 버튼을 표시합니다. 누르면 onValueChange('')를 한 번 호출하고 트리거로 포커스를 돌려주며 팝업은 열지 않습니다. 빈 값·disabled·readOnly에서는 버튼을 숨깁니다."],
            ["helperText / error", "undefined", "필드 아래에 도움말과 외부 오류를 표시하고 트리거의 설명으로 연결합니다. undefined·null·false·빈 문자열은 오류가 없는 것으로 봅니다. 외부 error는 내부 필수 오류보다 우선합니다."],
            ["size", "기본 크기(md)", "트리거와 팝업 안 트리 항목의 높이·여백을 같은 크기 토큰으로 적용합니다."],
            ["variant", "'default'", "입력 영역의 스타일입니다. default는 테두리, fill은 채운 배경과 얇은 하단선입니다. 읽기 전용은 기본형과 같은 옅은 배경과 테두리로, 비활성은 하단선 없이 표시합니다. 팝업의 검색창과 트리 스타일은 같습니다."],
            ["className", "undefined", "라벨·선택 영역·문구를 감싼 바깥 요소에 추가합니다. 다른 필드와 같은 위치입니다."],
            ["classNames", "undefined", "label은 라벨, trigger는 트리거 버튼, popup은 검색창과 트리를 담은 팝업, helperText·error는 아래 문구에 클래스를 추가합니다. 트리 항목에는 클래스를 추가하지 않습니다."],
            ["aria-describedby / aria-invalid", "undefined", "aria-describedby의 외부 ID와 컴포넌트의 도움말·오류 ID를 함께 연결합니다. error나 내부 필수 오류가 있으면 aria-invalid가 true입니다."],
            ["ref", "undefined", "트리거 button을 가리킵니다. ref.current?.focus()로 첫 오류나 원하는 필드로 이동합니다."],
          ]}
        />
        <ReferenceTable
          label="TreeSelectNode 속성"
          contracts="TreeSelectNode"
          rows={[
            ["value", "필수", "선택·펼침·제출에 사용하는 값입니다. 이름이 같은 부서도 value로 구분하므로 트리 전체에서 겹치지 않고 비어 있지 않은 문자열을 사용하세요."],
            ["label", "필수", "트리와 선택 경로에 표시하는 문자열이며 검색 대상입니다."],
            ["disabled", "false", "말단 항목은 선택할 수 없고 가지는 선택하거나 펼칠 수 없습니다. 비활성 가지의 하위 항목은 검색하지 않습니다. 비활성 항목도 방향키 포커스는 받습니다."],
            ["children", "undefined", "하위 노드 목록입니다. 빈 배열은 말단 항목으로 봅니다."],
          ]}
        />
      </Section>
      <Section
        id="tree-select-search-rules"
        numbered={false}
        title="검색과 경로 동작 기준"
        description="검색과 펼침은 선택값을 바꾸지 않습니다. 선택할 수 있는 항목을 실행해야 값이 바뀝니다."
      >
        <ReferenceTable
          label="TreeSelect 검색과 경로"
          rows={[
            ["검색 범위", "label", "—", "대소문자와 띄어쓰기를 구분하지 않는 부분 일치입니다. ‘강남점’으로 ‘강남 점’을 찾습니다. 일치한 항목과 상위 가지만 남기고 그 상위 가지를 펼칩니다. 일치한 가지는 하위 항목을 모두 유지한 채 접어 둡니다."],
            ["일치 표시", "검색 결과", "—", "검색어와 일치한 글자를 굵게 표시합니다. 같은 이름의 결과를 구분하도록 상위 경로를 보조 기술에 함께 전달합니다."],
            ["검색 중 펼침", "검색 결과", "—", "검색 중 가지를 접거나 펼친 상태는 그 검색에만 적용합니다. 검색어를 지우면 검색 전 펼침 상태로 돌아가고, 팝업을 닫으면 검색어를 비웁니다."],
            ["선택 경로", "필드", "—", "상위 경로와 선택 항목을 ›로 이어 표시합니다. 좁은 필드에서는 상위 경로를 먼저 말줄임으로 줄이고 선택 항목 이름을 남깁니다. 트리거의 접근 가능한 이름에는 전체 경로를 유지합니다."],
            ["포인터", "가지·빈 공간", "—", "검색창에 포커스가 있으면 가지를 눌러 펼치거나 접어도 포커스와 검색어를 유지합니다. 트리 항목에 포커스가 있으면 누른 항목으로 포커스가 이동합니다. 말단 항목을 누르면 선택합니다. selectableParents이면 가지의 이름은 선택하고 화살표 아이콘만 펼치거나 접습니다."],
            ["결과 없음", "검색 결과", "—", "LocaleProvider의 select.noResults를 상태 메시지로 표시합니다. 기본 문구는 ‘검색 결과가 없습니다.’입니다."],
          ]}
        />
      </Section>
      <Section
        id="tree-select-form-rules"
        numbered={false}
        title="이벤트와 폼 연결"
        description="선택을 즉시 확정합니다. 별도 확인 버튼이나 팝업 상태 속성은 없습니다."
      >
        <ReferenceTable
          label="TreeSelect 폼 연결"
          rows={[
            ["제어 상태", "value + onValueChange", "선택 사항", "부모가 value를 갱신해야 필드가 바뀝니다. 초기화는 부모의 onReset에서 value를 함께 복원하세요."],
            ["비제어 상태", "defaultValue", "선택 사항", "form.reset()은 초기 선택과 defaultExpanded를 복원하고 팝업·검색어·내부 필수 오류를 초기화합니다."],
            ["FormData", "get(name)", "name 필요", "선택한 항목의 value 하나만 들어갑니다. disabled 필드는 제외하고 readOnly 필드는 제출합니다. 비활성 항목이 값으로 지정되면 제출하지 않고 필수 검증도 통과하지 않습니다."],
            ["필수 검증", "required", "false", "브라우저 제약 검증으로 빈 값을 막고 LocaleProvider의 select.required(‘항목을 선택해주세요.’)를 표시합니다. 첫 오류 필드이면 트리거로 포커스를 옮기고, 항목을 고르면 오류를 지웁니다."],
          ]}
        />
      </Section>
      <Section
        id="tree-select-keyboard"
        numbered={false}
        title="키보드"
        description="열면 팝업의 검색창에 포커스합니다. 트리 안의 이동과 펼치기는 Tree와 같습니다."
      >
        <ReferenceTable
          label="TreeSelect 키보드"
          rows={[
            ["Enter / Space / ↓ / ↑", "필드", "열기", "팝업을 열고 검색창에 포커스합니다. 현재 선택 항목의 상위 가지를 펼쳐 위치를 보여 줍니다."],
            ["문자 입력", "검색창", "검색", "입력하는 대로 결과를 좁히며 포커스는 검색창에 남습니다."],
            ["↓ / Enter", "검색창", "트리로 이동", "검색 중에는 첫 번째 선택 가능한 결과로, 검색어가 없으면 현재 선택 항목으로 이동합니다. 값은 바꾸지 않습니다."],
            ["한글 조합 중 Enter·방향키", "검색창", "입력기 우선", "조합 중인 키는 입력기가 처리하므로 포커스를 옮기거나 폼을 제출하지 않습니다. 조합을 마친 뒤 누른 키부터 동작합니다."],
            ["한글 조합 중 낱글자", "검색창", "이전 결과 유지", "ㄱ처럼 아직 음절이 되지 않은 글자를 조합하는 동안에는 직전 결과를 유지하고, 음절이 되면 바로 결과를 좁힙니다. 낱글자인 채 조합을 마치면 적힌 그대로 검색합니다. 초성 검색은 지원하지 않습니다."],
            ["↓ / ↑ / Home / End", "트리", "이동", "보이는 항목 사이를 이동합니다. 첫 항목에서 ↑를 누르면 검색창으로 돌아갑니다."],
            ["→ / ←", "가지", "펼치기·접기", "닫힌 가지를 펼치거나 첫 하위 항목으로 이동하고, 펼친 가지를 접거나 상위 가지로 이동합니다. 선택값은 그대로입니다."],
            ["Enter / Space", "말단 항목", "선택", "선택한 뒤 팝업을 닫고 필드로 포커스를 돌려줍니다. Space는 키를 놓을 때 선택합니다. 비활성 항목은 반응하지 않습니다."],
            ["Enter / Space", "가지", "펼치기·접기 또는 선택", "가지를 펼치거나 접습니다. selectableParents이면 말단 항목처럼 선택하고, 펼치기와 접기는 →·←로 합니다."],
            ["Escape", "팝업", "취소", "팝업을 닫고 이전 값과 필드 포커스를 유지합니다."],
            ["Tab / Shift+Tab", "팝업", "이동", "검색창, 검색어 지우기, 트리 순서로 이동합니다. 트리에서 Tab을 누르면 팝업을 닫고 다음 컨트롤로 이동합니다. 검색창에서 Shift+Tab을 누르면 팝업을 연 채 필드로 돌아가고, 필드에서 ↓를 누르면 다시 검색창으로 이동합니다."],
          ]}
        />
      </Section>
      <Section
        id="tree-select-styles"
        numbered={false}
        title="스타일"
        description="트리거와 팝업은 Select와 같은 필드 토큰을, 팝업 안 트리는 Tree 스타일을 사용합니다. 필드 토큰은 className이나 classNames.trigger에 지정합니다."
      >
        <ReferenceTable
          label="TreeSelect 스타일"
          rows={[
            ...fieldStyleRows,
            ["classNames.popup", "앱 클래스", "undefined", "팝업 너비나 토큰을 지정합니다. 팝업은 트리거보다 좁아지지 않고 최대 400px까지 넓어지며, 화면 폭을 넘으면 항목 이름을 어절 단위로 줄바꿈합니다."],
            ["--ids-control-base-height", "공유 크기 토큰", "36px", "md 높이입니다. 트리거와 트리 항목이 함께 바뀝니다."],
          ]}
        />
      </Section>
    </>
  );
}
