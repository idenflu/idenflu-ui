import {
  Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";

type Decision = readonly [name: string, priority: string, result: string, reason: string];

const forms: readonly Decision[] = [
  ["01 묶은 세로 막대", "1순위", "BarChart", "대시보드의 주별 접수와 처리 완료를 비교합니다. 기본 막대에는 테두리가 없습니다."],
  ["02 가로 막대", "2순위", "BarChart의 orientation", "긴 항목명과 순위를 비교합니다. 데이터는 01과 같고 축 방향만 다릅니다."],
  ["03 꺾은선", "2순위", "LineChart", "여러 기간의 추이와 교차, 집계가 없는 구간을 보여줍니다."],
  ["04 누적 막대", "2순위", "BarChart의 stacked", "처리 완료와 미처리처럼 합하면 전체가 되는 값만 쌓습니다. 접수에는 완료가 포함되므로 둘을 쌓지 않습니다."],
  ["05 비율 막대", "2순위", "ProportionBar", "한 시점의 구성비를 수치 표와 함께 읽습니다. 균등한 단계를 나누는 SegmentedProgress로는 표현할 수 없습니다."],
  ["06 스파크라인", "2순위", "Sparkline", "표와 지표 카드에서 축이나 별도 Tab 이동 없이 추이만 보여줍니다."],
  ["07 영역 차트", "3순위", "LineChart의 area", "계열이 하나일 때만 0부터 채웁니다. 여러 계열은 면이 겹쳐 선으로 비교합니다."],
  ["08 도넛과 파이", "2순위", "PieChart", "한 시점의 구성비를 표 없이 카드 하나에 보여줍니다. 데이터는 05와 같고 variant로 가운데를 비웁니다. 처리율 같은 단일 비율은 수치로 적습니다."],
  ["09 목표 대비 막대", "—", "문서 예제", "목표선과 실적, 미달 표시를 조합합니다. 서로 다른 목표 구간을 쓰는 화면이 반복되면 다시 검토합니다."],
  ["10 히트맵", "—", "보류", "두 축의 구간 비교가 두 화면 이상에서 필요하면 색 단계와 셀 이동 방식을 정합니다."],
  ["11 폭포 차트", "4순위", "WaterfallChart", "시작값에서 증감 내역을 따라가며 소계와 마지막 잔액을 확인합니다."],
  ["12 산점도", "—", "보류", "두 수치의 관계를 탐색하는 화면이 생기면 점 겹침과 선택 방식을 정합니다."],
  ["13 막대와 선의 복합 차트", "4순위", "ComboChart", "같은 기간의 수량과 처리율을 비교합니다. 단위가 다를 때만 축을 나눕니다."],
  ["14 게이지", "4순위", "GaugeChart", "현재값을 목표값 및 정상·주의 구간과 비교합니다."],
];

export function ChartDecisionTable() {
  return (
    <TableContainer label="유형별 우선순위와 선정 근거">
      <Table size="sm" className="chart-decisions">
        <caption className="sr-only">차트 14종의 우선순위, 제공 방식과 판단 근거</caption>
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">유형</TableHeaderCell>
            <TableHeaderCell scope="col">우선순위</TableHeaderCell>
            <TableHeaderCell scope="col">제공 방식</TableHeaderCell>
            <TableHeaderCell scope="col">근거와 재검토 조건</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {forms.map(([name, priority, result, reason]) => (
            <TableRow key={name}>
              <TableHeaderCell scope="row">{name}</TableHeaderCell>
              <TableCell>{priority}</TableCell>
              <TableCell>{result}</TableCell>
              <TableCell>{reason}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
