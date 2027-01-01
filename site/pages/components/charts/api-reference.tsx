import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";
import type { APIPropertyRow } from "../../../public-api";

const dataProps: readonly APIPropertyRow[] = [
  ["label", "필수", "차트의 접근 가능한 이름입니다."],
  ["data", "필수", "항목마다 객체 하나를 표시할 순서대로 전달합니다. 빈 배열이면 안내 문구를 표시합니다."],
  ["categoryKey", "필수", "항목을 구분하는 속성 이름입니다. 값은 겹치지 않아야 하며 value로 고르는 값이 됩니다."],
];
const commonProps: readonly APIPropertyRow[] = [
  ["formatCategory", "categoryKey의 값", "항목의 전체 이름입니다. 툴팁과 스크린 리더, 이름을 솎아 낸 축에 씁니다."],
  ["formatCategoryTick", "전체 이름", "축에 쓸 짧은 이름입니다. 모두 들어가지 않으면 전체 이름을 간격을 두고 표시합니다."],
  ["formatCategoryDetail", "undefined", "축 이름 아래의 둘째 줄입니다. 폭이 모자라면 축에서는 숨기고, 툴팁에는 항상 표시합니다."],
  ["formatValue", "로케일 숫자", "툴팁과 스크린 리더에 쓸 값입니다. 단위를 포함합니다."],
  ["formatTick", "로케일 숫자", "축과 막대에 쓸 짧은 값입니다."],
  ["grid", "true", "보조 눈금선을 표시합니다. false여도 0 기준선과 눈금 숫자는 남습니다."],
  ["tooltip", "axis", "axis는 포인터를 올리거나 고른 항목의 모든 계열 값을 그 항목 옆에 띄웁니다. none은 띄우지 않고 고른 항목만 강조합니다. 스크린 리더에는 어느 쪽이든 값을 전달합니다."],
  ["value", "undefined", "고른 항목의 categoryKey 값입니다. null이면 고른 항목이 없습니다. 표 전환이나 필터에 연결할 때 지정합니다."],
  ["defaultValue", "null", "앱이 관리하지 않을 때 처음 고를 항목입니다. 고른 항목이 data에서 빠지면 선택을 해제하며 onValueChange는 호출하지 않습니다."],
  ["onValueChange", "undefined", "클릭·터치·방향키로 항목을 고르거나 해제하면 호출합니다. 차트에서 고른 항목은 차트 밖을 누르거나 다른 차트에서 항목을 골라도 해제되어 null을 전달합니다. 앱이 정한 value와 defaultValue는 이때 바뀌지 않습니다. 포인터를 올려 미리 볼 때는 호출하지 않습니다."],
  ["motion", "true", "첫 표시와 값 변경 때 도형을 움직입니다. 항목은 categoryKey의 값과 계열 key로 비교하며, 구성이나 순서가 달라지면 바로 바꿉니다. false면 첫 표시와 값 변경을 바로 표시합니다. 동작 줄이기와 인쇄에서는 true여도 바로 표시합니다."],
  ["ref", "undefined", "차트의 바깥 div를 가리킵니다."],
];
const limits: readonly APIPropertyRow[] = [
  ["referenceLines", "undefined", "ChartReferenceLine 목록입니다. 기준값을 축 범위에 포함하고 선 모양과 이름, 값을 그림 아래에 표시합니다."],
  ["referenceBands", "undefined", "ChartReferenceBand 목록입니다. 정상이나 주의 범위를 계열 뒤에 그리고 양 끝을 축 범위에 포함합니다."],
];

const sharedProps: readonly APIPropertyRow[] = [
  ...commonProps,
  ...limits,
  ["referenceLine", "undefined", "{ value, label }로 목표나 기준값을 선으로 표시합니다. 이름을 놓을 자리가 없으면 범례에 적고, 값은 스크린 리더에도 전달합니다."],
  ["classNames", "undefined", "legend는 계열 이름, plot은 포커스를 받는 그림 영역, tooltip은 떠 있는 값, range는 rangeSelection의 시작·끝 선택 영역에 클래스를 추가합니다. legendToggle을 켜면 legend 안의 버튼에서 aria-pressed로 표시(true)와 숨김(false)을 구분할 수 있습니다."],
];

const exportProps: readonly APIPropertyRow[] = [
  ["exportable", "false", "차트를 파일로 저장하는 ‘내보내기’ 버튼을 표시합니다. 표시 중인 구간과 계열만 저장하고 툴팁, 강조와 버튼은 뺍니다. 표시할 데이터가 없거나 모든 계열을 숨기면 버튼을 사용할 수 없습니다."],
  ["exportFormats", '["png", "svg", "csv"]', "제공할 형식을 메뉴에 놓을 순서대로 적습니다. png와 svg는 지금 보이는 너비와 테마로 그린 이미지이고, csv는 항목의 전체 이름과 단위 없는 값입니다. null은 빈칸으로 둡니다. 빈 배열이면 버튼을 표시하지 않습니다."],
  ["exportFileName", "chart", "저장할 파일의 이름입니다. 끝에 적은 .png, .svg, .csv는 고른 형식의 확장자로 바꾸고, 파일 이름에 쓸 수 없는 문자는 밑줄로 바꿉니다."],
];

const viewProps: readonly APIPropertyRow[] = [
  ["legendToggle", "false", "범례 이름에 마우스를 올리거나 키보드 포커스를 주면 해당 계열이 강조됩니다. 누르면 숨기거나 다시 표시합니다. 하나라도 숨기면 ‘모두 표시’가 나타납니다. LineChart는 이름을 선 끝 대신 범례에 표시합니다. legend가 none이면 버튼이 없습니다."],
  ["hiddenSeries", "undefined", "숨길 계열의 key 목록입니다. 앱이 관리할 때 지정하며 legendToggle 없이도 적용됩니다. 눈금, 합계, 툴팁과 스크린 리더의 값은 남은 계열로 계산하고, 남은 계열의 색·마커·선 패턴은 바뀌지 않습니다."],
  ["defaultHiddenSeries", "[]", "앱이 관리하지 않을 때 처음 숨길 계열입니다. data가 바뀌어도 숨긴 상태를 유지합니다."],
  ["onHiddenSeriesChange", "undefined", "범례에서 계열을 숨기거나 다시 표시하면 숨긴 key 목록 전체를 전달합니다."],
  ["rangeSelection", "false", "차트 아래에 시작·끝 선택과 ‘전체 보기’를 표시하고, 그림을 좌우로 드래그해 구간을 확대할 수 있게 합니다. 한 항목을 누르면 지금처럼 항목을 고릅니다. 가로 막대에는 적용되지 않습니다."],
  ["range", "undefined", "표시할 구간의 시작과 끝 항목입니다. { start, end }에 categoryKey 값을 적으며 양 끝을 포함합니다. null이면 전체를 표시합니다. 둘 중 하나라도 data에 없으면 전체를 표시합니다. rangeSelection 없이도 적용됩니다."],
  ["defaultRange", "null", "앱이 관리하지 않을 때 처음 표시할 구간입니다. 시작이나 끝 항목이 data에서 빠지면 전체 구간으로 돌아가며 onRangeChange는 호출하지 않습니다."],
  ["onRangeChange", "undefined", "구간을 바꾸면 { start, end }를, 전체로 돌아오면 null을 전달합니다. 드래그하는 동안에는 호출하지 않습니다."],
];

export function APIReference() {
  return (
    <Section
      id="charts-api" part="React API"
      numbered={false}
      title="Charts API"
      description="BarChart, LineChart, ComboChart는 데이터, 숫자 형식, 계열과 구간 선택의 속성 이름을 공유합니다. 각 차트는 나머지 HTML 속성을 바깥 요소에 전달합니다."
    >
      <ReferenceTable
        label="BarChart 속성"
        contracts="BarChart<T>"
        rows={[
          ...dataProps,
          ["series", "필수", "표시할 계열입니다. 색은 네 개까지 구분합니다. 아래 BarChartSeries를 확인하세요."],
          ["colors", "undefined", "강조 계열에 순서대로 쓸 색 목록입니다. 배열 하나는 라이트와 다크에 같이 쓰고, { light, dark }는 테마마다 나눠 씁니다. 계열의 color → colors → CSS 변수 → 기본 색 순으로 적용합니다. 넷째 색까지 쓰며, muted 계열은 자리를 차지하지 않습니다. 카드 배경과 3:1 이상 차이 나는 색을 지정하세요."],
          ["orientation", "vertical", "horizontal이면 긴 항목명과 순위를 가로 막대로 비교합니다."],
          ["stacked", "false", "합하면 전체가 되는 계열을 쌓습니다. 막대 끝에는 합계를, 막대 안에는 각 계열의 값을 적고 툴팁에도 합계를 더합니다. 양수와 음수는 따로 쌓아 양쪽 끝에 각각의 합을 적습니다. 구간 사이는 1px 띄웁니다."],
          ["bordered", "false", "막대에 1px 테두리를 그리고 비교 계열을 연회색으로 채웁니다."],
          ["maxBarSize", "자동", "막대의 최대 폭(px)입니다. 자동일 때 묶은 막대는 28px, 긴 숫자나 누적 막대는 40px까지 넓힙니다. 가로 막대는 계열이 하나면 20px, 여럿이면 14px입니다."],
          ["valueLabels", "auto", "막대의 숫자입니다. auto는 숫자가 다른 숫자나 옆 막대에 닿으면 모두 생략하고 none은 항상 숨깁니다. 묶은 막대는 자리가 있으면 막대 사이를 넓혀 적습니다. 누적 막대 안의 숫자는 들어가지 않는 것만 생략합니다."],
          ["legend", "auto", "계열 이름의 위치입니다. auto와 top은 차트 위, bottom은 아래, right는 오른쪽 세로 목록이며 none은 숨깁니다. right는 그림 영역이 300px보다 좁아지면 아래로 옮깁니다. 목표선 이름과 집계 중 안내도 함께 옮깁니다."],
          ["legendAlign", "start", "범례의 정렬입니다. 위와 아래에서는 왼쪽·가운데·오른쪽, right에서는 위·가운데·아래를 뜻합니다."],
          ["incompleteKeys", "undefined", "집계가 끝나지 않은 항목의 categoryKey 값입니다. 빗금과 ‘집계 중’으로 구분합니다."],
          ["height", "150, 가로 막대는 항목 수에 따라 자동", "그림 영역의 높이(px)입니다. 축 이름은 포함하지 않습니다."],
          ...viewProps,
          ...exportProps,
          ...sharedProps,
        ]}
      />
      <ReferenceTable
        label="BarChartSeries"
        contracts="BarChartSeries"
        rows={[
          ["key", "필수", "값을 읽을 data의 속성 이름입니다. null은 ‘없음’으로 표시하고 0과 구분합니다."],
          ["label", "필수", "범례와 스크린 리더에 쓸 이름입니다."],
          ["tone", "emphasis", "muted는 강조 계열과 비교할 기준 수량이며 푸른 회색으로 표시합니다."],
          ["color", "tone과 순서에 따른 색", "막대의 색입니다. 카드 배경과 3:1 이상 차이 나는 색을 지정하세요. 지정하지 않으면 muted는 푸른 회색, 나머지는 순서대로 파랑, 초록, 주황, 보라입니다. 다섯째부터는 푸른 회색으로 표시하고 콘솔에 알립니다. 계열을 빼거나 순서를 바꿔도 남은 계열의 색은 유지됩니다."],
        ]}
      />
      <ReferenceTable
        label="LineChart 속성"
        contracts="LineChart<T>"
        rows={[
          ...dataProps,
          ["series", "필수", "표시할 계열입니다. 색과 마커는 네 개까지 구분합니다. 아래 LineChartSeries를 확인하세요."],
          ["colors", "undefined", "계열에 순서대로 쓸 색 목록입니다. 배열 하나는 라이트와 다크에 같이 쓰고, { light, dark }는 테마마다 나눠 씁니다. 계열의 color → colors → CSS 변수 → 기본 색 순으로 적용합니다. 넷째 색까지 쓰며, marker를 지정한 계열은 그 모양의 자리에 있는 색을 씁니다(diamond는 셋째). 카드 배경과 3:1 이상 차이 나는 색을 지정하세요."],
          ["domain", "zero", "값 축의 범위입니다. auto는 값에 맞춰 좁히고 [80, 100]처럼 직접 지정할 수 있습니다. 직접 지정한 범위를 벗어난 값이 있으면 그 값까지 넓힙니다."],
          ["curve", "linear", "모든 계열의 점을 잇는 방식입니다. linear는 직선, smooth는 모든 점을 지나면서 이웃한 두 값의 범위를 벗어나지 않는 곡선, step은 다음 항목까지 이전 값을 유지하는 계단형입니다. 툴팁과 스크린 리더의 값은 바뀌지 않습니다."],
          ["area", "false", "계열이 하나일 때 0부터 채웁니다. 축이 0을 포함하지 않으면 채우지 않습니다."],
          ["emphasizedKey", "undefined", "굵게 그리고 모든 마커를 표시할 계열의 key입니다. 색은 바꾸지 않습니다. series에 없는 key는 지정하지 않은 것과 같고, 계열이 돌아오면 다시 강조합니다."],
          ["markers", "auto", "auto는 선의 양 끝과 교차 지점, all은 모든 지점에 표시합니다. none은 고른 항목에만 표시하며, 강제 색상에서는 모두 표시합니다."],
          ["legend", "auto", "auto는 자리가 있으면 이름과 마지막 값을 선 끝에, 없으면 차트 위에 표시합니다. top·bottom·right는 선 끝 대신 그 위치에 표시하고 none은 숨깁니다. right는 그림 영역이 300px보다 좁아지면 아래로 옮깁니다."],
          ["legendAlign", "start", "범례의 정렬입니다. 위와 아래에서는 왼쪽·가운데·오른쪽, right에서는 위·가운데·아래를 뜻합니다."],
          ["summary", "마지막 항목의 이름", "이름을 선 끝에 표시할 때 차트 위에 둘 문구입니다. 항목을 골라도 바뀌지 않습니다."],
          ["height", "150", "그림 영역의 높이(px)입니다. 축 이름은 포함하지 않습니다."],
          ...viewProps,
          ...exportProps,
          ...sharedProps,
        ]}
      />
      <ReferenceTable
        label="LineChartSeries"
        contracts="LineChartSeries"
        rows={[
          ["key", "필수", "값을 읽을 data의 속성 이름입니다. null이면 선을 끊습니다."],
          ["label", "필수", "선 끝이나 범례, 스크린 리더에 쓸 이름입니다."],
          ["color", "마커에 맞는 계열색", "선과 마커의 색입니다. 카드 배경과 3:1 이상 차이 나는 색을 지정하세요."],
          ["marker", "표시 순서에 따라 자동", "circle·square·diamond·triangle 중 모양입니다. 모양에 맞는 색과 선 패턴도 함께 정해집니다. 여러 화면에서 같은 계열을 똑같이 보이려면 지정하세요."],
          ["dash", "마커에 맞는 패턴", "solid·dashed·dotted·dash-dot 중 선 패턴입니다."],
        ]}
      />
      <ReferenceTable
        label="ComboChart 속성"
        contracts="ComboChart<T>"
        rows={[
          ...dataProps,
          ["series", "필수", "막대와 선 계열을 범례에 적을 순서대로 전달합니다. 선은 항상 막대 위에 그립니다. 색은 막대와 선을 합쳐 네 개까지 구분합니다. 아래 두 계열 표를 확인하세요."],
          ["leftAxis", "{}", "왼쪽 값 축의 단위, 범위와 숫자 형식입니다. 왼쪽 계열이 모두 숨겨지면 축도 사라집니다."],
          ["rightAxis", "{}", "오른쪽 값 축의 설정입니다. axis가 right인 계열 중 하나 이상이 보일 때만 축을 표시합니다."],
          ["colors", "undefined", "muted가 아닌 계열에 순서대로 쓸 색 목록입니다. 형식과 적용 순서는 BarChart와 같습니다."],
          ["curve", "linear", "모든 선의 점을 잇는 방식입니다. linear·smooth·step의 뜻은 LineChart와 같습니다."],
          ["maxBarSize", "28", "막대의 최대 폭(px)입니다."],
          ["legend", "auto", "계열 이름의 위치입니다. auto와 top은 차트 위, bottom은 아래, right는 오른쪽 세로 목록이며 none은 숨깁니다. 축이 둘이면 이름 옆에 축과 단위를 적습니다."],
          ["legendAlign", "start", "범례의 정렬입니다. 위와 아래에서는 왼쪽·가운데·오른쪽, right에서는 위·가운데·아래를 뜻합니다."],
          ["height", "150", "그림 영역의 높이(px)입니다. 축 이름과 단위는 포함하지 않습니다."],
          ...viewProps,
          ...exportProps,
          ...commonProps,
          ["classNames", "undefined", "legend는 계열 이름, plot은 포커스를 받는 그림 영역, tooltip은 떠 있는 값, range는 시작·끝 선택 영역에 클래스를 추가합니다."],
        ]}
      />
      <ReferenceTable
        label="ComboChartBarSeries"
        contracts="ComboChartBarSeries"
        rows={[
          ["type", "필수", "bar를 지정하면 막대로 그립니다. 여러 막대 계열은 항목마다 나란히 놓습니다."],
          ["key", "필수", "값을 읽을 data의 속성 이름입니다. 0과 null에는 자리가 있을 때 ‘0’과 ‘없음’을 적습니다."],
          ["label", "필수", "범례, 툴팁과 스크린 리더에 쓸 이름입니다."],
          ["axis", "left", "값을 읽을 축입니다. 단위가 다른 계열에만 right를 지정하세요."],
          ["tone", "emphasis", "muted는 다른 계열과 비교할 기준 수량이며 푸른 회색으로 표시합니다."],
          ["color", "tone과 순서에 따른 색", "막대의 색입니다. 카드 배경과 3:1 이상 차이 나는 색을 지정하세요."],
        ]}
      />
      <ReferenceTable
        label="ComboChartLineSeries"
        contracts="ComboChartLineSeries"
        rows={[
          ["type", "필수", "line을 지정하면 선으로 그립니다. 점은 같은 항목의 막대 묶음 가운데에 놓입니다."],
          ["key", "필수", "값을 읽을 data의 속성 이름입니다. null이면 선을 끊습니다."],
          ["label", "필수", "범례, 툴팁과 스크린 리더에 쓸 이름입니다."],
          ["axis", "left", "값을 읽을 축입니다. 단위가 다른 계열에만 right를 지정하세요."],
          ["color", "순서에 따른 색", "선과 마커의 색입니다. 카드 배경과 3:1 이상 차이 나는 색을 지정하세요."],
          ["marker", "표시 순서에 따라 자동", "circle·square·diamond·triangle 중 모양입니다. 모양에 맞는 색과 선 패턴도 함께 정해집니다."],
          ["dash", "마커에 맞는 패턴", "solid·dashed·dotted·dash-dot 중 선 패턴입니다."],
        ]}
      />
      <ReferenceTable
        label="ComboChartAxis"
        contracts="ComboChartAxis"
        rows={[
          ...limits,
          ["label", "undefined", "축 위에 적을 단위나 짧은 이름입니다. 차트 폭의 절반을 넘으면 줄여서 표시합니다."],
          ["domain", "zero", "값 축의 범위입니다. auto는 값에 맞춰 좁히고 [0, 100]처럼 직접 지정할 수 있습니다. 벗어난 값이 있으면 그 값까지 넓히고, 막대가 있는 축은 항상 0을 포함합니다."],
          ["formatValue", "차트의 formatValue", "이 축의 값을 툴팁과 스크린 리더에 적는 형식입니다. 단위를 포함합니다."],
          ["formatTick", "차트의 formatTick", "이 축의 눈금에 쓸 짧은 값입니다."],
        ]}
      />
      <ReferenceTable
        label="ChartReferenceLine"
        contracts="ChartReferenceLine"
        rows={[
          ["value", "필수", "기준선의 수치입니다. 유한한 값만 표시합니다."],
          ["label", "필수", "목표나 기준의 이름입니다."],
        ]}
      />
      <ReferenceTable
        label="ChartReferenceBand"
        contracts="ChartReferenceBand"
        rows={[
          ["from", "필수", "시작값입니다. 양 끝이 유한하고 from이 to보다 작을 때만 표시합니다."],
          ["to", "필수", "끝값입니다."],
          ["label", "필수", "범위의 이름입니다."],
          ["tone", "neutral", "neutral, success, warning, danger 중 구간의 의미에 맞게 선택합니다."],
        ]}
      />
      <ReferenceTable
        label="WaterfallChart 속성"
        contracts="WaterfallChart"
        rows={[
          ["label", "필수", "차트의 접근 가능한 이름입니다."],
          ["items", "필수", "WaterfallChartItem 목록입니다. 고유 id와 label을 지정합니다. 첫 항목에 type을 start로 쓰면 value에서 시작하고, 생략하면 0에서 시작합니다. change(기본)는 부호 있는 value를 더하고 total은 value 없이 현재 누계를 표시합니다. 중복 id, 잘못된 시작 위치나 유효하지 않은 값은 데이터 없음으로 처리합니다."],
          ["colors", "undefined", "합계, 증가, 감소 순서의 색 목록입니다. light와 dark로 나눌 수 있습니다."],
          ["height", "160", "축을 뺀 그림 높이(px)입니다."],
          ["maxBarSize", "44", "막대의 최대 폭(px)입니다."],
          ["grid", "true", "보조 눈금선을 표시합니다."],
          ["legend", "top", "범례를 위(top) 또는 아래(bottom)에 두거나 숨깁니다(none)."],
          ["legendAlign", "start", "범례를 왼쪽, 가운데, 오른쪽에 맞춥니다."],
          ["valueLabels", "auto", "자리가 있으면 증감과 합계를 표시합니다. none은 숫자를 숨깁니다."],
          ["formatTick", "로케일 숫자", "축과 막대의 짧은 값입니다."],
          ["formatValue", "로케일 숫자", "툴팁과 스크린 리더용 숫자입니다. 양의 증감에는 +가 붙습니다."],
          ["tooltip", "axis", "항목의 증감과 누계를 표시합니다. none이면 숨깁니다."],
          ["value", "undefined", "앱이 관리하는 선택 id입니다."],
          ["defaultValue", "null", "처음 선택할 id입니다. 사라진 항목은 콜백 없이 해제됩니다."],
          ["onValueChange", "undefined", "선택한 id 또는 해제 시 null을 전달합니다."],
          ["motion", "true", "처음 나타날 때와 같은 항목의 값이 바뀔 때 움직입니다."],
          ["classNames", "undefined", "legend, plot, tooltip에 클래스를 지정합니다."],
          ...exportProps,
          ["ref", "undefined", "바깥 div를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="GaugeChart 속성"
        contracts="GaugeChart"
        rows={[
          ["label", "필수", "수치의 의미를 나타내는 이름입니다."],
          ["value", "필수", "실제 측정값입니다. 범위를 넘으면 호만 끝에 멈춥니다. null과 유한하지 않은 값은 없음으로 표시합니다."],
          ["min", "0", "최솟값입니다. max보다 작아야 합니다."],
          ["max", "100", "최댓값입니다."],
          ["target", "undefined", "목표값입니다. 범위 안이면 눈금으로도 표시합니다."],
          ["bands", "undefined", "ChartReferenceBand 목록입니다. 양 끝을 포함하며 여러 구간에 해당하면 마지막 구간 이름을 표시합니다."],
          ["size", "240", "최대 너비(px)입니다."],
          ["color", "undefined", "현재값의 호에 쓸 CSS 색입니다. 기본은 첫 계열색입니다."],
          ["formatValue", "로케일 숫자", "현재값과 목표, 양 끝에 쓸 숫자와 단위입니다."],
          ["motion", "true", "처음 나타날 때와 값이 바뀔 때 움직입니다."],
          ["ref", "undefined", "바깥 div를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="Sparkline 속성"
        contracts="Sparkline"
        rows={[
          ["label", "필수", "추이의 접근 가능한 이름입니다. 스크린 리더는 이름 뒤에 모든 값을 읽습니다."],
          ["data", "필수", "순서대로 놓은 값입니다. null이면 선을 끊고, 값이 없으면 ‘추이 없음’을 표시합니다."],
          ["curve", "linear", "점을 잇는 방식입니다. linear는 직선, smooth는 이웃한 두 값의 범위를 벗어나지 않는 곡선, step은 다음 값까지 이전 값을 유지하는 계단형입니다."],
          ["area", "false", "0부터 채웁니다. 끄면 값의 범위에 맞춘 선만 그립니다."],
          ["color", "primary", "primary는 첫째 계열색입니다. series-1부터 series-4까지는 다른 차트의 같은 계열과 색을 맞춥니다. 숫자를 먼저 읽는 표에서는 neutral을 씁니다."],
          ["height", "24", "높이(px)입니다. 너비는 부모에 맞춥니다."],
          ["endMarker", "true", "마지막 값에 점을 표시합니다."],
          ["formatValue", "로케일 숫자", "스크린 리더에 쓸 값입니다. 단위를 포함합니다."],
          ["motion", "true", "처음에는 짧게 나타나고, 같은 위치의 값이 바뀌면 이어서 움직입니다. 점 개수나 값이 없는 위치가 달라지면 바로 바꿉니다. false면 바로 표시하며 표에 여러 개를 둘 때 씁니다. 동작 줄이기와 인쇄에서는 true여도 바로 표시합니다."],
          ["ref", "undefined", "바깥 span을 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="ProportionBar 속성"
        contracts="ProportionBar"
        rows={[
          ["label", "필수", "막대의 접근 가능한 이름입니다. 스크린 리더는 이름 뒤에 항목별 값과 비중을 읽습니다."],
          ["items", "필수", "합하면 전체가 되는 항목입니다. 합계가 0이거나 음수·NaN이 있으면 막대 대신 이유를 표시합니다. 다섯째 항목은 PieChart처럼 회색과 가로 막대 기호로 표시하고, color 없는 회색 항목이 둘 이상이면 콘솔에 알립니다. ChartMarker에는 이 기호가 없습니다."],
          ["colors", "undefined", "항목에 순서대로 쓸 색 목록입니다. 형식과 적용 순서는 LineChart와 같습니다. 옆의 목록에 놓은 ChartMarker에는 전달되지 않으므로 같은 색을 color로 지정하세요."],
          ["size", "10", "막대의 높이(px)입니다."],
          ["markers", "auto", "auto는 비중이 6% 이상인 구간 아래에 기호를 표시합니다. none은 숨깁니다."],
          ["legend", "none", "구간 이름을 top·bottom·right 중 한 곳에 기호와 함께 표시합니다. 이름만 적으므로 값과 비중은 옆의 목록이나 표에 적으세요. right는 막대가 300px보다 좁아지면 아래로 옮깁니다."],
          ["legendAlign", "start", "범례의 정렬입니다. 위와 아래에서는 왼쪽·가운데·오른쪽, right에서는 위·가운데·아래를 뜻합니다."],
          ["tooltip", "item", "item은 포인터를 올리거나 누른 구간의 이름, 값과 비중을 막대 위에 띄웁니다. none은 띄우지 않습니다."],
          ["formatValue", "로케일 숫자", "툴팁과 스크린 리더에 쓸 값입니다. 단위를 포함합니다."],
          ["motion", "true", "처음에는 시작점부터 구간을 드러내고, 값이 바뀌면 id가 같은 구간의 경계를 옮깁니다. 항목의 구성이나 순서가 달라지면 바로 바꿉니다. false면 바로 표시합니다. 동작 줄이기와 인쇄에서는 true여도 바로 표시합니다."],
          ["classNames", "undefined", "legend는 구간 이름, plot은 막대와 기호가 있는 영역, tooltip은 떠 있는 값에 클래스를 추가합니다."],
          ["ref", "undefined", "바깥 div를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="ProportionBarItem"
        contracts="ProportionBarItem"
        rows={[
          ["id", "필수", "항목을 구분하는 값입니다. 다른 항목을 빼도 같은 id는 색을 유지합니다."],
          ["label", "필수", "툴팁과 스크린 리더에 쓸 이름입니다. 화면에는 옆의 목록이나 표에도 적습니다."],
          ["value", "필수", "0 이상의 값입니다."],
          ["color", "마커에 맞는 계열색", "구간과 기호의 색입니다."],
          ["marker", "표시 순서에 따라 자동", "구간 아래에 표시할 기호입니다. LineChart의 marker와 같은 색을 씁니다."],
        ]}
      />
      <ReferenceTable
        label="PieChart 속성"
        contracts="PieChart"
        rows={[
          ["label", "필수", "차트의 접근 가능한 이름입니다. 스크린 리더는 이름 뒤에 고른 항목의 값과 비중을 읽습니다."],
          ["items", "필수", "합하면 전체가 되는 항목입니다. 12시 방향부터 시계 방향으로 놓습니다. 합계가 0이거나 음수·NaN이 있으면 조각 대신 이유를 표시합니다. 다섯째 항목은 회색으로 표시하고, 회색 항목이 둘 이상이면 콘솔에 알립니다."],
          ["variant", "pie", "pie는 가운데까지 채우고 donut은 가운데를 비웁니다."],
          ["bordered", "false", "조각에 1px 윤곽선을 --ids-text-muted 색으로 그립니다. 채움색은 유지합니다. 선을 그리기에 너무 얇은 조각은 색이 가려지지 않도록 선을 생략합니다."],
          ["center", "undefined", "도넛의 가운데에 넣을 내용입니다. 합계처럼 짧은 값을 넣으세요. pie에서는 표시하지 않습니다."],
          ["thickness", "반지름의 30%", "도넛 고리의 두께(px)입니다. 얇아서 숫자가 들어가지 않으면 조각에 적지 않습니다."],
          ["sliceGap", "라이트 2 · 다크 0", "조각 사이의 기본 간격(px)입니다. 지정하면 두 테마에 같은 값을 씁니다. 0이면 평소에는 조각이 맞닿습니다. 고른 조각은 공간이 충분할 때 양옆을 2px씩 더 띄웁니다. 간격을 뺄 수 없을 만큼 얇은 조각은 그대로 그립니다."],
          ["size", "240", "최대 너비와 높이(px)입니다. 고른 조각이 커질 자리와 마커, 바깥 라벨의 선을 포함합니다. 바깥 라벨의 글자는 좌우로 너비를 더 씁니다. 부모가 더 좁으면 함께 줄어듭니다."],
          ["colors", "undefined", "항목에 순서대로 쓸 색 목록입니다. 형식과 적용 순서는 LineChart와 같습니다."],
          ["valueLabels", "auto", "조각의 라벨에 적을 숫자입니다. auto는 범례에 비중이 없거나 formatSliceLabel이나 바깥 라벨을 지정했을 때 비중을 적습니다. 기본 범례에는 비중이 있어 조각에 적지 않습니다. share는 비중, value는 값을 적고 none은 라벨을 숨깁니다. 조각에 들어가지 않는 라벨은 적지 않습니다."],
          ["formatSliceLabel", "undefined", "조각의 라벨에 적을 글자를 직접 만듭니다. 항목과 0부터 1까지의 비중을 받아 valueLabels의 숫자 대신 쓸 한 줄을 돌려줍니다. 빈 문자열을 돌려주면 그 조각에는 라벨을 두지 않습니다. 범례, 툴팁과 스크린 리더의 값은 바뀌지 않습니다."],
          ["valueLabelPlacement", "inside", "라벨의 위치입니다. outside는 라벨을 원의 좌우에 두고 조각과 선으로 잇습니다. 라벨끼리 닿거나 선이 겹치면 비중이 작은 것부터 생략하고, 부모가 좁거나 size가 약 110보다 작아 원의 지름이 72px보다 작아지면 모두 조각 안으로 옮깁니다. 라벨을 누르면 그 조각을 고릅니다."],
          ["markers", "none", "auto는 비중이 6% 이상인 조각의 바깥에 범례와 같은 기호를 표시하고 그 자리만큼 원을 줄입니다. none은 숨기지만, 모든 조각이 한 색인 강제 색상에서는 표시합니다."],
          ["legend", "right", "항목 이름의 위치입니다. right는 원이 180px보다 작아지면 아래로 옮깁니다. size가 180보다 작으면 size를 기준으로 합니다. none으로 숨기면 이름을 화면의 다른 곳에 적으세요."],
          ["legendValues", "both", "범례의 이름 옆에 적을 숫자입니다. share는 비중, value는 값, both는 둘 다 적고 none은 이름만 적습니다."],
          ["legendAlign", "center", "범례의 정렬입니다. 위와 아래에서는 왼쪽·가운데·오른쪽, right에서는 위·가운데·아래를 뜻합니다."],
          ["tooltip", "item", "item은 가리키거나 고른 조각의 이름, 값과 비중을 띄웁니다. none은 띄우지 않습니다."],
          ["formatValue", "로케일 숫자", "값을 적는 형식입니다. 단위를 포함합니다. 범례, 조각, 툴팁과 스크린 리더에 똑같이 씁니다."],
          ["formatShare", "소수 첫째 자리까지의 백분율", "비중을 적는 형식입니다. 0부터 1까지의 비중을 받아 표시할 글자를 돌려줍니다. 지정하지 않으면 조각에 자리가 모자랄 때 조각 안의 비중을 모두 정수로 적습니다."],
          ["value", "undefined", "앱이 관리하는 선택한 항목의 id입니다. 선택이 없으면 null을 전달합니다."],
          ["defaultValue", "null", "앱이 관리하지 않을 때 처음 고를 항목의 id입니다. 고른 항목이 items에서 빠지면 선택을 해제하며 onValueChange는 호출하지 않습니다."],
          ["onValueChange", "undefined", "조각을 누르거나 방향키로 옮기면 항목의 id를, 해제하면 null을 전달합니다. 차트에서 고른 조각은 차트 밖을 누르거나 다른 차트에서 항목을 골라도 해제됩니다. 앱이 정한 value와 defaultValue는 이때 바뀌지 않습니다."],
          ...exportProps,
          ["motion", "true", "처음에는 12시 방향부터 시계 방향으로 드러내고, 값이 바뀌면 id가 같은 조각의 경계 각도를 옮깁니다. 항목의 구성이나 순서가 달라지면 바로 바꿉니다. false면 호버와 선택을 포함한 모든 전환 없이 바로 표시합니다. 동작 줄이기와 인쇄에서는 true여도 바로 표시합니다."],
          ["classNames", "undefined", "legend는 항목 이름, plot은 포커스를 받는 그림 영역, tooltip은 떠 있는 값에 클래스를 추가합니다."],
          ["ref", "undefined", "바깥 div를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="PieChartItem"
        contracts="PieChartItem"
        rows={[
          ["id", "필수", "항목을 구분하는 값입니다. 다른 항목을 빼도 같은 id는 색을 유지합니다."],
          ["label", "필수", "범례, 툴팁과 스크린 리더에 쓸 이름입니다."],
          ["value", "필수", "0 이상의 값입니다."],
          ["color", "마커에 맞는 계열색", "조각과 기호의 색입니다. 카드 배경과 3:1 이상 차이 나는 색을 지정하세요."],
          ["marker", "표시 순서에 따라 자동", "범례와 조각 바깥에 표시할 기호입니다. LineChart의 marker와 같은 색을 씁니다."],
        ]}
      />
      <ReferenceTable
        label="ChartMarker 속성"
        contracts="ChartMarker"
        rows={[
          ["marker", "필수", "목록이나 표에서 계열 이름 옆에 놓을 기호입니다. 파이나 비율 막대의 다섯째 항목은 dash로 맞춥니다. 기호 옆에 이름을 글로 적으세요."],
          ["color", "마커에 맞는 계열색", "기호의 색입니다. 계열의 color나 차트의 colors를 지정했다면 같은 색을 전달합니다."],
          ["ref", "undefined", "svg를 가리킵니다."],
        ]}
      />
    </Section>
  );
}
