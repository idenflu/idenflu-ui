import {
  Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";

type Decision = readonly [name: string, priority: string, result: string, reason: string];

const forms: readonly Decision[] = [
  ["01 묶은 세로 막대", "1순위", "BarChart", "대시보드의 주별 접수와 처리 완료에 바로 쓸 수 있습니다. 위 미리보기에서 확인합니다."],
  ["02 가로 막대", "2순위", "BarChart의 방향 옵션", "긴 항목명과 순위를 비교합니다. 데이터는 01과 같고 축 방향만 다릅니다."],
  ["03 꺾은선", "2순위", "LineChart", "여러 기간의 추이와 교차, 집계가 없는 구간을 보여줍니다. 위 미리보기에서 확인합니다."],
  ["04 누적 막대", "2순위", "BarChart의 누적 옵션", "처리 완료와 미처리처럼 합하면 전체가 되는 값만 쌓습니다. 접수에는 완료가 포함되므로 둘을 쌓지 않습니다."],
  ["05 비율 막대", "2순위", "ProportionBar", "한 시점의 구성비를 수치 표와 함께 읽습니다. 균등한 단계를 나누는 SegmentedProgress로는 표현할 수 없습니다."],
  ["06 스파크라인", "2순위", "Sparkline", "표와 지표 카드에서 축이나 별도 Tab 이동 없이 추이만 보여줍니다."],
  ["07 영역 차트", "3순위", "LineChart의 면 채움 옵션", "계열이 하나일 때만 0부터 채웁니다. 여러 계열은 면이 겹쳐 선으로 비교합니다."],
  ["08 도넛", "—", "문서 예제", "처리율과 건수를 직접 적고 미처리 구간의 선을 더 진하게 할 때만 사용합니다. 여러 조각을 직접 선택하는 화면이 생기면 다시 검토합니다."],
  ["09 목표 대비 막대", "—", "문서 예제", "목표선과 실적, 미달 표시를 조합합니다. 서로 다른 목표 구간을 쓰는 화면이 반복되면 다시 검토합니다."],
  ["10 히트맵", "—", "보류", "두 축의 구간 비교가 두 화면 이상에서 필요하면 색 단계와 셀 이동 방식을 정합니다."],
  ["11 폭포 차트", "—", "보류", "증감 기여도 분석이 두 화면 이상에서 필요하면 음수, 소계와 합계 규칙을 정합니다."],
  ["12 산점도", "—", "보류", "두 수치의 관계를 탐색하는 화면이 생기면 점 겹침과 선택 방식을 정합니다."],
];

export function ChartDecisionTable() {
  return (
    <TableContainer label="유형별 우선순위와 선정 근거">
      <Table size="sm" className="chart-decisions">
        <caption className="sr-only">차트 12종의 구현 순서, 제공 방식과 판단 근거</caption>
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">유형</TableHeaderCell>
            <TableHeaderCell scope="col">구현 순서</TableHeaderCell>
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
