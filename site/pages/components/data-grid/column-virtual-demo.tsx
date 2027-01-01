import { CodeBlock } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import MachineGrid from './column-virtual.example';

export function DataGridColumnVirtualDemo() {
  return <Section id="data-grid-column-virtual" numbered={false} title="열 가상화" description="1,000행, 200열 중 화면 근처의 셀만 렌더링합니다. 가상화 방향을 바꾸고 가로로 스크롤하며 렌더링한 셀 수와 반응을 비교하세요.">
    <ExampleFrame language="tsx" maxHeight={360} label="열 가상화 코드" code={sources['data-grid/column-virtual']}>
      <DeferredExample height={560}>
        <MachineGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>사용할 때</dt><dd>열이 수십 개 이상이고 가로 스크롤이 느릴 때 켭니다. virtualized와 따로 지정하며, 행도 많으면 함께 사용하세요. 열이 화면에 거의 들어오는 표에서는 필요하지 않습니다.</dd></div>
      <div><dt>남겨 두는 열</dt><dd>고정한 열과 선택 칸, 편집 중인 열과 포커스가 있는 열은 화면 밖에서도 유지합니다. 입력하던 값과 Tab 순서가 가로 스크롤로 사라지지 않습니다.</dd></div>
      <div><dt>전체 열을 쓰는 처리</dt><dd>검색, 정렬, 필터와 내보내기에는 화면 밖의 열도 포함합니다. 보조 기술에는 전체 열 수와 각 셀의 실제 열 위치를 전달합니다.</dd></div>
      <div><dt>함께 쓰는 기능</dt><dd>셀 병합, 다단 머리글, 행 그룹과 집계 행에도 같은 열 범위를 사용합니다. 합친 셀이나 상위 제목은 일부만 화면에 있어도 표시합니다.</dd></div>
      <div><dt>행 높이</dt><dd>새로 나타난 열의 글이 여러 줄이면 행 높이가 바뀔 수 있습니다. 이때 읽고 있던 행의 위치를 유지합니다. 높이가 자주 바뀌면 열에 truncate를 지정하세요.</dd></div>
      <div><dt>카드</dt><dd>카드에는 적용하지 않으며 모든 열을 항목으로 표시합니다.</dd></div>
    </dl>
    <h3>성능 측정 재현</h3>
    <p>저장소 루트에서 다음 명령을 실행하면 같은 빌드로 행만 가상화한 표와 행과 열을 함께 가상화한 표의 첫 표시 시간, 렌더링한 셀 수, 가로 스크롤 지연을 비교합니다.</p>
    <CodeBlock language="sh" copy aria-label="열 가상화 측정 명령" code={`npm --prefix packages/react run build
node scripts/measure-virtualization.mjs`} />
  </Section>;
}
