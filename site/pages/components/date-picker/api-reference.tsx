import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { publicAPINote } from "../../../public-api";
import { ReferenceTable, focusProps, labelPositionProps, pickerProps } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";
import { fieldStyleRows } from "../field-styles";

export function DatePickerAPIReference() {return <>
  <Section id="date-props" part="React API" title="속성 · DatePicker / DateRangePicker" description="시간대 없는 날짜 문자열을 사용합니다. Date 객체나 타임스탬프를 직접 전달하지 않습니다."><p className="site-caption">{publicAPINote}</p><ReferenceTable label="DatePicker 공통 속성" contracts={['DatePicker','DateRangePicker']} rows={[
    ...pickerProps,
    ...focusProps,
    ...labelPositionProps,
    ['variant',"'default'",'입력 영역의 스타일입니다. default는 기존 테두리, fill은 채운 배경과 얇은 하단선입니다. 읽기 전용은 기본형과 같은 옅은 배경과 테두리로, 비활성은 하단선 없이 표시합니다. DatePicker는 입력과 달력 열기 버튼을, DateRangePicker는 시작일·구분자·종료일·버튼을 하나의 영역으로 채웁니다. 마우스를 올리면 전체 테두리를, 입력에 포커스하면 포커스 링을 표시합니다. 달력 스타일과 키보드 조작은 같습니다.'],
  ]} /><ReferenceTable label="DatePicker 날짜 속성" contracts={['DatePicker','DateRangePicker']} rows={[
    ['value / defaultValue','null / [null, null]','단일 DateValue는 YYYY-MM-DD 문자열 또는 null입니다. 범위 DateRangeValue는 readonly [DateValue, DateValue]입니다. value는 부모 제어, defaultValue는 비제어 초기값입니다. value가 undefined일 때만 defaultValue를 사용하며 제어형의 null은 빈 값입니다.'],
    ['onValueChange','undefined','직접 입력 또는 달력 선택에서 확정된 날짜나 범위를 전달합니다. 이미 확정된 값과 같으면 호출하지 않습니다. 범위의 첫 날짜 선택은 [시작일, null]을 전달합니다.'],
    ['min / max','제한 없음','YYYY-MM-DD 형식의 포함 경계입니다. 잘못된 날짜·형식 또는 min > max는 RangeError를 발생시킵니다.'],
    ['isDateDisabled','undefined','시간대 없는 YYYY-MM-DD 로컬 날짜를 받아 true를 반환하면 휴무일·마감일처럼 선택할 수 없는 날짜로 처리합니다. 달력에서는 비활성으로 표시해 클릭·터치·Enter·오늘 버튼으로 확정되지 않고, 직접 입력하면 Enter·포커스 이탈 시 오류를 표시하며 onValueChange로 전달하지 않고 폼 제출을 막습니다. min·max 밖의 날짜로는 호출하지 않으므로 두 조건을 모두 만족하는 날짜만 확정됩니다. 렌더링 중 호출하므로 빠르게 반환하세요. 생략하면 기존 동작과 같고, 제출 시점의 재확인은 앱에서 담당합니다.'],
    ['allowDisabledDatesInRange','false','DateRangePicker 전용입니다. 시작일과 종료일 사이에 isDateDisabled인 날짜가 있어도 되는지 정합니다. false이면 사이의 날짜까지 하루씩 확인해 그런 기간을 확정하거나 제출하지 않습니다. true여도 시작일과 종료일은 선택할 수 있는 날짜여야 합니다. isDateDisabled를 생략하면 영향이 없습니다.'],
    ['startLabel / endLabel',"locale의 startLabel / endLabel · '시작일' / '종료일'",'DateRangePicker의 각 입력 이름입니다. 같은 페이지에 기간 선택이 여러 개라면 용도가 드러나는 라벨을 지정하세요. 지정하면 messages와 LocaleProvider보다 우선합니다.'],
    ['messages','LocaleProvider의 datePicker 문구','이 필드에만 적용할 문구와 날짜 표시 함수입니다. 전달한 항목만 바꾸고 나머지는 가장 가까운 LocaleProvider 값을 사용합니다. 날짜 값·입력 형식·FormData는 바꾸지 않습니다.'],
    ['rangeLayout',"'auto'",'DateRangePicker 전용입니다. 시작일과 종료일 입력의 배치입니다. auto는 한 줄로 두고 필드 폭이 18em(기본 글자 크기 14px에서 252px)보다 좁으면 두 줄로 바꿉니다. inline은 폭과 관계없이 한 줄을 유지하며, 18em보다 좁으면 값이 입력 안에서 잘릴 수 있고 잘린 값은 입력 안을 가로로 스크롤해야 전체를 볼 수 있으므로 필드 폭을 18em 이상으로 확보하세요. 읽기 전용·비활성 필드는 전체 값이 보이도록 auto나 stacked를 권장합니다. stacked는 넓은 폭에서도 auto의 두 줄 배치를 사용합니다. 입력 이름, 포커스 순서, 달력 버튼과 값은 배치와 관계없이 같습니다.'],
    ['endInputRef','undefined','DateRangePicker의 종료 input을 가리킵니다. 표준 ref는 시작 input이며 두 입력의 오류 포커스를 따로 제어할 수 있습니다.'],
    ['name','undefined','단일은 name으로, 범위는 name-start와 name-end 두 항목으로 제출됩니다. 예: name="trip" → trip-start / trip-end.'],
  ]} /></Section>
  <Section id="date-locale-api" title="언어 설정 · LocaleProvider" description="LocaleProvider 아래에 있는 컴포넌트는 기본 문구와 날짜 표시를 공유합니다. 날짜·시간·일시 선택, 알림, 입력 필드(TextField, NumberField, FileUpload, Select 계열), Pagination, Tabs, Slides, Table, DataGrid, DataState, CodeBlock, Spinner, Chip의 내장 문구가 대상입니다. 생략하면 기존 한국어 문구와 표시를 그대로 사용합니다."><ReferenceTable label="LocaleProvider 속성" contracts="LocaleProvider" rows={[
    ['locale',"상위 LocaleProvider 또는 'ko'",'BCP 47 언어 태그입니다. ko와 en은 문구와 날짜 표시를 모두 제공합니다. 그 밖의 언어는 월·요일·날짜 이름을 Intl로 표시하고 문구는 messages로 전달하지 않으면 한국어를 유지합니다. 서버와 브라우저에서 같은 결과가 나오도록 UTC 기준으로 표시합니다.'],
    ['messages','undefined','바꿀 문구만 그룹별로 전달합니다. datePicker, colorPicker, splitButton, select, treeGrid, dataGrid 등 LocaleMessages의 그룹 이름을 씁니다. 이름이 들어가는 문구는 clearLabel(label)처럼 함수로 전달합니다. 빠진 항목은 같은 locale의 기본 문구 또는 상위 LocaleProvider 값을 사용합니다. formatMonth(year, month)·formatDay(year, month, day)의 month는 1-12입니다. weekdays는 일요일부터 7개이며 주 시작 요일은 일요일로 고정입니다. 달력 제목의 연도·월 버튼과 연도·월 목록은 formatYear(year)·formatMonthName(month)로 표시하고, 버튼 이름은 chooseYear(label)·chooseMonth(label), 목록의 이전·다음 버튼 이름은 previousYear·nextYear·previousYears·nextYears입니다. 월 목록 항목의 이름과 날짜 격자의 제목은 formatMonth를 사용하며, 제목 버튼은 formatMonth 결과가 연도로 시작하면 연도·월, 아니면 월·연도 순서로 놓습니다. isDateDisabled로 막힌 날짜를 입력했을 때의 오류는 DatePicker에서 datePicker.unavailableDate, DateRangePicker에서 unavailableRange(date), FileUpload 한도 안내와 사용량은 fileUpload의 tooManyFiles(max)·totalTooLarge(max)·countUsage(count, max)·sizeUsage(size, max)·formatSize(bytes)입니다. 이 항목을 전달하지 않은 기존 messages는 기본 문구를 사용합니다.'],
    ['requiredMark',"상위 LocaleProvider의 값, 없으면 field.required 문구",'영역 안의 모든 필수 필드와 선택 묶음의 라벨 옆에 표시할 내용입니다. 문자열이나 장식 아이콘을 전달하며, false·null은 표시와 여백을 없앱니다. 생략하거나 undefined를 전달하면 locale이나 messages를 새로 지정한 중첩 LocaleProvider도 상위 값을 이어받습니다. 화면 표시만 바꾸므로 messages의 field.required는 의미가 분명한 번역으로 유지하세요. CheckboxGroup은 이 번역을 필수 안내로 읽습니다.'],
    ['children','undefined','언어 설정을 적용할 영역입니다. 같은 페이지에서 영역마다 다른 언어를 사용할 수 있습니다.'],
  ]} /><ReferenceTable label="문구 우선순위" rows={[
    ['1. 개별 속성','startLabel · endLabel · closeLabel · label · error','—','컴포넌트에 직접 지정한 이름과 오류 문구가 가장 우선합니다. ToastProvider의 label은 알림 영역 이름입니다.'],
    ['2. 컴포넌트 messages','Partial<DatePickerMessages>','undefined','DatePicker, DateRangePicker 한 개에만 적용합니다. 전달한 항목만 바꿉니다.'],
    ['3. 가까운 LocaleProvider','messages','undefined','가장 가까운 LocaleProvider의 messages입니다. locale 없이 중첩하면 상위 언어와 문구를 이어받고 전달한 항목만 덮어씁니다.'],
    ['4. 상위 LocaleProvider','locale · messages','—','중첩한 LocaleProvider에 locale을 지정하면 상위 messages를 이어받지 않고 그 언어의 기본 문구부터 다시 시작합니다.'],
    ['5. 기본 문구',"'ko' · 'en'",'ko','locale의 기본 문구입니다. 지원하지 않는 언어의 문구와 LocaleProvider가 없을 때는 한국어를 사용합니다.'],
  ]} /><ReferenceTable label="필수 표시 우선순위" rows={[
    ['1. 개별 필드','requiredMark','undefined','필드나 선택 묶음 하나에만 적용합니다. false·null도 지정한 값이므로 공통 설정이 있어도 표시를 숨깁니다.'],
    ['2. 가까운 LocaleProvider','requiredMark','undefined','requiredMark를 지정한 가장 가까운 LocaleProvider의 값입니다.'],
    ['3. 현재 언어의 문구','messages.field.required',"'필수' · 'Required'",'requiredMark를 지정한 곳이 없을 때 표시합니다. 위의 문구 우선순위로 정한 번역을 사용합니다.'],
  ]} /></Section>
  <Section id="date-events" title="이벤트와 날짜 처리" description="직접 입력과 달력 선택 모두 같은 날짜·범위 검증을 사용합니다."><ReferenceTable label="DatePicker 이벤트" rows={[
    ['onValueChange','(value: DateValue) => void 또는 (value: DateRangeValue) => void','undefined','직접 입력은 Enter·포커스 이탈 시 정규화해 확정합니다. 유효하지 않은 날짜·범위는 오류를 표시하고 확정하지 않습니다. 고치지 않고 지나가거나 같은 날짜를 다시 고르면 호출하지 않습니다. 부모가 변경을 반영하지 않은 제어 필드에서 같은 값을 다시 입력하면 다시 호출합니다.'],
    ['오류 표시 시점','포커스 이탈 시','—','Tab으로 이동하면 바로 표시합니다. 마우스나 터치로 다른 곳을 누르면 값은 바로 확정하고 오류는 손을 뗀 뒤 표시해, 누르고 있는 버튼이 밀려나지 않게 합니다. 외부 error는 기다리지 않습니다.'],
    ['기간의 중간 상태','[시작일, null]','첫 날짜 선택','달력에서 첫 날짜를 선택해도 콜백이 발생합니다. 종료일을 고르면 완성된 범위를 전달하며 먼저 고른 날짜보다 이르면 순서를 정리합니다. required 범위는 두 날짜가 있어야 제출할 수 있습니다.'],
    ['시작일과 종료일 직접 입력','두 입력을 함께 검증','—','시작일과 종료일 입력 사이를 오가는 동안에는 빈 날짜나 순서 오류를 표시하지 않습니다. 두 입력을 벗어나거나 Enter를 누르거나 폼을 제출할 때 확인합니다.'],
    ['달력 선택·지우기','즉시 반영','—','단일 날짜와 완성된 범위는 선택 즉시 반영합니다. 별도 확인·취소 단계가 없으며, Escape·바깥 클릭은 이미 반영한 선택을 되돌리지 않습니다. 지우기는 null 또는 [null, null]을 전달합니다.'],
    ['연도·월 탐색','값 변경 없음','—','제목의 연도·월 버튼, 연도·월 목록, 이전·다음 버튼은 표시할 달만 바꾸며 입력값을 바꾸거나 onValueChange를 호출하지 않습니다. 기간 선택 중에는 시작일과 종료일 선택 단계를 유지합니다. 연도·월만 값으로 반환하지 않으며 날짜를 골라야 확정됩니다.'],
    ['min·max와 이동','비활성화','제한 없음','선택할 수 있는 날짜가 없는 연도·월 항목과, 그런 기간으로만 이동하는 이전·다음 버튼을 비활성화합니다. 일부 날짜만 허용되는 경계 월은 열 수 있고 허용된 첫날이나 마지막 날에 포커스합니다. 31일이나 윤년의 2월 29일에서 짧은 달로 옮기면 그 달의 마지막 날로 이동합니다. 오늘이 범위 밖이면 오늘 버튼을 비활성화합니다.'],
    ['isDateDisabled와 이동','aria-disabled','제한 없음','막힌 날짜는 disabled 대신 aria-disabled로 표시해 포커스를 받습니다. 한 달 전체가 막혀도 그 달을 열 수 있고 키보드로 다른 달로 이동하거나 Escape로 닫을 수 있습니다. 연도·월 목록과 이전·다음 버튼은 min·max만 따르며, 오늘이 막힌 날짜이면 오늘 버튼을 비활성화합니다. 선택값이나 직접 입력이 막힌 날짜로 바뀌면 오류를 표시하고, 허용된 날짜로 고치면 해제합니다.'],
    ['기간 안의 막힌 날짜','allowDisabledDatesInRange','false','시작일과 종료일은 항상 isDateDisabled가 아니어야 합니다. false이면 사이의 날짜도 확인합니다. 달력에서 시작일을 고른 뒤에는 막힌 날짜의 건너편도 aria-disabled로 표시합니다. 두 입력을 오가는 동안에는 오류를 표시하지 않고, 필드를 벗어나거나 Enter를 누르면 처음 걸리는 날짜를 오류로 알립니다.'],
    ['입력 형식','날짜 문자열','—','YYYY-MM-DD 외에 8자리 숫자, 점·슬래시 구분, 브라우저와 문서에서 복사한 2026. 12. 24.과 2026년 12월 24일, 전각 숫자도 허용하며 확정값은 YYYY-MM-DD입니다. 12/24나 261224처럼 연도가 네 자리가 아닌 입력은 오류로 안내합니다. API의 min·max는 표준 형식만 사용합니다.'],
    ['FormData / 초기화','get(name) / form.reset()','name 필요','FormData는 현재 입력 문자열이며 빈 값은 빈 문자열입니다. 요청에서는 부모의 확정값을 사용해 null을 구분하세요. 비제어는 초기값으로 복원하고, 제어는 부모 상태와 필요시 revision key를 함께 초기화합니다.'],
    ['시간대 변환','YYYY-MM-DD','날짜 전용','날짜만 저장한다면 문자열을 유지하세요. UTC를 뜻하는 Z를 붙이거나 Date로 바꿔 날짜가 이동하지 않도록 합니다. 일시 입력이 필요하면 DateTimePicker를 사용하세요.'],
  ]} /></Section>
  <Section id="date-keyboard" part="동작과 스타일" title="키보드" description="달력 버튼을 실행하면 선택 날짜 또는 현재 기준 날짜에 포커스합니다."><ReferenceTable label="DatePicker 키보드" rows={[
    ['Enter','날짜 입력','정규화·확정','입력한 날짜를 검증·확정하고 폼의 암묵적 제출을 막습니다.'],
    ['Enter / Space','달력 버튼·날짜 버튼','열기·선택','달력을 열거나 포커스된 날짜를 선택합니다.'],
    ['← / → · ↑ / ↓','달력 날짜','하루·한 주','하루 또는 한 주 단위로 이동하며 허용 범위를 따릅니다. isDateDisabled로 막힌 날짜에도 포커스가 이동하지만 Enter·Space로 선택되지 않습니다.'],
    ['Home / End','달력 날짜','주 처음·끝','일요일 또는 토요일로 이동합니다.'],
    ['PageUp / PageDown · Shift','달력 날짜','월·연도 이동','한 달씩 이동하며 Shift와 함께 누르면 1년씩 이동합니다.'],
    ['Enter / Space','연도·월 버튼','목록 열기·닫기','날짜 칸을 3열 4행의 연도 또는 월 목록으로 바꾸고 현재 연도·월에 포커스합니다. 같은 버튼을 다시 누르면 날짜 화면으로 돌아갑니다.'],
    ['← / → · ↑ / ↓ · Home / End','연도·월 목록','항목 이동','한 칸 또는 한 줄씩 이동하고 Home·End는 줄의 처음·끝으로 이동합니다. 목록 끝을 넘으면 이전·다음 해나 12년으로 넘어가며 선택할 수 없는 연도·월로는 이동하지 않습니다.'],
    ['PageUp / PageDown','연도·월 목록','해·12년 이동','월 목록은 1년, 연도 목록은 12년씩 이동합니다. 이전·다음 버튼과 같습니다.'],
    ['Enter / Space','연도·월 항목','선택','연도를 고르면 그 해의 월 목록을, 월을 고르면 그 달의 날짜를 엽니다.'],
    ['Escape / Tab','달력','닫기·기본 탐색','연도·월 목록에서는 Escape가 탐색을 취소하고 날짜 화면과 처음 누른 연도·월 버튼으로 돌아갑니다. 날짜 화면에서는 달력을 닫고 달력 열기 버튼으로 포커스를 복원합니다. Tab은 이전 버튼, 연도·월 버튼, 다음 버튼, 격자, 하단 버튼 순서를 따릅니다. Tab이나 Shift+Tab으로 필드를 벗어나면 달력을 닫고 이동한 요소의 포커스를 유지합니다.'],
  ]} /></Section>
  <Section id="date-styles" title="스타일" description="단일 선택과 범위 선택은 동일한 테마·크기 토큰을 공유합니다."><ReferenceTable label="DatePicker 스타일" rows={[
    ['size / className / classNames','지원 속성','md / undefined / undefined','크기는 size로, 배치와 스타일 조정은 바깥 요소의 className으로 지정합니다. 라벨·입력·문구는 classNames의 label·input·helperText·error로 지정합니다.'],
    ...fieldStyleRows,
    ['--ids-control-base-height / --ids-space-03','공유 크기 토큰','현재 크기','입력 높이와 좌우 여백입니다.'],
    ['--ids-surface-raised / --ids-surface-selected / --ids-focus','공유 색상 토큰','현재 테마','입력과 달력의 배경, 범위 배경, 포커스 표시에 사용합니다.'],
  ]} />
    <ClassNamesTable label="DatePicker / DateRangePicker classNames" rows={[
      ['label','라벨입니다.','1개'],
      ['input','실제 입력입니다.','1개, 범위 필드는 2개'],
      ['popup','달력을 담은 팝업입니다. 팝업의 너비와 모서리를 여기에 지정합니다.','열려 있을 때 1개'],
      ['helperText','도움말입니다.','표시할 때 1개'],
      ['error','오류 문구입니다.','1개. 오류가 없으면 hidden으로 숨깁니다.'],
    ]} />
    <StateTable label="DatePicker / DateRangePicker 상태 속성" rows={[
      ['input','aria-invalid="true"','입력한 값이나 외부 error가 오류일 때','"false"이거나 속성이 없습니다.'],
      ['popup 안의 날짜 버튼','aria-pressed="true"','선택한 날짜. 범위는 시작일과 종료일입니다.','선택하지 않은 날짜는 "false"입니다.'],
      ['popup 안의 날짜 버튼','aria-current="date"','오늘','속성이 없습니다.'],
      ['popup 안의 날짜 버튼','data-in-range="true"','확정한 범위의 시작일과 종료일 사이','속성이 없습니다.'],
      ['popup 안의 날짜 버튼','data-preview-range="true"','종료일을 고르는 동안 미리 보여 주는 범위','속성이 없습니다.'],
      ['popup 안의 날짜 버튼','disabled / aria-disabled="true"','min·max 밖의 날짜는 disabled, isDateDisabled로 막은 날짜와 기간을 고를 때 그 건너편의 날짜는 aria-disabled="true"','속성이 없습니다.'],
      ['popup 안의 날짜 버튼','data-unavailable="true"','isDateDisabled로 막은 날짜. 취소선으로 표시합니다.','속성이 없습니다.'],
    ]} />
    <CodeBlock language="css" aria-label="DatePicker 스타일 코드" copy code={pickerStyles} />
  </Section>
</>;}

const pickerStyles = `/* <DateRangePicker label="기간" classNames={{ popup: 'schedule-calendar' }} /> */
.schedule-calendar { border-radius: 8px; }
.schedule-calendar button[data-in-range="true"] { background: var(--ids-success-lightest); }`;
