import { Section } from "../../../components/Section";
import { publicAPINote } from "../../../public-api";
import { ReferenceTable, fieldProps, focusProps, labelPositionProps } from "../field-api-table";
import { fieldStyleRows } from "../field-styles";

export function NumberFieldAPIReference() {return <>
  <Section id="number-props" title="속성 · NumberField" description="정밀도 보존을 위해 숫자 값을 number가 아닌 문자열 또는 null로 다룹니다."><p className="site-caption">{publicAPINote}</p><ReferenceTable label="NumberField 공통 속성" contracts="NumberField" rows={[...fieldProps, ...focusProps, ...labelPositionProps]} /><ReferenceTable label="NumberField 숫자 속성" contracts="NumberField" rows={[
    ['value / defaultValue','null','쉼표·단위가 없는 10진 문자열 또는 빈 값 null입니다. value는 제어 상태, defaultValue는 비제어 초기값입니다. value가 undefined일 때만 defaultValue를 사용하며 제어형의 null은 빈 값입니다.'],
    ['onValueChange','undefined','Enter·포커스 이탈·증감에서 검증을 통과한 10진 문자열 또는 null을 전달합니다. changeOnInput을 켜면 입력 중에도 전달합니다. 증감 버튼이나 방향키를 누르고 있으면 단계마다 호출합니다. 확정된 값과 숫자가 같으면 호출하지 않습니다. 표시값의 천 단위 쉼표는 포함하지 않습니다.'],
    ['placeholder','undefined','값이 없을 때 보여 줄 입력 안내입니다.'],
    ['hideStepper','false','증감 버튼과 그 자리를 없앱니다. 방향키와 PageUp·PageDown은 그대로 동작합니다.'],
    ['changeOnInput','false','입력할 때마다 유효한 변경값을 onValueChange에 전달합니다. 지우면 null을 전달합니다. 글자 조합 중이거나 값이 유효하지 않으면 기다립니다.'],
    ['decimals','0','허용 소수 자릿수입니다. "any"는 소수 자릿수를 제한하지 않습니다. 정수값은 0~6으로 제한하며 비정수는 0으로 처리합니다. 초과 자릿수는 반올림하지 않고 오류로 표시합니다. decimals나 grouping을 바꾸면 현재 입력을 새 형식으로 다시 표시하며, 자릿수를 줄여도 기존 값을 반올림하지 않고 그대로 검증합니다.'],
    ['min / max','제한 없음','경계를 포함하는 허용 범위입니다. 부호와 소수는 가능하며 쉼표·지수 표기는 지원하지 않습니다.'],
    ['step',"'1'",'증감 버튼과 방향키로 바꾸는 단위입니다. 양수이며 decimals 안에서 표현할 수 있어야 합니다. min·max·step의 잘못된 설정은 RangeError를 발생시킵니다.'],
    ['grouping','false','표시값에 천 단위 쉼표를 사용합니다. 입력하는 동안에도 쉼표를 세 자리마다 다시 맞추고 커서는 입력하던 숫자 뒤에 둡니다. 쉼표 앞뒤에서 지우면 옆의 숫자를 지우며, 실행 취소와 다시 실행은 입력한 순서를 따릅니다. 붙여 넣은 값에 1,,2처럼 이어진 쉼표나 소수점 뒤의 쉼표가 있으면 오류입니다. grouping을 켜지 않은 필드는 붙여 넣은 1,234처럼 세 자리마다 정확히 나뉜 값만 받아 1234로 정리합니다. 빈칸으로 세 자리씩 나눈 1 234 567과 전각 숫자 １２３도 같은 숫자로 읽습니다. onValueChange의 값에는 쉼표가 없습니다. FormData에는 입력창의 표시 문자열이 들어갑니다.'],
    ['alignment',"'end'",'입력값을 start, center, end 중 하나로 정렬합니다.'],
    ['variant',"'default'",'default는 기존 테두리 스타일입니다. fill은 숫자·단위·증감 버튼을 하나의 채운 영역으로 표시합니다. 읽기 전용은 기본형과 같은 옅은 배경과 테두리로 표시합니다. 입력이 비활성일 때만 필드 전체를 흐리게 표시하며, 최솟값·최댓값에서 증감 버튼 하나만 비활성화되어도 필드는 그대로입니다.'],
    ['prefix','undefined','입력값 앞에 표시하는 장식 콘텐츠입니다. 클릭하면 입력에 포커스합니다.'],
    ['suffix','undefined','입력값 뒤, unit 앞에 표시하는 콘텐츠입니다. 입력의 접근성 설명에 연결됩니다.'],
    ['unit','undefined','증감 버튼 앞에 표시하는 단위입니다. 입력의 접근성 설명에 연결됩니다. 필드에 표시한 unit과 문자열 prefix·suffix는 숫자와 함께 입력하거나 붙여 넣어도 됩니다. 원이나 ₩를 표시한 필드는 25,000원과 ₩25,000을 모두 25000으로 읽습니다. 표시하지 않은 단위는 다른 금액일 수 있어 오류로 안내합니다. suffix와 unit은 폼 제출값에 포함하지 않습니다.'],
    ['selectOnFocus','false','포커스를 처음 받으면 전체 값을 선택합니다. 이미 포커스된 상태의 커서 이동과 텍스트 드래그 선택은 유지합니다.'],
  ]} /></Section>
  <Section id="number-events" title="이벤트와 값 확정" description="키를 입력할 때의 임시 문자열과 검증을 통과한 확정값을 구분합니다."><ReferenceTable label="NumberField 이벤트" rows={[
    ['onValueChange','(value: string | null) => void','undefined','포커스 이탈·Enter·증감 동작에서 유효한 값을 확정해 전달합니다. 빈 값은 null이며 형식·범위 오류가 있으면 확정하지 않습니다. 고치지 않고 지나가거나 1000.10과 1000.1처럼 숫자가 같으면 호출하지 않습니다. 부모가 변경을 반영하지 않은 제어 필드에서 같은 값을 다시 입력하면 다시 호출합니다. 입력할 때마다 호출하는 onChange 속성은 제공하지 않습니다.'],
    ['오류 표시 시점','포커스 이탈 시','—','Tab으로 이동하면 바로 표시합니다. 마우스나 터치로 다른 곳을 누르면 값은 바로 확정하고 오류는 손을 뗀 뒤 표시해, 누르고 있는 버튼이 밀려나지 않게 합니다. 외부 error는 기다리지 않습니다.'],
    ['제어 / 비제어','value 또는 defaultValue','선택 사항','value 사용 시 부모 상태를 갱신하세요. 비제어 form.reset()은 초기 표시값을 복원합니다. 제어 초기화는 부모 값과 필요할 경우 예제의 revision key로 임시 입력까지 복원합니다.'],
    ['FormData와 요청 값','표시 문자열 / 확정 문자열','name 필요','grouping일 때 FormData는 12,500.5 같은 문자열입니다. 정확한 금액 요청에는 onValueChange로 보관한 12500.5 문자열을 사용하세요. 큰 정수·금액을 무조건 Number로 변환하지 마세요.'],
    ['증감과 범위','step 단위·경계 포함','—','증감 결과는 min·max 안으로 제한합니다. 직접 입력한 범위 초과값은 자동 보정하지 않고 오류로 표시합니다.'],
    ['증감 버튼 누르고 있기','0.4초 뒤부터, 0.12 → 0.08 → 0.05초 간격','—','짧게 누르면 1 step만 바뀌고, 누르고 있으면 마우스와 터치에서 계속 바뀝니다. 간격은 누르기 시작해 1초 전에는 0.12초, 1초부터 2초 전까지는 0.08초, 2초부터는 0.05초(초당 최대 20번)입니다. 빨라져도 한 번에 바뀌는 크기는 step 그대로이며, 다시 누르면 처음 속도부터 시작합니다. 손을 떼거나 포인터가 버튼을 벗어나거나 터치가 스크롤로 바뀌거나 창이 포커스를 잃으면 멈춥니다. min·max에 도달하거나 필드가 disabled·readOnly로 바뀌거나 사라져도 멈춥니다. 숫자가 아닌 입력은 오류를 표시하고 반복하지 않습니다. 어떤 이유로 멈추든 이미 바뀐 값을 원래대로 되돌리지 않습니다. 단계마다 onValueChange를 호출하므로, 값이 바뀔 때마다 서버에 요청하는 앱은 요청을 모아 보내거나 마지막 값만 보내세요. 제어 필드는 부모가 갱신한 value에서 다음 단계를 계산하며, 갱신하지 않으면 값은 그대로이고 같은 값을 다시 전달합니다.'],
    ['증감 버튼 배치','마우스: 위아래 / 터치: 좌우','—','마우스 환경에서는 입력값과 단위가 들어갈 폭을 확보하도록 두 버튼을 위아래로 쌓습니다. 터치 환경(pointer: coarse)에서는 필드 높이의 정사각형 두 개를 좌우로 둡니다. 어느 환경에서든 값을 직접 입력하거나 방향키와 PageUp, PageDown으로 조절할 수 있습니다.'],
  ]} /></Section>
  <Section id="number-keyboard" title="키보드" description="IME 조합 중에는 값 확정과 증감을 실행하지 않습니다."><ReferenceTable label="NumberField 키보드" rows={[
    ['↑ / ↓','입력 필드','step 증감','1 step씩 증감하며 범위 안으로 제한합니다.'],
    ['Enter / Space','증감 버튼','step 증감','버튼의 기본 키보드 동작대로 실행할 때마다 1 step씩 증감합니다.'],
    ['PageUp / PageDown','입력 필드','10 × step','10 step씩 증감합니다.'],
    ['Enter / 포커스 이탈','입력 필드','검증·확정','형식과 범위를 검증하고 값을 확정합니다. Enter는 폼의 암묵적 제출을 막습니다.'],
    ['Tab / Shift+Tab','입력·증감 버튼','기본 탐색','입력과 사용 가능한 증감 버튼을 이동합니다. readOnly와 disabled는 증감할 수 없습니다.'],
  ]} /></Section>
  <Section id="number-styles" title="스타일" description="텍스트 필드와 동일한 테두리·호버·포커스 토큰을 사용합니다."><ReferenceTable label="NumberField 스타일" rows={[
    ['size / className / classNames','지원 속성','md / undefined / undefined','크기는 size로 지정합니다. className은 라벨·입력·문구를 감싼 바깥 요소에, classNames는 label·input·helperText·error 요소에 붙습니다.'],
    ['--ids-control-base-height / --ids-space-03 / --ids-icon-size','공유 크기 토큰','현재 크기 토큰','입력 높이, 좌우 여백, 아이콘 크기입니다.'],
    ...fieldStyleRows,
    ['--ids-control-radius / --ids-focus','공통 컨트롤 토큰','0 / 테마별 Blue','모서리 반경과 키보드 포커스 링 색입니다. Button·TextField·Select와 같은 변수를 사용합니다.'],
  ]} /></Section>
</>;}
