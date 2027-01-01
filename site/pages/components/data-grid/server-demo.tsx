import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import OrderGrid from './server.example';

export function ServerDataGridDemo() {
  return <Section id="data-grid-server" numbered={false} title="서버에서 한 페이지씩 조회" description="주문 247건 중 10건씩 받아 표시합니다. 조건을 바꾸면 첫 페이지를, 페이지를 옮기면 같은 조건의 다른 페이지를 요청합니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="서버 조회 코드" code={sources['data-grid/server']}>
      <DeferredExample height={700}>
        <OrderGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>늦은 응답</dt><dd>‘한’을 입력한 뒤 바로 ‘빛’을 이어 입력하세요. 먼저 보낸 요청이 나중에 도착해도 ‘한빛’의 결과를 유지합니다.</dd></div>
      <div><dt>실패와 재시도</dt><dd>‘다음 조회 실패’를 켜고 페이지를 옮기세요. 조건과 페이지를 유지한 채 다시 시도하거나 다른 페이지로 이동할 수 있습니다.</dd></div>
      <div><dt>사라진 페이지</dt><dd>상태를 ‘접수’로 거르고 마지막 페이지의 주문을 모두 삭제하세요. 줄어든 건수를 받으면 새 마지막 페이지를 한 번 요청합니다.</dd></div>
      <div><dt>선택 범위</dt><dd>다른 페이지에서 선택한 ID도 유지하고 현재 페이지의 건수와 나누어 표시합니다. 그사이 삭제되거나 권한이 바뀐 행은 화면에서 알 수 없으므로 선택한 주문을 처리할 때 서버가 다시 확인해야 합니다.</dd></div>
      <div><dt>내보내기</dt><dd>받은 행이 있는 현재 페이지만 저장합니다. 전체 결과를 저장하려면 서버에서 파일을 만들고 toolbarActions에 버튼을 추가하세요.</dd></div>
    </dl>
  </Section>;
}
