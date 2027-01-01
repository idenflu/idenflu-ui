import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import SettlementGrid from './cell-spans.example';

export function DataGridCellSpansDemo() {
  return <Section id="data-grid-cell-spans" numbered={false} title="행과 열 병합" description="같은 부서의 이름은 한 번만 표시하고, 소계는 부서와 거래처 두 칸에 걸쳐 표시합니다. 열을 옮기거나 숨겨도 금액은 금액 열에 남습니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="행과 열 병합 코드" code={sources['data-grid/cell-spans']}>
      <DeferredExample height={460}>
        <SettlementGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>세로로 합치기</dt><dd>rowSpan이 true이면 이어지는 행의 accessor 값을 비교하고, 빈 값과 공백만 있는 값은 합치지 않습니다. 이름이 같은 다른 부서나 소계 행을 구분하려면 예제처럼 두 행을 비교하는 함수를 전달하세요.</dd></div>
      <div><dt>가로로 합치기</dt><dd>colSpan 함수가 받는 columnIds는 이 열부터 화면에 표시하는 순서입니다. 옆에 있는 열의 ID를 확인한 뒤 합칠 칸 수를 반환하세요.</dd></div>
      <div><dt>합치지 않는 경우</dt><dd>1 이상의 정수가 아니거나, 고정한 열의 경계를 넘거나, 편집할 수 있는 다른 셀을 가리면 병합을 풀고 모든 값을 표시합니다. 편집할 수 있는 셀은 세로로 합치지 않습니다. 가로와 세로를 함께 지정하면 칸 수가 같은 행끼리만 합칩니다.</dd></div>
      <div><dt>정렬과 페이지</dt><dd>검색, 필터와 정렬을 적용한 현재 페이지 안에서 다시 계산합니다. 소계 행도 데이터 행이므로 정렬하면 위치가 바뀝니다. 예제는 정렬을 껐습니다. 정렬하면서 소계를 함께 보려면 <a className="foundation-token-link" href="#/components/data-grid?section=data-grid-row-groups">행 그룹</a>을 사용하세요.</dd></div>
      <div><dt>선택과 내보내기</dt><dd>합친 셀이 있어도 행마다 따로 선택하며, CSV와 Excel에는 행마다 원래 값을 저장합니다.</dd></div>
      <div><dt>카드와 가상 스크롤</dt><dd>카드에는 행마다 값을 표시합니다. 가상 스크롤에서는 렌더링한 행 안에서 합치므로 범위의 가운데로 이동해도 첫 행에 값이 보입니다.</dd></div>
    </dl>
  </Section>;
}
