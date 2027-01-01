import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import PlanGrid from './column-groups.example';

export function DataGridColumnGroupsDemo() {
  return <Section id="data-grid-column-groups" numbered={false} title="다단 머리글" description="계획과 실적 아래에 수량과 금액을 묶어 표시합니다. 표시 열에서 열을 숨기거나 순서를 바꾸며 상위 제목의 너비를 확인하세요.">
    <ExampleFrame language="tsx" maxHeight={360} label="다단 머리글 코드" code={sources['data-grid/column-groups']}>
      <DeferredExample height={320}>
        <PlanGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>묶는 범위</dt><dd>이어져 있는 같은 그룹의 열만 한 제목으로 묶습니다. 다른 열이 사이에 들어오거나 일부만 고정하면 제목을 나누고, 하위 열을 모두 숨기면 제목도 표시하지 않습니다. columnGroups는 열의 순서를 바꾸지 않습니다.</dd></div>
      <div><dt>열 조작</dt><dd>정렬, 필터, 이동과 너비 조절은 하위 열에서 사용합니다. 그룹에 넣지 않은 열과 선택 칸은 머리글 전체 높이를 차지합니다.</dd></div>
      <div><dt>이름이 같은 열</dt><dd>정렬 버튼과 필터의 접근 가능한 이름, 표시 열 메뉴, 카드의 항목 이름, 내보낸 파일의 제목에 ‘계획 수량’처럼 상위 제목을 붙여 구분합니다.</dd></div>
    </dl>
  </Section>;
}
