import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import { RequestGrid } from './sort-order.example';

export function DataGridSortOrderDemo() {
  return <Section id="data-grid-sort-order" numbered={false} title="표시하는 글자와 다른 순서로 정렬" description="단계는 접수 → 검토 중 → 승인 → 반려, 우선순위는 높음 → 보통 → 낮음 순서로 정렬합니다. 열 제목을 눌러 순서를 확인하세요.">
    <ExampleFrame language="tsx" maxHeight={320} label="정렬 순서 코드" code={sources['data-grid/sort-order']}>
      <DeferredExample height={340}>
        <RequestGrid />
      </DeferredExample>
    </ExampleFrame>
    <p className="site-caption">sortAccessor는 정렬에만 사용합니다. 검색·필터·내보내기는 화면과 같은 accessor 값을 사용하며, 빈 값은 방향과 관계없이 마지막에 둡니다.</p>
  </Section>;
}
