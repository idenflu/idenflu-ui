import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import { InspectionGrid } from './truncate.example';

export function DataGridTruncateDemo() {
  return <Section id="data-grid-truncate" numbered={false} title="긴 내용을 한 줄로 표시" description="점검 내용을 한 줄로 줄여 행 높이를 맞춥니다. 잘린 셀에 포인터를 올리거나 Tab으로 이동하면 전체 내용을 표시합니다.">
    <ExampleFrame language="tsx" maxHeight={320} label="한 줄 말줄임 코드" code={sources['data-grid/truncate']}>
      <DeferredExample height={320}>
        <InspectionGrid />
      </DeferredExample>
    </ExampleFrame>
    <p className="site-caption">열에 truncate를 지정합니다. 내용이 모두 보이는 셀에는 포커스가 멈추지 않고, 열 경계를 끌어 너비를 바꾸면 다시 판단합니다. 끝까지 읽어야 하는 짧은 목록에서는 truncate 없이 줄바꿈하세요.</p>
  </Section>;
}
