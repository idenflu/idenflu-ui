import { Section } from "../../../components/Section";
import { publicAPINote } from "../../../public-api";
import { ReferenceTable, fieldProps, focusProps } from "../field-api-table";

export function NumberFieldAPIReference() {return <>
  <Section id="number-props" title="속성 · NumberField" description="정밀도 보존을 위해 숫자 값을 number가 아닌 문자열 또는 null로 다룹니다."><p className="site-caption">{publicAPINote}</p><ReferenceTable label="NumberField 공통 속성" contracts="NumberField" rows={[...fieldProps, ...focusProps]} /><ReferenceTable label="NumberField 숫자 속성" contracts="NumberField" rows={[
    ['value / defaultValue','null','쉼표·단위가 없는 10진 문자열 또는 빈 값 null입니다. value는 제어 상태, defaultValue는 비제어 초기값입니다. value가 undefined일 때만 defaultValue를 사용하며 제어형의 null은 빈 값입니다.'],
    ['onValueChange','undefined','Enter·포커스 이탈·증감에서 검증을 통과한 10진 문자열 또는 null을 전달합니다. 확정된 값과 숫자가 같으면 호출하지 않습니다. 표시값의 천 단위 쉼표는 포함하지 않습니다.'],
    ['decimals','0','허용 소수 자릿수입니다. 정수값은 0~6으로 제한하며 비정수는 0으로 처리합니다. 초과 자릿수는 반올림하지 않고 오류로 표시합니다. decimals나 grouping을 바꾸면 현재 입력을 새 형식으로 다시 표시하며, 자릿수를 줄여도 기존 값을 반올림하지 않고 그대로 검증합니다.'],
    ['min / max','제한 없음','경계를 포함하는 허용 범위입니다. 부호와 소수는 가능하며 쉼표·지수 표기는 지원하지 않습니다.'],
    ['step',"'1'",'증감 단위입니다. 양수이며 decimals 안에서 표현할 수 있어야 합니다. min·max·step의 잘못된 설정은 RangeError를 발생시킵니다.'],
    ['grouping','false','표시값에 천 단위 쉼표를 사용합니다. 12,5000처럼 숫자를 더하거나 지워 쉼표 자리가 어긋나도 값을 확정할 때 125,000으로 다시 정리합니다. 1,,2처럼 이어진 쉼표와 소수점 뒤의 쉼표는 오류입니다. grouping을 켜지 않은 필드는 붙여 넣은 1,234처럼 세 자리마다 정확히 나뉜 값만 받아 1234로 정리합니다. onValueChange의 값에는 쉼표가 없습니다. FormData에는 입력창의 표시 문자열이 들어갑니다.'],
    ['labelPosition',"'top'",'라벨을 입력 위(top) 또는 왼쪽(left)에 배치합니다. left에서는 도움말과 오류를 입력 아래에 맞춥니다. 화면이 600px 이하이면 왼쪽 라벨도 입력 위에 표시됩니다.'],
    ['alignment',"'end'",'입력값을 start, center, end 중 하나로 정렬합니다.'],
    ['variant',"'default'",'default는 기존 테두리 스타일입니다. fill은 숫자·단위·증감 버튼을 하나의 채운 영역으로 표시합니다. 입력이 비활성일 때만 필드 전체를 흐리게 표시하며, 최솟값·최댓값에서 증감 버튼 하나만 비활성화되어도 필드는 그대로입니다.'],
    ['prefix','undefined','입력값 앞에 표시하는 장식 콘텐츠입니다. 클릭하면 입력에 포커스합니다.'],
    ['suffix','undefined','입력값 뒤, unit 앞에 표시하는 콘텐츠입니다. 입력의 접근성 설명에 연결됩니다.'],
    ['unit','undefined','증감 버튼 앞에 표시하는 단위입니다. 입력의 접근성 설명에 연결됩니다. suffix와 unit은 폼 제출값에 포함하지 않습니다.'],
    ['selectOnFocus','false','포커스를 처음 받으면 전체 값을 선택합니다. 이미 포커스된 상태의 커서 이동과 텍스트 드래그 선택은 유지합니다.'],
  ]} /></Section>
  <Section id="number-events" title="이벤트와 값 확정" description="키를 입력할 때의 임시 문자열과 검증을 통과한 확정값을 구분합니다."><ReferenceTable label="NumberField 이벤트" rows={[
    ['onValueChange','(value: string | null) => void','undefined','포커스 이탈·Enter·증감 동작에서 유효한 값을 확정해 전달합니다. 빈 값은 null이며 형식·범위 오류가 있으면 확정하지 않습니다. 고치지 않고 지나가거나 1000.10과 1000.1처럼 숫자가 같으면 호출하지 않습니다. 부모가 변경을 반영하지 않은 제어 필드에서 같은 값을 다시 입력하면 다시 호출합니다. 입력할 때마다 호출하는 onChange 속성은 제공하지 않습니다.'],
    ['오류 표시 시점','포커스 이탈 시','—','Tab으로 이동하면 바로 표시합니다. 마우스나 터치로 다른 곳을 누르면 값은 바로 확정하고 오류는 손을 뗀 뒤 표시해, 누르고 있는 버튼이 밀려나지 않게 합니다. 외부 error는 기다리지 않습니다.'],
    ['제어 / 비제어','value 또는 defaultValue','선택 사항','value 사용 시 부모 상태를 갱신하세요. 비제어 form.reset()은 초기 표시값을 복원합니다. 제어 초기화는 부모 값과 필요할 경우 예제의 revision key로 임시 입력까지 복원합니다.'],
    ['FormData와 요청 값','표시 문자열 / 확정 문자열','name 필요','grouping일 때 FormData는 12,500.5 같은 문자열입니다. 정확한 금액 요청에는 onValueChange로 보관한 12500.5 문자열을 사용하세요. 큰 정수·금액을 무조건 Number로 변환하지 마세요.'],
    ['증감과 범위','step 단위·경계 포함','—','증감 결과는 min·max 안으로 제한합니다. 직접 입력한 범위 초과값은 자동 보정하지 않고 오류로 표시합니다.'],
    ['증감 버튼 배치','마우스: 위아래 / 터치: 좌우','—','마우스 환경에서는 입력값과 단위가 들어갈 폭을 확보하도록 두 버튼을 위아래로 쌓습니다. 터치 환경(pointer: coarse)에서는 필드 높이의 정사각형 두 개를 좌우로 둡니다. 어느 환경에서든 값을 직접 입력하거나 방향키와 PageUp, PageDown으로 조절할 수 있습니다.'],
  ]} /></Section>
  <Section id="number-keyboard" title="키보드" description="IME 조합 중에는 값 확정과 증감을 실행하지 않습니다."><ReferenceTable label="NumberField 키보드" rows={[
    ['↑ / ↓','입력 필드','step 증감','1 step씩 증감하며 범위 안으로 제한합니다.'],
    ['PageUp / PageDown','입력 필드','10 × step','10 step씩 증감합니다.'],
    ['Enter / 포커스 이탈','입력 필드','검증·확정','형식과 범위를 검증하고 값을 확정합니다. Enter는 폼의 암묵적 제출을 막습니다.'],
    ['Tab / Shift+Tab','입력·증감 버튼','기본 탐색','입력과 사용 가능한 증감 버튼을 이동합니다. readOnly와 disabled는 증감할 수 없습니다.'],
  ]} /></Section>
  <Section id="number-styles" title="스타일" description="텍스트 필드와 동일한 테두리·호버·포커스 토큰을 사용합니다."><ReferenceTable label="NumberField 스타일" rows={[
    ['size / className / classNames','지원 속성','md / undefined / undefined','크기는 size로 지정합니다. className은 라벨·입력·문구를 감싼 바깥 요소에, classNames는 label·input·helperText·error 요소에 붙습니다.'],
    ['--control-height / --control-padding-inline / --icon-size','공유 크기 토큰','현재 크기 토큰','입력 높이, 좌우 여백, 아이콘 크기입니다.'],
    ['--field-label-width','CSS 변수','120px','왼쪽 라벨 열의 너비입니다.'],
    ['--field-bg / --field-fill-bg / --field-border / --field-border-hover / --field-text','필드 공개 토큰','현재 테마','입력 영역의 배경·fill 배경·기본 테두리·호버 테두리·값 글자색입니다. 포커스·오류·비활성·읽기 전용은 공통 상태 색을 유지합니다. 루트나 상위 영역에 지정하세요.'],
    ['--control-radius / --focus','공통 컨트롤 토큰','0 / 테마별 Blue','모서리 반경과 키보드 포커스 링 색입니다. Button·TextField·Select와 같은 변수를 사용합니다.'],
    ['.idsNumberField-root / .idsNumberField-body / .idsNumberField-control / .idsNumberField-input / .idsNumberField-stepper','CSS 선택자','컴포넌트 내부','루트, 컨트롤과 메시지를 감싸는 영역, 컨트롤, 실제 입력, 증감 버튼 영역입니다.'],
    ['.idsNumberField-prefix / .idsNumberField-suffix / .idsNumberField-unit','CSS 선택자','컴포넌트 내부','입력값 앞뒤의 콘텐츠와 단위입니다.'],
    ['.idsNumberField-label / .idsNumberField-helper / .idsNumberField-error','CSS 선택자','컴포넌트 내부','라벨, 도움말, 오류 문구입니다.'],
  ]} /></Section>
</>;}
