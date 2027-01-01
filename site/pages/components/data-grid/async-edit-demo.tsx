import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import OrderGrid from './async-edit.example';

export function DataGridAsyncEditDemo() {
  return <Section id="data-grid-async-edit" numbered={false} title="서버에 셀 저장" description="저장 결과를 기다렸다가 확정된 값을 표시합니다. 저장하지 못하면 입력한 값을 남겨 같은 셀에서 다시 저장할 수 있습니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="서버에 셀 저장 코드" code={sources['data-grid/async-edit']}>
      <DeferredExample height={440}>
        <OrderGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>거절과 재시도</dt><dd>납기일을 2026-12-25로 저장하면 서버가 이유와 함께 거절합니다. 값을 고쳐 다시 저장하거나 취소해 원래 값으로 돌아갈 수 있습니다. 연결 실패는 ‘서버 연결 끊기’를 켜고 확인하세요.</dd></div>
      <div><dt>결과 전달</dt><dd>저장했으면 rows에 확정된 값을 반영한 뒤 끝내고, 거절되면 error에 이유를 담아 반환합니다. Promise가 실패하면 다시 저장하라고 안내합니다. validate의 입력 오류와 달리 서버 오류는 값이 잘못되었다고 표시하지 않습니다.</dd></div>
      <div><dt>중복 요청</dt><dd>결과를 기다리는 셀은 다시 저장하지 않습니다. 바꾸지 않은 값과 검사를 통과하지 못한 값은 서버에 보내지 않습니다.</dd></div>
      <div><dt>기다리는 동안 이동</dt><dd>다른 셀을 편집하거나 정렬, 페이지를 바꿀 수 있습니다. 결과는 행과 열의 ID로 연결하므로 다른 셀에 나타나지 않고, 옮긴 포커스도 되돌리지 않습니다. 실패한 셀에는 다시 편집하는 버튼을 표시합니다.</dd></div>
      <div><dt>동기 저장과 함께 쓰기</dt><dd>onCellSave를 지정하면 onCellEdit는 호출하지 않습니다. 바로 반영하는 화면은 onCellEdit만 사용하면 됩니다.</dd></div>
    </dl>
  </Section>;
}
