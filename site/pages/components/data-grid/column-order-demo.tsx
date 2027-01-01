import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import SavedOrderGrid, { SessionOrderGrid } from './column-order.example';

export function DataGridColumnOrderDemo() {
  return <Section id="data-grid-column-order" numbered={false} title="열 순서 바꾸기" description="열 머리글을 끌거나 왼쪽의 이동 버튼을 사용해 순서를 바꾸세요. 페이지를 새로 고쳐도 바꾼 순서를 유지합니다.">
    <DeferredExample height={360}>
      <SavedOrderGrid />
    </DeferredExample>
    <dl className="detail-list">
      <div><dt>마우스와 터치</dt><dd>머리글을 조금만 움직여도 이동을 시작하고, 놓을 위치를 세로선으로 표시합니다. 움직이지 않고 누르면 정렬하며 경계를 끌면 너비를 조절합니다. 터치에서는 이동 버튼을 끌어야 하므로 표의 가로 스크롤과 겹치지 않습니다.</dd></div>
      <div><dt>키보드</dt><dd>이동 버튼에서 Space나 Enter로 열을 잡고 좌우 방향키로 위치를 고른 뒤 다시 눌러 놓습니다. Escape를 누르거나 포커스를 옮기면 원래 순서를 유지합니다. 위치와 결과는 스크린 리더에도 전달합니다.</dd></div>
      <div><dt>함께 옮기는 항목</dt><dd>필터와 셀, 카드의 항목, 내보낸 파일의 열도 같은 순서를 따릅니다. 정렬과 너비, 필터 값은 열 ID에 연결되어 그대로 남습니다.</dd></div>
      <div><dt>고정한 열</dt><dd>같은 쪽에 고정한 열 사이에서만 옮깁니다. 끌어서 고정을 설정하거나 해제하지는 않습니다.</dd></div>
      <div><dt>바뀐 열 구성</dt><dd>지금 없는 열의 ID는 순서에 남겨 두어 다시 추가하면 제자리로 돌아옵니다. 저장한 순서에 없는 새 열은 columns에서 바로 앞에 있는 열 뒤에 표시합니다.</dd></div>
      <div><dt>기본 순서</dt><dd>표시 열 메뉴의 ‘기본 열 복원’은 숨긴 열과 순서를 함께 되돌립니다. 순서만 되돌리려면 예제처럼 columnOrder를 빈 배열로 바꾸세요.</dd></div>
      <div><dt>변경 거부</dt><dd>columnOrder를 지정하고 onColumnOrderChange에서 상태를 바꾸지 않으면 이전 순서를 유지하고, 위치를 바꾸지 않았다고 알립니다.</dd></div>
    </dl>
    <h3>처음 순서만 지정</h3>
    <p>저장하지 않는 화면은 defaultColumnOrder로 처음 순서를 정합니다.</p>
    <ExampleFrame language="tsx" maxHeight={360} label="열 순서 바꾸기 코드" code={sources['data-grid/column-order']}>
      <DeferredExample height={300}>
        <SessionOrderGrid />
      </DeferredExample>
    </ExampleFrame>
  </Section>;
}
