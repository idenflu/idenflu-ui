import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import { SupplierGrid } from './export-columns.example';

export function DataGridExportColumnsDemo() {
  return <Section id="data-grid-export-columns" numbered={false} title="숨긴 열까지 내보내기" description="화면에는 거래처와 담당자만 두고 파일에는 연락처와 사업자번호까지 저장합니다. 스위치를 끄면 보이는 열만 저장합니다.">
    <ExampleFrame language="tsx" maxHeight={320} label="숨긴 열까지 내보내기 코드" code={sources['data-grid/export-columns']}>
      <DeferredExample height={340}>
        <SupplierGrid />
      </DeferredExample>
    </ExampleFrame>
    <p className="site-caption">exportColumns의 기본값 visible은 화면에 보이는 열만 저장합니다. all이어도 열의 exportable이 false이면 저장하지 않습니다. 화면에서 숨긴 값이 파일에 들어가므로, 볼 수 없어야 하는 값은 rows에 넣지 않습니다.</p>
  </Section>;
}
