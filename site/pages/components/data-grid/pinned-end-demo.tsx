import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import OrderGrid from './pinned-end.example';

export function DataGridPinnedEndDemo() {
  return <Section id="data-grid-pinned-end" numbered={false} title="양쪽 열 고정" description="가로로 스크롤해도 발주 번호와 금액, 관리 버튼을 계속 확인할 수 있습니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="양쪽 열 고정 코드" code={sources['data-grid/pinned-end']}>
      <DeferredExample height={360}>
        <OrderGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>고정할 쪽</dt><dd>pinned의 start는 앞쪽, end는 끝쪽에 고정합니다. RTL에서는 좌우가 바뀝니다. 고정한 열은 columns의 위치와 관계없이 각 가장자리로 모읍니다.</dd></div>
      <div><dt>좁은 화면</dt><dd>다른 열을 표시할 공간이 없거나 화면 너비가 600px 이하이면 양쪽 고정을 함께 해제하고 전체 열을 스크롤합니다. 공간이 넓어지면 너비와 고정을 되돌립니다.</dd></div>
      <div><dt>너비 조절</dt><dd>끝쪽에 고정한 열은 앞쪽 경계를 끌어 조절합니다. 키보드에서는 다른 열과 같이 오른쪽 방향키로 넓힙니다.</dd></div>
    </dl>
  </Section>;
}
