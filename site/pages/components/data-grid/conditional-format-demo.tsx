import * as React from 'react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import { StockGrid } from './conditional-format.example';

export function DataGridConditionalFormatDemo() {
  return <Section id="data-grid-conditional-format" numbered={false} title="조건부 서식"
    description="안전 재고를 바꿔 보세요. 수량에 따라 글자색과 배경색이 바뀌고 아이콘과 상태가 함께 표시됩니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="조건부 서식 코드" code={sources['data-grid/conditional-format']}>
      <DeferredExample height={400}>
        <StockGrid />
      </DeferredExample>
    </ExampleFrame>
    <p className="site-caption">conditionalFormat은 행을 받아 상태 색과 문구를 정합니다. 미집계처럼 비교할 수 없는 값은 null을 반환합니다. 정렬과 CSV·Excel 내보내기에는 단위와 상태가 붙기 전의 숫자를 사용합니다.</p>
  </Section>;
}
