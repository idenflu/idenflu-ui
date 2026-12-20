import { Section } from "../../../components/Section";
import { publicAPINote } from "../../../public-api";
import { ReferenceTable, fieldProps } from "../field-api-table";

export function DatePickerAPIReference() {return <>
  <Section id="date-props" title="속성 · DatePicker / DateRangePicker" description="시간대 없는 날짜 문자열을 사용합니다. Date 객체나 타임스탬프를 직접 전달하지 않습니다."><p className="site-caption">{publicAPINote}</p><ReferenceTable label="Date picker 공통 속성" contracts={['DatePicker','DateRangePicker']} rows={[
    ...fieldProps,
    ['variant',"'default'",'입력 영역의 스타일입니다. default는 기존 테두리, fill은 채운 배경과 투명한 테두리입니다. DatePicker는 입력과 달력 열기 버튼을, DateRangePicker는 시작일·구분자·종료일·버튼을 하나의 영역으로 채웁니다. 마우스를 올리면 테두리만 강조하고 입력에 포커스하면 포커스 링을 표시합니다. 달력 스타일과 키보드 조작은 같습니다.'],
  ]} /><ReferenceTable label="Date picker 날짜 속성" contracts={['DatePicker','DateRangePicker']} rows={[
    ['value / defaultValue','null / [null, null]','단일 DateValue는 YYYY-MM-DD 문자열 또는 null입니다. 범위 DateRangeValue는 readonly [DateValue, DateValue]입니다. value는 부모 제어, defaultValue는 비제어 초기값입니다. value가 undefined일 때만 defaultValue를 사용하며 제어형의 null은 빈 값입니다.'],
    ['onValueChange','undefined','직접 입력 또는 달력 선택에서 확정된 날짜나 범위를 전달합니다. 범위의 첫 날짜 선택은 [시작일, null]을 전달합니다.'],
    ['min / max','제한 없음','YYYY-MM-DD 형식의 포함 경계입니다. 잘못된 날짜·형식 또는 min > max는 RangeError를 발생시킵니다.'],
    ['startLabel / endLabel',"locale의 startLabel / endLabel · '시작일' / '종료일'",'DateRangePicker의 각 입력 이름입니다. 같은 페이지에 기간 선택이 여러 개라면 용도가 드러나는 라벨을 지정하세요. 지정하면 messages와 LocaleProvider보다 우선합니다.'],
    ['messages','LocaleProvider의 datePicker 문구','이 필드에만 적용할 문구와 날짜 표시 함수입니다. 전달한 항목만 바꾸고 나머지는 가장 가까운 LocaleProvider 값을 사용합니다. 날짜 값·입력 형식·FormData는 바꾸지 않습니다.'],
    ['endInputRef','undefined','DateRangePicker의 종료 input을 가리킵니다. 표준 ref는 시작 input이며 두 입력의 오류 포커스를 따로 제어할 수 있습니다.'],
    ['name','undefined','단일은 name으로, 범위는 name-start와 name-end 두 항목으로 제출됩니다. 예: name="trip" → trip-start / trip-end.'],
  ]} /></Section>
  <Section id="date-locale-api" title="언어 설정 · LocaleProvider" description="LocaleProvider 아래에 있는 컴포넌트는 기본 문구와 날짜 표시를 공유합니다. 날짜·시간·일시 선택, 알림, 입력 필드(TextField, NumberField, FileUpload, Select 계열), Pagination, Tabs, Slides, Table, DataGrid, DataState, CodeBlock, Spinner, Chip의 내장 문구가 대상입니다. 생략하면 기존 한국어 문구와 표시를 그대로 사용합니다."><ReferenceTable label="LocaleProvider 속성" contracts="LocaleProvider" rows={[
    ['locale',"상위 LocaleProvider 또는 'ko'",'BCP 47 언어 태그입니다. ko와 en은 문구와 날짜 표시를 모두 제공합니다. 그 밖의 언어는 월·요일·날짜 이름을 Intl로 표시하고 문구는 messages로 전달하지 않으면 한국어를 유지합니다. 서버와 브라우저에서 같은 결과가 나오도록 UTC 기준으로 표시합니다.'],
    ['messages','undefined','바꿀 문구만 그룹별로 전달합니다. 그룹은 datePicker, timePicker, dateTimePicker, toast, field, select, numberField, fileUpload, pagination, tabs, table, codeBlock, spinner, chip, slides, dataGrid, dataState입니다. 이름이 들어가는 문구는 clearLabel(label)처럼 함수로 전달합니다. 빠진 항목은 같은 locale의 기본 문구 또는 상위 LocaleProvider 값을 사용합니다. formatMonth(year, month)·formatDay(year, month, day)의 month는 1-12입니다. weekdays는 일요일부터 7개이며 주 시작 요일은 일요일로 고정입니다.'],
    ['children','undefined','언어 설정을 적용할 영역입니다. 같은 페이지에서 영역마다 다른 언어를 사용할 수 있습니다.'],
  ]} /><ReferenceTable label="문구 우선순위" rows={[
    ['1. 개별 속성','startLabel · endLabel · closeLabel · label · error','—','컴포넌트에 직접 지정한 이름과 오류 문구가 가장 우선합니다. ToastProvider의 label은 알림 영역 이름입니다.'],
    ['2. 컴포넌트 messages','Partial<DatePickerMessages>','undefined','DatePicker, DateRangePicker 한 개에만 적용합니다. 전달한 항목만 바꿉니다.'],
    ['3. 가까운 LocaleProvider','messages','undefined','가장 가까운 LocaleProvider의 messages입니다. locale 없이 중첩하면 상위 언어와 문구를 이어받고 전달한 항목만 덮어씁니다.'],
    ['4. 상위 LocaleProvider','locale · messages','—','중첩한 LocaleProvider에 locale을 지정하면 상위 messages를 이어받지 않고 그 언어의 기본 문구부터 다시 시작합니다.'],
    ['5. 기본 문구',"'ko' · 'en'",'ko','locale의 기본 문구입니다. 지원하지 않는 언어의 문구와 LocaleProvider가 없을 때는 한국어를 사용합니다.'],
  ]} /></Section>
  <Section id="date-events" title="이벤트와 날짜 처리" description="직접 입력과 달력 선택 모두 같은 날짜·범위 검증을 사용합니다."><ReferenceTable label="Date picker 이벤트" rows={[
    ['onValueChange','(value: DateValue) => void 또는 (value: DateRangeValue) => void','undefined','직접 입력은 Enter·포커스 이탈 시 정규화해 확정합니다. 유효하지 않은 날짜·범위는 오류를 표시하고 확정하지 않습니다.'],
    ['기간의 중간 상태','[시작일, null]','첫 날짜 선택','달력에서 첫 날짜를 선택해도 콜백이 발생합니다. 종료일을 고르면 완성된 범위를 전달하며 먼저 고른 날짜보다 이르면 순서를 정리합니다. required 범위는 두 날짜가 있어야 제출할 수 있습니다.'],
    ['달력 선택·지우기','즉시 반영','—','단일 날짜와 완성된 범위는 선택 즉시 반영합니다. 별도 확인·취소 단계가 없으며, Escape·바깥 클릭은 이미 반영한 선택을 되돌리지 않습니다. 지우기는 null 또는 [null, null]을 전달합니다.'],
    ['입력 형식','날짜 문자열','—','YYYY-MM-DD 외에 8자리 숫자와 점·슬래시 구분 입력도 허용하며 확정값은 YYYY-MM-DD입니다. API의 min·max는 표준 형식만 사용합니다.'],
    ['FormData / 초기화','get(name) / form.reset()','name 필요','FormData는 현재 입력 문자열이며 빈 값은 빈 문자열입니다. 요청에서는 부모의 확정값을 사용해 null을 구분하세요. 비제어는 초기값으로 복원하고, 제어는 부모 상태와 필요시 revision key를 함께 초기화합니다.'],
    ['시간대 변환','YYYY-MM-DD','날짜 전용','날짜만 저장한다면 문자열을 유지하세요. UTC를 뜻하는 Z를 붙이거나 Date로 바꿔 날짜가 이동하지 않도록 합니다. 일시 입력이 필요하면 Datetime picker를 사용하세요.'],
  ]} /></Section>
  <Section id="date-keyboard" title="키보드" description="달력 버튼을 실행하면 선택 날짜 또는 현재 기준 날짜에 포커스합니다."><ReferenceTable label="Date picker 키보드" rows={[
    ['Enter','날짜 입력','정규화·확정','입력한 날짜를 검증·확정하고 폼의 암묵적 제출을 막습니다.'],
    ['Enter / Space','달력 버튼·날짜 버튼','열기·선택','달력을 열거나 포커스된 날짜를 선택합니다.'],
    ['← / → · ↑ / ↓','달력 날짜','하루·한 주','하루 또는 한 주 단위로 이동하며 허용 범위를 따릅니다.'],
    ['Home / End','달력 날짜','주 처음·끝','일요일 또는 토요일로 이동합니다.'],
    ['PageUp / PageDown · Shift','달력 날짜','월·연도 이동','한 달씩 이동하며 Shift와 함께 누르면 1년씩 이동합니다.'],
    ['Escape / Tab','달력','닫기·기본 탐색','Escape는 달력을 닫고 달력 열기 버튼으로 포커스를 복원합니다. Tab은 입력·달력 컨트롤의 기본 순서를 따릅니다.'],
  ]} /></Section>
  <Section id="date-styles" title="스타일" description="단일 선택과 범위 선택은 동일한 테마·크기 토큰을 공유합니다."><ReferenceTable label="Date picker 스타일" rows={[
    ['size / className / classNames','지원 속성','md / undefined / undefined','크기는 size로, 배치와 스타일 조정은 바깥 요소의 className으로 지정합니다. 라벨·입력·문구는 classNames의 label·input·helperText·error로 지정합니다.'],
    ['--control-height / --control-padding-inline','공유 크기 토큰','현재 크기','입력 높이와 좌우 여백입니다.'],
    ['--surface-raised / --surface-selected / --focus','공유 색상 토큰','현재 테마','입력과 달력의 배경, 범위 배경, 포커스 표시에 사용합니다.'],
    ['.idsDatePicker-body / .idsField-group / .idsDatePicker-rangeGroup','CSS 선택자','컴포넌트 내부','입력 래퍼, 필드 그룹, 범위 필드 그룹입니다.'],
    ['.idsDatePicker-popup / .idsDatePicker-day','CSS 선택자','컴포넌트 내부','달력과 날짜 버튼입니다. 날짜 버튼의 data-in-range와 data-preview-range는 확정 범위와 미리보기 범위를 표시합니다.'],
  ]} /></Section>
</>;}
