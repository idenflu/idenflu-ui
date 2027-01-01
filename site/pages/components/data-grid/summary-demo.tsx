import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import ReconciliationGrid from './summary.example';

export function DataGridSummaryDemo() {
  return <Section id="data-grid-summary" numbered={false} title="하단 집계 행" description="원장, 입금과 차액의 합계를 각 열 아래에 표시합니다. 거래처를 필터하거나 페이지와 선택을 바꾸며 집계 범위와 값을 확인하세요.">
    <ExampleFrame language="tsx" maxHeight={360} label="하단 집계 행 코드" code={sources['data-grid/summary']}>
      <DeferredExample height={560}>
        <ReconciliationGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>빈 값과 0</dt><dd>합계와 평균은 accessor가 숫자인 값만 계산합니다. 100, 200과 빈 값이 있으면 합계는 300, 평균은 150입니다. 빈 값 대신 0이 있으면 평균은 100입니다. count는 두 경우 모두 행 수인 3건입니다.</dd></div>
      <div><dt>집계 범위</dt><dd>집계 이름 옆에 범위와 건수를 항상 표시합니다. 선택한 행은 검색이나 필터로 가려진 행도 포함합니다. 계산할 값이 없는 칸은 대시로 표시합니다.</dd></div>
      <div><dt>서버 조회</dt><dd>받지 않은 페이지까지 포함하는 합계는 계산하지 않고 대시로 표시합니다. 서버가 계산한 값을 summaryRows의 values에 전달하세요. 범위가 page이면 받은 행으로 계산합니다.</dd></div>
      <div><dt>표시 형식</dt><dd>합계와 평균에는 열의 numberOptions를 적용합니다. 다른 형식이 필요하면 함수에서 표시할 내용을 반환하세요. valueFormatter와 cell은 적용하지 않습니다.</dd></div>
      <div><dt>위치</dt><dd>stickySummary를 켜면 스크롤 영역 아래에 고정하고, 끄면 마지막 행 다음에 표시합니다. 열을 옮기거나 고정하고 너비를 바꿔도 같은 열에 맞춥니다. 카드에서는 목록 끝에 항목별로 표시합니다.</dd></div>
      <div><dt>제외하는 처리</dt><dd>집계 행은 정렬, 선택, 편집, 페이지 건수와 내보내기에 포함하지 않습니다. 조회 중이거나 오류이거나 결과가 없으면 이전 합계를 표시하지 않습니다. footer와 페이지 이동은 그대로 사용할 수 있습니다.</dd></div>
    </dl>
  </Section>;
}
