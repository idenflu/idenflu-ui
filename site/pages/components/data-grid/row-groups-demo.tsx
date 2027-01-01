import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import SalesGrid from './row-groups.example';
import ServerSalesGrid from './row-groups-server.example';

export function DataGridRowGroupsDemo() {
  return <Section id="data-grid-row-groups" numbered={false} title="행 그룹과 소계" description="떨어져 있는 거래도 부서별로 모아 건수와 소계를 표시합니다. 그룹 제목의 버튼으로 접고 펼치며, 거래처를 필터하면 건수와 소계가 함께 바뀝니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="행 그룹과 소계 코드" code={sources['data-grid/row-groups']}>
      <DeferredExample height={560}>
        <SalesGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>묶는 순서</dt><dd>검색, 필터와 정렬을 적용한 뒤 묶습니다. 그룹은 첫 행이 나타나는 순서로 표시하고, 그룹 안에서는 정렬 순서를 유지합니다. columnIds에 두 개 이상 지정하면 안쪽 그룹을 만듭니다.</dd></div>
      <div><dt>접기</dt><dd>접어도 소계와 상세 행의 선택은 유지합니다. 편집하던 행이 있는 그룹은 값을 저장하거나 취소하기 전에는 접지 않습니다. 접은 그룹의 ID는 그룹 키를 JSON.stringify로 바꾼 값입니다. 예를 들어 영업부는 {`'["sales"]'`}입니다.</dd></div>
      <div><dt>제외하는 처리</dt><dd>그룹 제목은 선택, 편집, 내보내기와 페이지 건수에 포함하지 않습니다. 접은 행은 전체 선택과 내보내기에 계속 포함합니다.</dd></div>
      <div><dt>페이지 경계</dt><dd>페이지는 데이터 행 수로 나눕니다. 그룹이 다음 페이지로 이어지면 제목을 다시 표시하고, 전체 건수와 함께 ‘이 페이지 2건’처럼 표시합니다. 소계는 그룹 전체의 값입니다.</dd></div>
      <div><dt>가상 스크롤과 카드</dt><dd>둘 다 사용할 수 있습니다. 가상 스크롤에서는 그룹 제목도 한 줄로 계산하며, 카드에서는 제목 아래에 소계를 항목별로 표시합니다.</dd></div>
    </dl>
    <h3>서버가 계산한 소계</h3>
    <p>서버에서 한 페이지만 받으면 그룹의 전체 소계를 계산할 수 없습니다. 서버가 보낸 건수와 소계를 getGroupValues로 전달하세요. 전달하지 않은 그룹은 받은 행만 계산하고 ‘이 페이지 N건’으로 범위를 표시합니다. 한 그룹의 행이 여러 페이지에 흩어지지 않도록 서버에서 그룹 열을 먼저 정렬합니다.</p>
    <ExampleFrame language="tsx" maxHeight={360} label="서버가 계산한 소계 코드" code={sources['data-grid/row-groups-server']}>
      <DeferredExample height={640}>
        <ServerSalesGrid />
      </DeferredExample>
    </ExampleFrame>
  </Section>;
}
