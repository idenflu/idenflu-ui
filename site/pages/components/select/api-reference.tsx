import { Section } from "../../../components/Section";
import { MultiSelectTagReference } from "../../../convenience-api-reference";
import { publicAPINote } from "../../../public-api";
import { type Row, focusProps, labelPositionProps, ReferenceTable } from "../field-api-table";
import { fieldStyleRows } from "../field-styles";

const sharedStyles:readonly Row[]=[
  ['size / className / classNames','지원 속성','md / undefined / undefined','크기는 size로 지정합니다. className은 라벨·선택 영역·문구를 감싼 바깥 요소에, classNames는 키별 내부 요소에 기본 클래스와 함께 추가합니다.'],
  ['--ids-control-base-height / --ids-icon-size','공유 크기 토큰','36px / 16px','md 높이와 아이콘 크기입니다. sm·lg는 md에서 4px씩 줄이거나 늘립니다. className이나 상위 영역에 지정하세요.'],
  ...fieldStyleRows,
  ['--ids-control-radius / --ids-focus','공통 컨트롤 토큰','0 / 테마별 Blue','입력·팝업의 모서리와 키보드 포커스 링입니다. Button·TextField와 같은 변수입니다. 오류 상태의 링은 --ids-border-danger, 비활성은 --ids-surface-disabled·--ids-border-disabled를 유지합니다.'],
];

export function SelectAPIReference() {return <>
  <Section id="select-props" part="React API" title="속성 · Select / SearchSelect / MultiSelect" description="Select와 SearchSelect는 단일 문자열, MultiSelect는 문자열 배열을 사용합니다. 네이티브 select의 모든 속성을 자동으로 전달하는 컴포넌트는 아닙니다.">
    <p className="site-caption">{publicAPINote}</p>
    <ReferenceTable label="Select 공통 속성" contracts={['Select','SearchSelect','MultiSelect']} rows={[
      ['label / hideLabel','필수 / false','label은 숨겨도 접근 가능한 이름으로 유지합니다. hideLabel은 화면의 라벨과 라벨 여백을 제거합니다.'],
      ...labelPositionProps,
      ['options','필수','고유하고 안정적인 value를 가진 옵션 목록입니다. 목록을 열었을 때만 옵션을 렌더링하므로 테스트에서는 목록을 연 뒤 옵션을 찾습니다. 옵션의 세부 구조는 다음 표를 확인하세요.'],
      ['renderOption','undefined','목록의 아이콘, 이름과 설명을 바꿉니다. 첫 인자는 옵션, 두 번째 인자는 선택 여부(selected), 현재 탐색 위치(active), 비활성 여부(disabled)입니다. 체크 표시와 조작은 그대로입니다. 옵션이 많으면 컴포넌트 밖에 두거나 useCallback으로 고정한 함수를 전달하세요. 목록 안을 이동하거나 선택할 때 상태가 바뀐 옵션만 다시 그립니다. 반환한 내용이 항목의 접근 가능한 이름이 되므로 label과 필요한 설명을 포함하세요.'],
      ['renderValue','undefined','선택된 옵션 하나마다 표시할 내용을 반환합니다. SearchSelect는 목록을 닫았을 때, MultiSelect는 각 선택값이나 태그에 적용합니다. 빈 값은 placeholder를, 서버에서 아직 받지 못한 값은 원래 value를 표시합니다. 두 함수 모두 null 또는 undefined를 반환하면 기본 표시를 사용합니다.'],
      ['value / defaultValue',"'' / []",'단일 선택은 문자열, 복수 선택은 배열입니다. value는 부모가 제어하고 defaultValue는 비제어 상태의 초기값입니다. 두 방식을 섞지 마세요.'],
      ['onValueChange','undefined','선택·해제·선택 지우기·전체 지우기·검색 결과 일괄 선택 후의 문자열 또는 전체 문자열 배열을 한 번 전달합니다. 검색어 입력·지우기, 한글 조합 중 Enter, 서버 검색의 대기·실패·다시 시도로는 호출하지 않습니다.'],
      ['id','자동 생성','트리거 버튼이나 SearchSelect 검색 입력의 id입니다. 라벨·도움말·오류·옵션 목록의 id도 이 값으로 만듭니다. data-*도 같은 요소에 전달합니다.'],
      ...focusProps,
      ['name','undefined','단일 선택은 하나의 값, 복수 선택은 같은 name의 반복 값으로 제출합니다. 선택하지 않은 복수 값은 제출 항목이 없습니다. searchMode="server"에서는 현재 결과에 없는 선택값도 제출합니다. 비활성 선택값은 화면에 남아도 제출하지 않으며, 판단 기준은 아래 ‘비활성 선택값’ 행을 확인하세요.'],
      ['placeholder',"LocaleProvider의 select.placeholder · '선택하세요'",'선택값이 없을 때 표시합니다. label을 대신하지 않습니다.'],
      ['disabled / readOnly / required','false','readOnly는 포커스와 값 제출을 유지하면서 선택 변경을 막습니다. disabled 값은 제출되지 않습니다. required는 라벨에 필수 표시를 추가하며 수정 가능한 필드에서 비활성이 아닌 선택이 하나 이상 있어야 통과합니다. 비활성 선택값만 남은 필드는 제출할 때 필수 오류와 비활성 안내를 함께 표시합니다.'],
      ['requiredMark','LocaleProvider의 requiredMark, 없으면 field.required 문구','required일 때 라벨 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다 우선합니다. false·null은 표시와 여백을 없애고 undefined는 공통 설정을 따릅니다. 필수 검증과 접근 가능한 이름은 바뀌지 않습니다.'],
      ['helperText / error','undefined','필드 아래에 도움말과 외부 오류를 표시하고 실제 조작 컨트롤의 설명으로 연결합니다. error는 React 노드를 받으며 undefined·null·false·빈 문자열은 오류가 없는 것으로 봅니다. 문구 없이 오류 상태만 표시하려면 aria-invalid를 사용하세요. 문구는 외부 error, 제출 시 필수 오류(비활성 선택값이 있으면 비활성 안내를 덧붙임), 비활성 선택값 안내 순서로 하나만 표시하며 같은 오류 문구를 중복 표시하지 않습니다.'],
      ['ref','undefined','Select·MultiSelect는 실제 트리거 button, SearchSelect는 검색 input을 가리킵니다. 태그형 MultiSelect도 트리거 button입니다. ref.current?.focus()로 첫 오류나 원하는 필드로 이동합니다.'],
      ['size','기본 크기(md)','트리거와 옵션 목록의 높이·여백을 같은 크기 토큰으로 적용합니다.'],
      ['prefixIcon','undefined','값 앞의 장식 아이콘입니다. 입력값이나 제출값에 포함하지 않습니다.'],
      ['checkbox','Select·SearchSelect는 false, MultiSelect는 true','true이면 모든 옵션 앞에 체크박스를 표시합니다. false이면 선택한 옵션 앞에만 체크 아이콘을 표시합니다.'],
      ['popupStrategy','최상위 레이어','기본 및 fixed는 화면 경계를 기준으로 팝업을 배치합니다. absolute를 지정하면 필드 기준으로 배치합니다. Popover API를 사용할 수 없으면 화면 기준 고정 배치를 사용합니다. 옵션 목록은 트리거보다 좁아지지 않고 최대 320px까지 넓어집니다. 화면 가로 경계를 넘으면 popupStrategy와 관계없이 화면 안으로 보정하고, 폭이 부족하면 어절 단위로 줄바꿈합니다.'],
      ['listNote','undefined','목록 아래에 고정해 표시하는 짧은 안내입니다. 목록과 함께 스크롤하지 않고, 긴 문구는 목록 폭 안에서 줄바꿈합니다. 목록이 열려 있는 동안 트리거나 검색창의 설명으로 연결하고, 안내가 바뀌면 스크린 리더에 알립니다. 결과가 없을 때도 표시하며 searchStatus가 loading·error이면 숨깁니다. null·false·빈 문자열이면 표시하지 않습니다. 키보드로 들어갈 수 없으므로 버튼이나 링크를 넣지 마세요.'],
      ['variant',"'default'",'입력 영역의 스타일입니다. default는 기존 테두리, fill은 채운 배경과 얇은 하단선입니다. 읽기 전용은 기본형과 같은 옅은 배경과 테두리로, 비활성은 하단선 없이 표시합니다. Select·MultiSelect는 트리거, SearchSelect는 아이콘과 펼침 화살표를 포함한 검색 입력, 태그형 MultiSelect는 태그와 지우기·열기 버튼을 감싼 영역에 적용합니다. 옵션 목록·팝업 검색창 스타일과 포커스 이동·키보드 조작은 같습니다.'],
      ['className','undefined','라벨·선택 영역·문구를 감싼 바깥 요소에 추가합니다. 다른 필드와 같은 위치입니다.'],
      ['classNames','undefined','label은 라벨, trigger는 보이는 입력 상자(트리거 버튼, SearchSelect 검색 그룹, 태그형 입력 상자), popup은 옵션 목록 팝업(읽기 전용 태그의 전체 값 팝업 포함), option은 각 옵션, helperText·error는 아래 문구에 클래스를 추가합니다. 기본 클래스는 유지합니다.'],
      ['aria-describedby / aria-invalid','undefined','aria-describedby의 외부 ID와 컴포넌트의 도움말·오류 ID를 함께 연결합니다. error·내부 필수 오류·비활성 선택값 안내가 있으면 aria-invalid가 true입니다. 외부 aria-invalid만 지정할 때는 오류 문구도 별도로 연결하세요.'],
    ]} />
    <ReferenceTable label="Select · SearchSelect 추가 속성" contracts={['Select','SearchSelect']} rows={[
      ['clearable','false',"값이 있을 때 필드 안에 선택 지우기 버튼을 표시합니다. 누르면 onValueChange('')를 한 번 호출하고 트리거나 검색창으로 포커스를 돌려주며 목록은 열지 않습니다. 빈 값·disabled·readOnly에서는 버튼을 숨깁니다. 검색어를 지우거나 Escape·Tab으로 목록을 닫는 동작은 선택값을 유지합니다. required 필드에서 지우면 빈 필드와 같은 필수 검증을 받고, 이미 제출을 시도한 필드는 바로 필수 오류를 표시합니다."],
      ['emptyOptionLabel','undefined',"목록 맨 앞에 빈 값을 고르는 항목을 이 문구로 추가합니다. 고르면 onValueChange('')를 호출하고 목록을 닫습니다. 값이 비어 있으면 필드에 placeholder 대신 이 문구를 표시합니다. SearchSelect의 placeholder는 목록을 연 빈 검색창에 표시합니다. 방향키·Home·문자 입력으로 이동할 수 있고 renderOption·renderValue에는 전달하지 않습니다. 선택값이 있을 때 목록을 열거나 검색어를 지워도 이 항목부터 시작하지 않습니다. 서버 검색에서는 검색어가 없고 searchStatus가 success일 때만 표시합니다. 폼에는 빈 문자열로 제출하고 required에서는 선택이 없는 것으로 봅니다."],
    ]} />
    <ReferenceTable label="SearchSelect · MultiSelect 검색과 긴 목록 속성" contracts={['SearchSelect','MultiSelect']} rows={[
      ['searchMode',"'local'",'local은 options를 label의 대소문자와 띄어쓰기를 구분하지 않는 부분 일치로 거릅니다. server는 options를 거르지 않고 그대로 표시하므로 onQueryChange로 받은 검색어에 맞춰 앱이 요청한 결과를 전달합니다. 사번처럼 label에 없는 값으로 찾은 결과도 표시합니다. MultiSelect는 searchable과 함께 지정합니다.'],
      ['onQueryChange','undefined',"검색어가 바뀔 때마다 새 검색어로 한 번 호출합니다. 한글 조합 중 입력도 전달하며, 검색어 지우기·목록 닫기·폼 초기화로 검색어가 비면 ''를 전달합니다. 선택값은 바꾸지 않으며 onValueChange와 별개입니다. 요청·취소·응답 순서는 앱에서 관리합니다."],
      ['searchStatus',"'success'",'현재 검색어의 결과 상태입니다. loading·error에서는 목록에 상태 문구만 표시하고 이전 결과를 숨겨 클릭·Enter·검색 결과 일괄 선택으로 확정할 수 없게 하며, loading이면 목록에 aria-busy를 지정합니다. 디바운스하더라도 onQueryChange 안에서 바로 loading으로 바꾸세요. success에서 검색 결과가 없을 때만 ‘검색 결과가 없습니다.’를, 검색어 없이 고를 항목이 하나도 없으면 ‘선택할 항목이 없습니다.’를, server에서 검색어가 비어 있으면 ‘검색어를 입력하세요.’를 표시합니다.'],
      ['onRetry','undefined','searchStatus가 error이면 실패 문구 아래에 ‘다시 시도’ 버튼을 표시하고 현재 검색어로 호출합니다. 검색창의 Enter도 같은 동작입니다. 검색어와 검색창 포커스를 유지하며 readOnly·disabled에서는 표시하지 않습니다.'],
      ['selectedOptions','undefined','searchMode="server"에서 현재 options에 없는 선택값의 label·icon을 찾는 옵션 목록입니다. 저장된 값처럼 아직 검색하지 않은 선택값에 지정하세요. 사용자가 고른 옵션은 결과가 바뀌어도 컴포넌트가 기억합니다. 표시 문구는 현재 options, selectedOptions, 기억한 옵션 순서로 찾고 모두 없으면 value를 표시합니다. 선택 여부는 value가 정합니다. 제출 가능 여부(disabled)는 표시 문구와 따로 판단합니다. 항목이 disabled: true로 새로 들어오거나 앱이 disabled 값을 바꾸면 최신 정보로 반영하고, label·description·icon만 바꾸거나 늦게 전달하면 표시만 바뀝니다.'],
      ['hasMore','false','searchMode="server"에서 현재 검색어의 다음 결과가 더 있는지 나타냅니다. onLoadMore와 함께 지정하고 마지막 페이지를 받으면 false로 바꿉니다. true이면 마지막 옵션에서 ↓를 눌러도 처음으로 돌아가지 않으며, showSelectAll 버튼은 ‘불러온 결과 N개 선택’으로 바뀝니다.'],
      ['onLoadMore','undefined','목록의 끝이 가까워지면 현재 검색어로 호출합니다. 스크롤, 키보드 이동, 결과가 목록 높이를 채우지 못한 경우가 모두 해당합니다. 받은 옵션은 options 뒤에 붙이세요. 같은 결과에서는 한 번만 자동으로 호출하며 searchStatus가 loading·error이거나 disabled·readOnly이면 호출하지 않습니다.'],
      ['loadMoreStatus',"'idle'",'다음 페이지를 불러오는 상태입니다. loading이면 목록 끝에 안내를 표시하고 추가로 요청하지 않습니다. error이면 목록 아래에 실패 문구와 ‘다시 시도’ 버튼을 표시하며, 버튼을 누르면 onLoadMore를 호출하고 검색창으로 포커스를 돌려줍니다. 두 상태 모두 이미 받은 옵션을 탐색하고 고를 수 있습니다. 검색어가 바뀌면 idle로 되돌리세요.'],
      ['virtualized','false','보이는 옵션과 앞뒤 몇 개, 활성 옵션만 렌더링합니다. 옵션이 수백 개 이상일 때 지정하세요. 검색·키보드 이동·일괄 선택과 제출값은 전체 options를 기준으로 하며, 각 옵션에는 전체에서의 순서와 개수를 aria-posinset·aria-setsize로 알립니다. 화면 밖 옵션은 브라우저의 페이지 내 검색으로 찾을 수 없습니다.'],
      ['allowCustomValue','false',"목록에 없는 문구도 값으로 받습니다. MultiSelect는 searchable과 함께 지정합니다. 이름이 같은 항목이 없으면 목록 끝에 ‘직접 입력’ 항목을 표시하고, 고르면 앞뒤 공백을 뺀 문구를 value로 전달합니다. SearchSelect는 고르지 않고 Tab·바깥 클릭·펼침 화살표로 닫아도 입력한 문구를 값으로 남기고, Escape는 이전 값으로 되돌립니다. 이름이나 value가 같은 항목이 있으면 그 항목을 선택하며 비활성 항목이면 이전 값을 유지합니다. MultiSelect는 항목을 고를 때만 추가하고 검색어를 비웁니다. options에 없는 value도 그대로 표시·제출하고 목록 끝에 선택한 항목으로 표시합니다. renderOption·renderValue에는 전달하지 않습니다. 서버 검색의 대기·실패 중에는 항목을 숨기지만 SearchSelect를 벗어나면 입력한 문구를 남깁니다."],
    ]} />
    <ReferenceTable label="MultiSelect 추가 속성" contracts="MultiSelect" rows={[
      ['searchable','false','MultiSelect 옵션 목록에 검색창을 표시합니다. 단일 검색은 SearchSelect를 사용합니다. 검색은 옵션 label의 대소문자와 띄어쓰기를 구분하지 않는 부분 일치이며, searchMode="server"이면 앱이 전달한 결과를 그대로 표시합니다.'],
      ['clearable','false','전체 지우기 버튼을 표시합니다. 태그형은 필드 안에, 기본형은 필드 아래에 표시합니다. 검색 결과와 관계없이 모든 선택값을 지우며 빈 값에서는 비활성화됩니다. 지운 뒤에는 트리거로 포커스를 돌려주고 목록은 열지 않습니다.'],
      ['showSelectAll','false','searchable과 함께 지정하면 검색창 아래에 ‘검색 결과 N개 선택’ 버튼을 표시합니다. N은 현재 옵션 중 검색어와 일치하는 선택 가능 항목 수입니다. 일부만 선택했다면 나머지를 추가하고, 모두 선택했다면 이 항목만 해제합니다. 검색 결과 밖의 선택값·검색어·목록은 유지합니다. 검색어가 비어 있으면 현재 제공된 모든 선택 가능 옵션이 대상이며, 비활성 옵션과 아직 불러오지 않은 데이터는 포함하지 않습니다. searchMode="server"에서는 현재 받은 결과 중 선택 가능한 항목이 대상이고 searchStatus가 loading·error이면 0개로 비활성화됩니다. 대상이 없으면 비활성화됩니다.'],
      ['presentation',"'default'",'기본은 선택 라벨 한 줄, inline은 제거 가능한 태그입니다. 표시 개수 옵션은 아래 축약 API를 참고하세요.'],
      ['maxVisibleLabels','undefined','기본형에서 표시할 라벨 수를 제한하는 양의 정수입니다. 생략하면 모든 라벨을 표시하며, 접근 가능한 이름에는 항상 전체 선택값을 유지합니다. 자세한 축약 규칙은 아래 표를 확인하세요.'],
      ['maxVisibleTags',"'responsive'",'태그형에서 표시할 태그 수를 제한합니다. 0은 개수만, responsive는 입력 너비에 맞춰 표시합니다. 폭이 좁으면 첫 선택값의 이름과 나머지 개수를 우선 표시합니다. 제거 버튼이 숨겨진 값은 목록에서 선택을 해제합니다.'],
    ]} />
  </Section>
  <Section id="select-options" title="옵션 · SelectOption" description="표시 문구와 제출값을 분리합니다. 같은 value를 여러 옵션에 사용하지 마세요."><ReferenceTable label="SelectOption" contracts="SelectOption" rows={[
    ['value / label','필수','value는 상태·콜백·폼 제출값이고 label은 화면의 문구입니다. 빈 문자열은 단일 선택의 미선택 값이므로 실제 선택값에는 비어 있지 않은 value를 사용하세요. ‘지정 안 함’처럼 빈 값을 고르는 항목은 emptyOptionLabel로 추가합니다.'],
    ['disabled','false','선택·키보드 이동에서 제외합니다. 비활성 옵션은 유효한 폼 선택값으로 취급하지 않습니다. 이미 선택된 값이 비활성이면 선택 표시는 유지하고, 필드 아래에 ‘제출에서 제외된 항목({label})’ 안내를 표시합니다. 태그형은 해당 태그에 취소선을 긋고 X 버튼으로 제거할 수 있게 둡니다. 필드 전체가 disabled이면 안내하지 않습니다.'],
    ['description','undefined','기본 목록에 표시하는 보조 설명입니다. renderOption으로 내용을 바꾸면 필요한 설명을 직접 넣습니다.'],
    ['icon','undefined','기본 목록·단일 선택값·태그형에 표시하는 장식 아이콘입니다. 렌더링 함수를 지정한 곳에서는 필요한 아이콘을 직접 넣습니다.'],
  ]} /></Section>
  <MultiSelectTagReference />
  <Section id="select-events" title="이벤트와 폼 연결" description="선택을 즉시 확정합니다. 별도 확인 버튼이나 onOpenChange 속성은 없습니다."><ReferenceTable label="Select 이벤트와 제출" rows={[
    ['onValueChange','(value: string) => void 또는 (value: string[]) => void','undefined',"옵션 선택·해제, 선택 지우기, 전체 지우기, 검색 결과 일괄 선택에서 실행마다 한 번 호출합니다. 단일은 선택 후 닫히고 복수는 목록을 유지합니다. 단일 선택을 지우면 ''를, 복수 선택을 모두 지우면 빈 배열을 전달합니다. 검색어 입력만으로 선택 콜백을 호출하지 않습니다."],
    ['직접 입력','allowCustomValue','false','Enter나 클릭으로 ‘직접 입력’ 항목을 고르거나 SearchSelect에 문구를 남긴 채 벗어나면 onValueChange를 한 번 호출합니다. 값이 이전과 같으면 벗어날 때 호출하지 않습니다. 직접 입력한 값도 required를 통과하고 name으로 제출하며, form.reset()은 처음 값으로 되돌립니다.'],
    ['서버 검색 흐름','onQueryChange → searchStatus → options','searchMode="server"',"검색어가 바뀌면 앱은 이전 요청을 취소하고 searchStatus를 loading으로 바꾼 뒤 새 요청을 보냅니다. 마지막 요청의 응답만 options와 success로, 실패는 error로 반영합니다. 결과가 바뀌어도 선택한 값의 라벨·태그·제출값은 유지되고, 목록을 닫으면 ''가 전달되므로 앱은 대기 중인 요청을 취소하거나 기본 결과를 준비합니다."],
    ['두 지우기 동작','검색어 지우기 / clearable','—',"검색어 지우기는 검색창의 글자만 비우고 선택값을 유지합니다. SearchSelect에서 검색어를 비운 뒤 Escape·Tab으로 닫으면 기존 선택이 다시 표시됩니다. 선택 지우기 버튼(clearable)은 검색어와 관계없이 선택값만 ''로 되돌립니다. MultiSelect의 모두 지우기는 모든 선택값을, 검색 결과 해제는 현재 결과에 해당하는 값만 지웁니다."],
    ['제어 상태','value + onValueChange','선택 사항','부모 상태를 갱신해야 화면과 선택값이 함께 바뀝니다. 초기화는 부모의 onReset에서도 value를 복원하세요.'],
    ['비제어 상태','defaultValue','선택 사항','컴포넌트가 상태를 관리합니다. form.reset()은 초기 선택을 복원하고 목록·검색어·내부 필수 오류를 초기화합니다.'],
    ['외부 오류와 초기화','error + 부모 상태','선택 사항','error는 부모가 관리합니다. 선택값을 바꿔도 자동으로 지워지지 않으므로 검증 결과에 맞춰 갱신하세요. form.reset()으로 외부 error를 지우려면 부모의 onReset에서 함께 초기화합니다. error는 표시·접근성 상태이며 서버 검증이나 제출 차단 로직은 앱에서 연결합니다.'],
    ['오류 포커스','ref.current?.focus()','선택 사항','부모 검증에 실패하면 첫 오류 필드의 실제 트리거나 입력에 포커스를 이동할 수 있습니다. SearchSelect도 포커스만으로는 목록을 열지 않으며, 현재 선택을 보여 주고 전체를 선택해 둡니다.'],
    ['FormData','get(name) / getAll(name)','name 필요','단일은 get, 복수는 getAll로 읽습니다. disabled 필드와 비활성 선택값은 제외됩니다. 단일 선택이 비활성이면 get은 빈 문자열을, 복수 선택은 비활성이 아닌 값만 getAll로 돌려줍니다. 태그 축약은 실제 선택 배열과 제출값을 줄이지 않습니다.'],
    ['비활성 선택값','disabled 판단 순서','searchMode="server"',"성공한 현재 결과의 disabled를 우선합니다. 결과에 없으면 selectedOptions에서 새로 비활성화하거나 비활성 상태를 변경한 값을 반영합니다. 그 외에는 마지막 상태를 유지합니다. 라벨 변경이나 로딩·실패 중에 남은 결과만으로는 상태가 바뀌지 않습니다. 비활성 항목은 value에 남고 onValueChange를 호출하지 않지만 제출과 필수 검증에서는 제외됩니다. 폼 초기화로 복원된 저장값도 마지막 상태를 따릅니다. local은 현재 options의 disabled를 따릅니다."],
    ['태그형 조작','presentation="inline"','—','빈 공간·플레이스홀더·프리픽스 아이콘을 눌러도 옵션 목록을 엽니다. searchable이면 팝업 검색창에, 아니면 트리거에 포커스합니다. 열린 상태에서 빈 공간을 다시 눌러도 검색어와 목록을 유지합니다. 태그의 X 버튼은 비활성 선택값을 포함해 해당 값만 제거하고, 태그 라벨을 눌러도 선택값과 목록은 바뀌지 않습니다. X 버튼과 전체 지우기 버튼은 닫힌 목록을 열지 않습니다.'],
    ['읽기 전용·비활성 태그','readOnly / disabled','false','readOnly 태그는 포커스를 받지 않는 읽기 전용 Chip으로 표시합니다. +N개는 ‘{label} 선택 항목 N개 더 보기’ 버튼이며, 선택값을 바꿀 수 없는 전체 값 목록을 엽니다. Escape로 닫으면 이 버튼으로 포커스가 돌아갑니다. disabled는 개수로 줄이지 않고 모든 선택값을 줄바꿈해 표시하며 빈 공간을 눌러도 반응하지 않습니다.'],
  ]} /></Section>
  <Section id="select-keyboard" part="동작과 스타일" title="키보드" description="검색형은 열리면 검색창에 포커스합니다. 태그·선택 지우기·전체 지우기·더 보기 버튼도 Tab으로 조작합니다."><ReferenceTable label="Select 키보드" rows={[
    ['Enter / Space','트리거','열기·닫기','닫힌 트리거를 실행합니다. 목록이 열린 트리거에서 Enter·Space는 활성 옵션을 선택합니다. 검색창의 Space는 검색 문자를 입력합니다.'],
    ['↑ / ↓','트리거·검색창','열기·이동','목록을 열거나 비활성 항목을 건너뛰며 활성 옵션을 이동합니다. 닫힌 SearchSelect는 글자를 입력해도 열리고, 표시하던 선택값 대신 입력한 글자로 새로 검색합니다.'],
    ['문자 입력','검색창이 없는 트리거','이름으로 이동','닫혀 있으면 목록을 열고, 입력한 문자로 시작하는 다음 유효 옵션을 활성 옵션으로 만듭니다. Enter·Space를 눌러야 선택합니다. 0.5초 안에 이어 입력하면 단어로 찾고, 같은 문자를 반복하면 그 문자로 시작하는 옵션을 차례로 이동합니다. 한글은 ㅎ, ㅏ, ㄴ처럼 누른 순서대로 비교하며, 자판이 영문이어도 같은 글쇠의 한글 이름을 찾습니다.'],
    ['Home / End','열린 트리거','처음·마지막','처음 또는 마지막 유효 옵션으로 이동합니다. 검색창에서는 텍스트 커서의 기본 동작을 유지합니다.'],
    ['한글 조합 중 Enter·방향키','검색창','입력기 우선','조합 중인 키는 입력기가 처리하므로 옵션을 확정하거나 활성 항목을 옮기지 않으며 검색어와 목록을 유지합니다. 다시 시도도 실행하지 않습니다. 조합을 마친 뒤 따로 누른 Enter·방향키부터 목록을 조작합니다.'],
    ['한글 조합 중 낱글자','검색창','이전 결과 유지','ㄱ처럼 아직 음절이 되지 않은 글자를 조합하는 동안에는 직전 결과와 활성 항목을 유지하고, 기처럼 음절이 되면 바로 결과를 좁힙니다. 낱글자인 채 조합을 마치면 적힌 그대로 검색합니다. 초성 검색은 지원하지 않습니다. 서버 검색의 onQueryChange에는 조합 중인 글자도 그때그때 전달합니다.'],
    ['Enter · 검색 실패','검색창','다시 시도','searchStatus가 error이고 onRetry가 있으면 같은 검색어로 다시 요청합니다. 검색 중에는 Enter로 확정할 옵션이 없고 폼도 제출하지 않습니다. 새 결과가 도착하면 첫 번째 선택 가능 결과가 활성 옵션이 됩니다.'],
    ['↓ · 다음 결과','hasMore인 목록','더 불러오기','마지막에서 다섯 번째 이내의 옵션으로 이동하면 다음 결과를 요청합니다. 마지막 옵션에서는 처음으로 돌아가지 않고 머물며, 결과가 도착하면 이어서 이동합니다. 불러오기에 실패하면 검색창의 Tab으로 다시 시도 버튼에 이동합니다.'],
    ['Escape / Tab','옵션 목록','취소·이동','Escape는 목록을 닫고 트리거(SearchSelect는 검색창)로 포커스를 복원하며 목록을 다시 열지 않습니다. Tab은 목록을 닫고 다음 컨트롤로 이동합니다. allowCustomValue를 지정한 SearchSelect에서 Tab은 입력한 문구를 값으로 남깁니다. showSelectAll이면 팝업 검색창의 Tab이 검색어 지우기·검색 결과 일괄 버튼으로, 검색 실패 중이면 다시 시도 버튼까지 이동하고, 마지막 버튼에서 Tab을 누르면 목록을 닫습니다. Shift+Tab은 검색창으로 돌아갑니다.'],
    ['Enter / Space · 버튼','지우기·일괄·다시 시도 버튼','실행','선택 지우기·모두 지우기를 실행한 버튼이 사라지거나 비활성화되면 트리거(SearchSelect는 검색창)로 포커스를 옮기며 목록은 열지 않습니다. 다른 요소로 이미 이동했거나 부모가 값을 바꾼 경우에는 포커스를 옮기지 않습니다. 검색 결과 일괄 버튼은 실행 뒤에도 포커스와 목록을 유지합니다. 다시 시도 버튼은 실행하면 검색어를 유지한 채 검색창으로 포커스를 돌려줍니다.'],
    ['도움말·오류 안내','실제 트리거·검색 입력','설명 연결','helperText·error와 aria-describedby로 전달한 설명을 함께 연결합니다. 오류는 색상과 문구로 표시하며, 부모의 검증 동작에서 필요할 때 ref로 포커스를 이동하세요.'],
  ]} /></Section>
  <Section id="select-styles" title="스타일" description="입력과 팝업은 같은 테마·크기 토큰을 사용합니다."><ReferenceTable label="Select 스타일" rows={[
    ...sharedStyles,
    ['classNames.trigger / popup / option','앱 클래스','undefined','내부 선택자 대신 이 클래스에 공개 토큰이나 레이아웃을 지정합니다. 변수는 해당 요소와 하위 요소에 상속되고 같은 Select의 다른 부분에는 적용되지 않습니다. popup의 --ids-field-bg는 팝업 안 검색창에만 적용되며 팝업 배경은 --ids-surface-raised를 유지합니다.'],
    ['classNames.helperText / error','앱 클래스','undefined','오류 문구와 연결된 ID, aria-describedby·aria-invalid는 유지됩니다. error는 기본형·검색형·태그형의 오류 경계를 함께 표시합니다.'],
  ]} /></Section>
</>;}
