import * as React from 'react';
import { Segmented } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import { OrderGrid } from './cards.example';

export function DataGridCardsDemo() {
  const [width, setWidth] = React.useState('360');
  return <Section id="data-grid-cards" numbered={false} title="좁은 화면에서 카드로 표시" description="그리드가 600px보다 좁아지면 표 대신 행마다 카드 하나로 표시합니다. 너비를 바꿔 같은 주문 목록을 비교하세요.">
    <ExampleFrame language="tsx" maxHeight={320} label="카드 표시 코드" code={sources['data-grid/cards']}>
      <div className="site-row"><Segmented label="카드 예시 폭" size="sm" value={width} onValueChange={setWidth} options={[{value:'360',label:'360px'},{value:'fluid',label:'화면에 맞춤'}]} /></div>
      <div role="group" aria-label="카드 표시 미리보기" style={{inlineSize:'100%',maxInlineSize:width === 'fluid' ? '100%' : `${width}px`,minInlineSize:0}}>
        <DeferredExample height={900}>
          <OrderGrid />
        </DeferredExample>
      </div>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>전환 기준</dt><dd>cardBreakpoint는 화면이 아니라 그리드 너비와 비교합니다. 사이드바나 분할 화면 안에서도 놓인 자리에 맞춰 바뀌며, 검색어·필터·정렬·선택·페이지는 그대로 이어집니다. 셀을 편집하는 동안에는 바꾸지 않습니다. 전환할 때는 같은 행의 같은 동작으로 포커스를 옮깁니다. 동작이 사라지면 그 행의 다른 버튼이나 입력란, 스크롤 영역 순으로 이동합니다.</dd></div>
      <div><dt>열의 자리</dt><dd>열의 card로 제목, 제목 오른쪽, 항목과 값, 동작 중 한 곳을 고릅니다. 카드에서 뺄 열은 hidden으로 지정합니다. 검색과 정렬은 표와 같은 열을 사용합니다.</dd></div>
      <div><dt>정렬과 필터</dt><dd>열 제목이 없으므로 전체 선택과 정렬 기준은 카드 위에 표시하고, 열 필터는 툴바의 필터 버튼으로 엽니다. 필터를 닫아도 적용한 조건은 툴바 아래에 표시합니다.</dd></div>
    </dl>
  </Section>;
}
