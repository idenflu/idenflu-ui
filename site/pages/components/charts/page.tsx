import { DailyVolume } from "./dense.example";
import { TemperatureLimits } from "./references.example";
import { Capacity } from "./gauge.example";
import { InventoryChanges } from "./waterfall.example";
import {
  Alert, AlertDescription, AlertTitle, CodeBlock, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { documentHref } from "../../../document-routes";
import { APIReference } from "./api-reference";
import { ChartStyleTable } from "./style-reference";
import { ChartColorsDemo } from "./colors-demo";
import { ComboCharts } from "./combo.example";
import { ComboCompare } from "./combo-view.example";
import { ChartCompare } from "./compare.example";
import { ChartDashboardDemo } from "./dashboard-demo";
import { ChartDataDemo, ChartDomainDemo } from "./data-demo";
import { ChartDecisionTable } from "./decisions";
import { ChartExport } from "./export.example";
import { ChartLimitsDemo } from "./limits-demo";
import { ChartMotion } from "./motion.example";
import { ChartPlaygroundDemos } from "./playground-demo";
import { ChannelBars } from "./channel-bars.example";
import { ShareCharts } from "./share-charts.example";
import { StockCurves } from "./stock-curves.example";
import { ChartStyleDemo } from "./style-demo";
import { ChartSupportTable } from "./support-table";

export function ChartsPage() {
  return (
    <>
      <Alert severity="info">
        <AlertTitle>실험 단계의 차트</AlertTitle>
        <AlertDescription>
          BarChart, LineChart, ComboChart, PieChart, ProportionBar, Sparkline, WaterfallChart와 GaugeChart를 React 패키지에서 가져와 쓸 수 있습니다. 실험 단계에서는 속성 이름과 기본 스타일이 바뀔 수 있으니 업데이트할 때 변경 이력을 확인하세요.
        </AlertDescription>
      </Alert>
      <Section
        id="charts-dashboard"
        title="월별 접수 및 처리 대시보드"
        description="조회 월을 바꾸면 지표, 차트와 표가 함께 바뀝니다. 차트에서 고른 주는 표로 전환해도 표시됩니다. 9월은 모든 값이 0건이고 8월은 집계 데이터가 없습니다."
      >
        <ChartDashboardDemo />
      </Section>
      <Section
        id="charts-motion"
        numbered={false}
        title="첫 표시와 값 변경의 모션"
        description="수치를 바꾸면 같은 항목의 도형이 이전 값에서 새 값으로 움직입니다. 처음부터 다시 보기로 첫 표시를 확인하고, 모션을 꺼 최종 상태와 비교하세요."
      >
        <ChartMotion />
        <CodeBlock
          code={sources["charts/motion"]}
          language="tsx"
          copy
          maxHeight={480}
          filename="ChartMotion.tsx"
          aria-label="차트 모션 코드"
        />
        <ul>
          <li>처음에는 막대가 기준선에서 자라고, 선과 면은 첫 관측점부터, 파이와 도넛은 12시 방향부터 시계 방향으로, ProportionBar는 시작점부터 드러납니다. Sparkline은 짧게 나타납니다. 축, 격자와 범례는 처음부터 표시합니다.</li>
          <li>값이 바뀌면 막대의 길이, 선의 점, 조각과 구간의 경계가 이어집니다. 막대와 선은 categoryKey의 값과 계열 key로, 파이·도넛과 ProportionBar는 항목 id로 비교합니다. 순서나 구성이 달라지면 바로 바꿉니다. Sparkline은 점 개수나 값이 없는 위치가 달라지면 바로 바꿉니다.</li>
          <li>라벨, 툴팁과 스크린 리더는 처음부터 새 값을 사용합니다. 같은 값으로 다시 그리거나 크기와 테마만 바뀌면 다시 움직이지 않습니다.</li>
          <li>바로 표시할 차트에는 <code>motion={"{false}"}</code>를 지정합니다. 차트마다 따로 정할 수 있어 대시보드는 움직이고 표 안의 Sparkline은 바로 표시할 수 있습니다. 호버와 선택의 전환도 함께 꺼지며 툴팁과 선택은 그대로 동작합니다. 다시 켜면 다음 값 변경부터 적용합니다.</li>
          <li>운영체제에서 동작 줄이기를 켰거나 인쇄할 때는 <code>motion</code>과 관계없이 바로 표시합니다.</li>
        </ul>
      </Section>
      <ChartPlaygroundDemos />
      <Section
        id="charts-support"
        numbered={false}
        title="차트별 지원 기능 비교"
        description="차트를 고르기 전에 필요한 기능과 기본값을 비교하세요. 기능과 차트 이름을 누르면 예제로 이동합니다."
      >
        <ChartSupportTable />
        <ul>
          <li>기본값은 속성을 생략했을 때의 값입니다. ‘일부 지원’은 적어 둔 배치에서만 동작하거나 표시 방식이 다릅니다.</li>
          <li><strong>앱에서 상태 관리</strong> · 고른 항목은 <code>value</code>, 숨긴 계열은 <code>hiddenSeries</code>, 구간은 <code>range</code>로 전달하고 각 변경 콜백에서 갱신합니다. 생략하면 차트가 관리하며, 처음 값은 이름이 <code>default</code>로 시작하는 속성으로 정합니다.</li>
          <li><strong>데이터가 바뀔 때</strong> · 고른 항목이 새 데이터에 없으면 선택을 해제하고, 나중에 그 항목이 돌아와도 다시 고르지 않습니다. 빈 배열을 받은 동안에는 선택을 유지합니다. 구간은 시작이나 끝 항목이 없어지면 전체로 돌아갑니다. 이때 변경 콜백은 호출하지 않습니다. 앱이 관리하는 값은 차트가 바꾸지 않습니다.</li>
          <li><strong>키보드</strong> · 항목을 고르는 차트는 Tab으로 한 번 들어가 방향키, Home, End로 이동하고 Esc로 해제합니다. ProportionBar와 Sparkline의 값은 스크린 리더가 한 번에 읽습니다. 화면에서 정확한 값이 필요하면 옆의 목록이나 표에 적으세요.</li>
          <li><strong>기본값이 다른 이유</strong> · PieChart는 조각만으로 이름을 알 수 없어 범례를 오른쪽 가운데에 둡니다. ProportionBar는 옆의 목록과 함께 쓰므로 범례를 숨기고 마커를 켭니다. 막대·선 차트의 툴팁은 같은 항목의 모든 계열을, PieChart와 ProportionBar는 한 항목의 비중을 보여 줍니다.</li>
        </ul>
      </Section>
      <Section
        id="charts-series"
        numbered={false}
        title="여러 계열을 막대로 비교"
        description="묶은 막대, 누적 막대, 전월과 비교하는 가로 막대, 목표선을 둔 막대입니다. tone과 color를 지정하지 않으면 계열을 파랑, 초록, 주황, 보라 순서로 구분하며 LineChart, ProportionBar, PieChart와 순서가 같습니다."
      >
        <ChannelBars />
        <CodeBlock code={sources["charts/channel-bars"]} language="tsx" format="none" copy filename="ChannelBars.tsx" />
      </Section>
      <Section
        id="charts-combo"
        numbered={false}
        title="막대와 선을 한 차트에서 비교"
        description="첫 차트는 처리 건수와 월별 목표를 한 축에, 둘째 차트는 접수 건수와 처리율을 두 축에 표시합니다. 접수 건수를 두 배로 바꿔도 11월 처리율 85%의 높이는 그대로입니다."
      >
        <ComboCharts />
        <CodeBlock
          code={sources["charts/combo"]}
          language="tsx"
          copy
          maxHeight={480}
          filename="ComboCharts.tsx"
          aria-label="복합 차트 코드"
        />
        <ul>
          <li>단위가 같은 계열은 한 축에 둡니다. 같은 수치는 막대 끝과 점의 높이가 같아 목표를 넘었는지 바로 읽을 수 있습니다.</li>
          <li>단위가 다를 때만 계열의 <code>axis</code>를 <code>right</code>로 지정합니다. <strong>두 축에서 높이가 같거나 선과 막대가 만나는 것은 값이 같다는 뜻이 아닙니다.</strong> 축의 범위를 바꾸면 만나는 위치도 바뀌므로 값은 툴팁이나 눈금에서 읽으세요.</li>
          <li>비율처럼 범위가 정해진 값은 <code>domain: [0, 100]</code>으로 고정합니다. 막대가 있는 축은 범위를 좁혀도 0을 포함합니다.</li>
          <li>축의 단위는 <code>label</code>에, 툴팁과 스크린 리더에 쓸 값은 <code>formatValue</code>에 적습니다. 축이 둘이면 범례와 툴팁에 계열이 따르는 축을 함께 표시합니다.</li>
          <li>선의 값이 없으면 그 자리에서 끊고 같은 달의 막대는 표시합니다. 0은 값으로 그립니다.</li>
          <li>모든 항목의 목표가 같으면 BarChart의 <code>referenceLine</code>을 사용하세요. 막대나 선만 있으면 BarChart와 LineChart가 숫자와 이름을 더 자세히 표시합니다.</li>
        </ul>
      </Section>
      <Section
        id="charts-waterfall"
        numbered={false}
        title="폭포 차트로 재고 변동 보기"
        description="입고와 출고를 차례로 반영해 장부 수량을 계산합니다. 장부 소계 101개에 반품과 폐기를 반영한 기말 수량은 112개입니다. 항목을 선택하면 증감과 누계를 함께 읽을 수 있습니다."
      >
        <InventoryChanges />
        <CodeBlock code={sources["charts/waterfall"]} language="tsx" copy maxHeight={480} filename="InventoryChanges.tsx" aria-label="폭포 차트로 재고 변동 보기 코드" />
      </Section>
      <Section
        id="charts-gauge"
        numbered={false}
        title="게이지로 설비 부하율 보기"
        description="부하율을 바꿔 목표 위치와 상태를 확인하세요. 70%부터 주의, 90%부터 과부하입니다. 정확한 값과 상태를 글자로도 표시합니다."
      >
        <Capacity />
        <CodeBlock code={sources["charts/gauge"]} language="tsx" copy maxHeight={480} filename="Capacity.tsx" aria-label="게이지로 설비 부하율 보기 코드" />
      </Section>
      <Section
        id="charts-references"
        numbered={false}
        title="기준선과 정상·주의 구간"
        description="온도가 정상 범위를 벗어나는 시점을 확인하세요. 막대와 선에는 referenceLines와 referenceBands를 지정합니다. 복합 차트에서는 leftAxis 또는 rightAxis에 해당 단위의 기준을 넣습니다."
      >
        <TemperatureLimits />
        <CodeBlock code={sources["charts/references"]} language="tsx" copy maxHeight={480} filename="TemperatureLimits.tsx" aria-label="기준선과 정상·주의 구간 코드" />
      </Section>
      <Section
        id="charts-dense"
        numbered={false}
        title="긴 기간의 데이터 탐색"
        description="365일을 선택한 뒤 좌우로 드래그하거나 시작과 끝을 바꿔 확대하세요. 촘촘한 막대는 한 계열의 도형을 묶어 그립니다. 선은 같은 픽셀의 첫 값과 끝값, 최솟값과 최댓값을 남깁니다. 방향키와 CSV는 표시 기간의 모든 원본 항목을 사용합니다."
      >
        <DailyVolume />
        <CodeBlock code={sources["charts/dense"]} language="tsx" copy maxHeight={480} filename="DailyVolume.tsx" aria-label="긴 기간의 데이터 탐색 코드" />
      </Section>
      <Section
        id="charts-compare"
        numbered={false}
        title="계열 숨기기와 구간 확대"
        description="범례에서 이메일과 방문을 숨긴 뒤 시작을 10월 3주, 끝을 11월 2주로 바꿔 두 채널의 4주를 비교하세요. 전체 보기로 돌아와도 숨긴 채널은 그대로입니다."
      >
        <ChartCompare />
        <CodeBlock
          code={sources["charts/compare"]}
          language="tsx"
          copy
          maxHeight={480}
          filename="ChartCompare.tsx"
          aria-label="계열 숨기기와 구간 확대 코드"
        />
        <ul>
          <li><code>legendToggle</code>을 켜면 범례의 이름이 버튼이 됩니다. 이름에 마우스를 올리거나 키보드로 이동하면 같은 차트에서 그 계열만 원래 색으로 남고 나머지는 옅어집니다. 숨긴 계열을 가리킬 때는 옅어지지 않습니다. 터치에서는 누르면 숨기거나 다시 표시하기만 합니다.</li>
          <li>숨긴 계열은 이름에 취소선을 긋고 마커를 흐리게 표시하며, 범례에 남아 다시 켤 수 있습니다. 마지막 계열까지 숨기면 ‘모든 계열을 숨겼습니다.’를 표시해 데이터가 없는 상태와 구분합니다.</li>
          <li>남은 계열의 색, 마커와 선 패턴은 그대로입니다. 눈금, 누적 막대의 합계, 툴팁과 스크린 리더의 값은 표시 중인 계열만 반영합니다.</li>
          <li><code>rangeSelection</code>을 켜면 차트 아래의 시작·끝 선택이나 좌우 드래그로 구간을 정합니다. 어느 방향으로 드래그해도 양 끝 항목을 포함합니다. 드래그 중에 Esc를 누르거나 시작한 항목으로 돌아와 놓으면 취소됩니다. 한 항목만 누르면 그 항목을 고르고, 위아래로 밀면 페이지를 스크롤합니다.</li>
          <li>차트 바깥이나 다른 차트를 누르면 고정한 항목과 툴팁이 해제됩니다. 숨긴 계열은 그대로 유지됩니다.</li>
          <li>방향키, Home과 End는 표시 중인 구간 안에서 움직입니다. 구간 밖의 고른 항목은 전체로 돌아오면 다시 강조됩니다.</li>
          <li>두 기능은 따로 켤 수 있습니다. 원본 <code>data</code>와 <code>series</code>는 그대로 넘기고 <code>hiddenSeries</code>와 <code>range</code>로 상태를 관리합니다. 구간은 순서가 아니라 <code>categoryKey</code> 값으로 정하므로 앞에 항목이 추가되어도 같은 기간을 표시합니다.</li>
          <li>구간은 세로 막대, LineChart와 ComboChart에서 확대합니다. 가로 막대는 항상 모든 항목을 표시합니다.</li>
        </ul>
      </Section>
      <Section
        id="charts-combo-view"
        numbered={false}
        title="복합 차트에서 계열 숨기기와 구간 확대"
        description="처리율을 숨기면 오른쪽 축도 사라집니다. 시작을 6월, 끝을 9월로 바꾼 뒤 전체 보기로 돌아와도 처리율은 숨긴 채로 있습니다."
      >
        <ComboCompare />
        <CodeBlock
          code={sources["charts/combo-view"]}
          language="tsx"
          copy
          maxHeight={480}
          filename="ComboCompare.tsx"
          aria-label="복합 차트의 계열 숨기기와 구간 확대 코드"
        />
        <ul>
          <li>막대와 선을 같은 범례에서 숨깁니다. 남은 계열의 색, 기호와 축은 바뀌지 않고, 툴팁과 방향키는 표시 중인 계열과 구간만 읽습니다.</li>
          <li>축은 그 축을 쓰는 계열을 모두 숨기면 사라지고, 하나라도 다시 표시하면 돌아옵니다. 단위와 지정한 <code>domain</code>은 그대로입니다. <code>domain</code>이 없으면 표시 중인 값에 맞춰 눈금이 바뀝니다.</li>
        </ul>
      </Section>
      <Section
        id="charts-export"
        numbered={false}
        title="PNG·SVG·CSV로 저장하기"
        description="첫 차트의 범례에서 방문을 숨기고 시작을 11월 1주로 바꾼 뒤, 내보내기에서 형식을 고르세요. 이미지와 CSV 모두 11월 1주부터 4주까지, 남은 세 채널의 데이터만 담습니다."
      >
        <ChartExport />
        <CodeBlock
          code={sources["charts/export"]}
          language="tsx"
          copy
          maxHeight={480}
          filename="ChartExport.tsx"
          aria-label="차트 내보내기 코드"
        />
        <TableContainer label="내보내기 형식별 내용">
          <Table size="sm">
            <caption className="sr-only">PNG, SVG, CSV 파일의 쓰임, 내용과 확인할 점</caption>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">형식</TableHeaderCell>
                <TableHeaderCell scope="col">쓰임</TableHeaderCell>
                <TableHeaderCell scope="col">내용</TableHeaderCell>
                <TableHeaderCell scope="col">확인할 점</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableHeaderCell scope="row">PNG</TableHeaderCell>
                <TableCell>메신저, 문서와 발표 자료에 붙여 넣기</TableCell>
                <TableCell>화면 크기의 3배 해상도로 그린 그림과 범례</TableCell>
                <TableCell>아주 큰 차트는 해상도를 낮춰 저장합니다.</TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell scope="row">SVG</TableHeaderCell>
                <TableCell>인쇄물에 크게 넣거나 디자인 도구에서 편집하기</TableCell>
                <TableCell>확대해도 선명한 도형과 고칠 수 있는 글자</TableCell>
                <TableCell>글꼴은 파일에 넣지 않습니다. 여는 기기에 같은 글꼴이 없으면 다른 글꼴로 보입니다.</TableCell>
              </TableRow>
              <TableRow>
                <TableHeaderCell scope="row">CSV</TableHeaderCell>
                <TableCell>Excel에서 다시 계산하기</TableCell>
                <TableCell>항목마다 한 행, 계열마다 한 열. PieChart는 항목과 값</TableCell>
                <TableCell>단위 없는 원래 숫자를 적고, 값이 없으면(null) 빈칸으로 둡니다. 비중, 누적 합계와 목표선은 넣지 않습니다.</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
        <ul>
          <li><code>exportable</code>을 켜면 차트 오른쪽 위에 ‘내보내기’ 버튼이 생깁니다. 기본값은 꺼짐이며 BarChart, LineChart, ComboChart와 PieChart에서 쓸 수 있습니다.</li>
          <li><strong>파일에 넣는 것</strong> · 표시 중인 구간과 계열입니다. 숨긴 계열은 이미지의 범례에서도 빠집니다. 전체를 저장하려면 숨긴 계열을 다시 표시하고 ‘전체 보기’를 누르세요.</li>
          <li><strong>이미지에서 빼는 것</strong> · 툴팁, 고른 항목과 가리킨 계열의 강조, 버튼과 구간 선택입니다. 차트 밖에 적은 카드 제목과 설명도 들어가지 않으므로 파일 이름으로 내용을 구분하세요.</li>
          <li>이미지는 지금 보이는 너비와 테마를 따릅니다. 다크 테마에서는 어두운 배경으로 저장되고, 좁은 화면에서는 축 이름과 숫자가 화면처럼 생략됩니다. 발표 자료에 쓸 이미지는 넓은 화면에서 저장하세요.</li>
          <li><code>exportFormats</code>에는 제공할 형식을 메뉴에 놓을 순서대로 적습니다. 마지막 예제는 PNG와 CSV만 제공합니다. 빈 배열이면 버튼이 없습니다.</li>
          <li><code>exportFileName</code>의 확장자는 고른 형식에 맞게 바뀝니다. 저장 위치는 브라우저의 다운로드 설정을 따릅니다.</li>
          <li>데이터가 없거나 모든 계열을 숨기면 버튼을 사용할 수 없습니다.</li>
        </ul>
      </Section>
      <Section
        id="charts-data"
        numbered={false}
        title="입력 데이터에 따른 표시"
        description="집계 중인 주, 음수, 집계 없음처럼 실제 데이터에 섞이는 값을 골라 막대와 선에 어떻게 표시되는지 확인합니다."
      >
        <ChartDataDemo />
      </Section>
      <Section
        id="charts-domain"
        numbered={false}
        title="좁은 범위의 추이와 목표선"
        description="처리율은 83%와 98% 사이에서 움직입니다. domain을 auto로 지정해 축을 80%부터 그리고 목표 90%를 함께 표시합니다."
      >
        <ChartDomainDemo />
      </Section>
      <Section
        id="charts-curve"
        numbered={false}
        title="직선·곡선·계단형으로 잇기"
        description="같은 재고를 curve만 바꿔 비교합니다. 수량을 세지 않은 11월 5일에는 선과 면이 모두 끊기고, 11월 6일의 0개는 값으로 그립니다. Sparkline에도 같은 값을 씁니다."
      >
        <StockCurves />
        <CodeBlock
          code={sources["charts/stock-curves"]}
          language="tsx"
          copy
          maxHeight={480}
          filename="StockCurves.tsx"
          aria-label="재고 연결 방식 비교 코드"
        />
      </Section>
      <Section
        id="charts-share"
        numbered={false}
        title="파이와 도넛으로 구성비 보기"
        description="한 시점의 구성비를 조각으로 나눕니다. 조각을 가리키거나 방향키로 옮기면 이름, 건수와 비중이 보입니다. 도넛 가운데에는 전체 건수를 넣었습니다. 마지막 예제는 조각 옆에 이름과 비중을 적고, 자리가 좁으면 이름을 아래 범례로 옮깁니다."
      >
        <ShareCharts />
        <CodeBlock
          code={sources["charts/share-charts"]}
          language="tsx"
          copy
          maxHeight={480}
          filename="ShareCharts.tsx"
          aria-label="파이와 도넛 코드"
        />
        <ul>
          <li>범례에는 기본으로 건수와 비중을 함께 적습니다. legendValues로 비중을 빼거나 범례를 숨기면 valueLabels가 auto일 때 조각 안에 비중을 적습니다. 범례와 함께 조각에도 숫자를 적으려면 valueLabels를 share나 value로 지정하세요. 자리가 부족한 숫자는 생략합니다.</li>
          <li>범례를 둘 자리가 없는 작은 카드에는 formatSliceLabel로 이름과 비중을 함께 적고 valueLabelPlacement를 outside로 지정하세요. 생략된 라벨의 값은 툴팁에서 확인하므로 모든 수치가 보여야 하면 범례나 표를 함께 둡니다.</li>
          <li>조각 사이는 라이트에서 2px 띄우고 다크에서는 맞닿습니다. sliceGap을 지정하면 두 테마에 같은 값을 씁니다.</li>
          <li>항목은 다섯 개까지 두고 작은 항목은 ‘기타’로 묶습니다. 여섯 개부터는 같은 회색이 반복되어 콘솔에 알립니다.</li>
          <li>비중이 비슷한 항목의 순위를 비교할 때는 BarChart를 사용합니다. 조각의 각도보다 막대의 길이가 차이를 읽기 쉽습니다.</li>
          <li>수치 표와 함께 보거나 자리가 좁으면 ProportionBar를 사용합니다. PieChart와 같은 items를 쓸 수 있습니다. 표의 다섯째 항목은 ChartMarker의 marker를 dash로 지정하면 막대와 같은 회색으로 표시합니다.</li>
        </ul>
      </Section>
      <Section
        id="charts-limits"
        numbered={false}
        title="라벨 배치와 누적 막대"
        description="최신값이 모두 같거나 채널명이 길 때 이름과 값을 어디에 놓는지 확인합니다. 누적 막대의 끝에는 합계인 접수 건수를 적습니다. 11월 3주의 미처리 1건처럼 막대 안에 들어가지 않는 값은 툴팁이나 표에서 읽습니다."
      >
        <ChartLimitsDemo />
      </Section>
      <Section
        id="charts-colors"
        numbered={false}
        title="차트에 색 목록 넘기기"
        description="서버에서 받은 색이나 사용자가 고른 색을 colors로 한 번에 넘깁니다. 문서의 테마를 바꾸면 왼쪽 차트의 색이 함께 바뀝니다."
      >
        <ChartColorsDemo />
      </Section>
      <Section
        id="charts-style"
        numbered={false}
        title="앱에서 색과 모양 바꾸기"
        description="공개 CSS 변수를 상위 영역이나 차트의 className·style에 지정합니다. 계열의 color, 차트의 colors, 가까운 영역의 변수, 패키지 기본값 순으로 적용됩니다."
      >
        <ChartStyleDemo />
        <ChartStyleTable />
        <p>
          <a href={documentHref("theme-editor")}>테마 편집기</a>의 <strong>차트 색상 편집</strong>에서 라이트와 다크의 계열 색을 정하고 CSS를 내보낼 수 있습니다. 카드와 페이지 배경에 대한 대비가 3:1 이상인지 확인하세요.
        </p>
        <p>
          차트 색은 <code>--ids-primary</code>나 중립색을 바꿔도 그대로입니다. 첫째 계열을 브랜드 색에 맞추려면 <code>--ids-chart-series-1</code>을 지정합니다. 강조 막대도 <code>--ids-chart-bar-emphasis</code>를 따로 지정하지 않으면 이 값을 따릅니다. 강제 색상에서는 변수와 관계없이 시스템 색으로 표시합니다.
        </p>
        <p>
          막대의 모서리는 공통 값인 <code>--ids-control-radius</code>를 따르지 않습니다. <code>--ids-chart-bar-radius</code>에 2–4px을 지정하고, 앱의 공통 모서리가 4px 이하이면 <code>var(--ids-control-radius)</code>로 연결합니다. <code>:root</code>에서 연결한 값은 일부 영역에서만 바꾼 <code>--ids-control-radius</code>를 따라가지 않으므로 그 영역에는 두 변수를 함께 지정합니다. 툴팁은 공통 값을 따릅니다.
        </p>
      </Section>
      <Section
        id="charts-decisions"
        numbered={false}
        title="차트 14종 선별 결과"
        description="11가지 표현을 컴포넌트 8개로 제공하고 목표 대비 막대는 문서 예제로 둡니다. 히트맵과 산점도는 사용처가 생기면 다시 검토합니다."
      >
        <ChartDecisionTable />
      </Section>
      <Section
        id="charts-guidelines"
        numbered={false}
        title="표시 기준"
        description="옵션을 바꿔도 유지하는 규칙입니다."
      >
        <ul>
          <li>막대와 채운 면은 항상 0에서 시작합니다. 범위를 좁힌 LineChart는 축에 시작값을 적고 면을 채우지 않습니다.</li>
          <li>막대는 테두리 없이 색으로 구분하고, 묶은 막대는 범례와 같은 순서로 놓습니다. 강제 색상에서는 bordered와 관계없이 테두리와 무늬로 구분합니다.</li>
          <li>PieChart에서 조각이나 바깥 라벨을 가리키면 해당 조각은 그대로 두고 나머지 조각에만 배경색을 50% 섞습니다. 고른 조각은 바깥으로 4px 키우고, 공간이 충분하면 양옆을 2px씩 더 띄웁니다. 조각에 윤곽선을 두려면 bordered를 켭니다.</li>
          <li>누적 막대와 PieChart 조각 안의 숫자는 바탕색의 밝기에 따라 흰색이나 검은색으로 표시합니다. color로 지정한 색 위에서도 4.5:1 이상을 유지합니다.</li>
          <li>LineChart와 ProportionBar의 계열은 색과 마커를 함께 쓰고, LineChart는 선 패턴도 더합니다. PieChart는 마커를 범례에만 표시하므로 색 구분이 중요하면 markers를 auto로 바꿔 조각 바깥에도 표시합니다. 표시 순서나 강조할 계열을 바꿔도 같은 조합을 유지합니다.</li>
          <li>선 끝 라벨을 놓고도 그림 영역이 300px 이상이면 이름과 최신값을 선 끝에 적습니다. 그보다 좁으면 이름과 최신값을 차트 위로 옮깁니다. legend로 위치를 지정하면 폭과 관계없이 그곳에만 적습니다.</li>
          <li>숫자나 축 이름이 겹치면 줄여서 표시하고, 고른 항목의 값은 항목 옆의 툴팁에 모두 적습니다. 툴팁은 고른 막대와 점을 가리지 않습니다.</li>
          <li>작은 구간도 실제 비율로 그립니다. 폭을 늘리는 대신 건수와 비중을 옆이나 표에 적습니다.</li>
          <li>curve를 바꿔도 선은 모든 관측점을 지나고 이웃한 두 값의 범위를 벗어나지 않습니다. 점 사이의 곡선은 관측값이 아니므로 값은 마커와 툴팁에서 읽습니다.</li>
          <li>0은 값으로 그리고 null은 ‘없음’으로 구분합니다.</li>
        </ul>
        <p>로딩과 조회 실패를 포함한 화면 흐름은 <a href={documentHref("patterns/dashboard")}>대시보드 패턴</a>에서 확인합니다.</p>
      </Section>
      <APIReference />
    </>
  );
}
