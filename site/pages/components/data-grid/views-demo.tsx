import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import OrderPage from './views.example';

export function DataGridViewsDemo() {
  return <Section id="data-grid-views" numbered={false} title="이름을 붙인 보기" description="정산과 출고처럼 일마다 다른 열 배치를 저장해 두고 전환합니다. 전환해도 검색어와 선택한 행은 그대로입니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="이름을 붙인 보기 코드" code={sources['data-grid/views']}>
      <DeferredExample height={520}>
        <OrderPage />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>따라 해 보기</dt><dd>거래처와 금액을 앞으로 옮기고 ‘새 보기로 저장’에서 ‘정산 확인’을 만드세요. 납기일과 상태를 앞으로 옮긴 ‘출고 관리’도 저장하면 두 보기를 오갈 수 있습니다. 페이지를 새로 고쳐도 마지막 보기로 시작합니다.</dd></div>
      <div><dt>저장하는 값</dt><dd>표시할 열, 너비, 순서, 고정과 행 밀도만 저장합니다. 조회 조건과 행 선택, 데이터와 권한은 저장하지 않습니다.</dd></div>
      <div><dt>사용자와 화면</dt><dd>저장 키에 사용자와 화면을 함께 넣어 같은 기기를 써도 설정이 섞이지 않습니다. 저장소는 앱이 정하며 예제의 store를 바꾸면 서버에도 저장할 수 있습니다.</dd></div>
      <div><dt>바뀌거나 손상된 값</dt><dd>normalizeDataGridView가 잘못된 형식과 중복 ID를 정리합니다. 사라진 열의 설정은 남겨 두고, 보기를 저장한 뒤 추가된 열은 기본 설정의 숨김과 고정을 따릅니다.</dd></div>
      <div><dt>권한이 없는 열</dt><dd>앱에서 columns에 넣지 않습니다. 보기에는 열 ID만 저장하므로 예전에 표시했던 열이라도 다시 나타나지 않습니다. 데이터 자체도 서버에서 제외하세요.</dd></div>
      <div><dt>저장 실패</dt><dd>성공한 뒤에만 보기 목록을 바꿉니다. 실패하면 이전 보기와 지금 배치를 유지하고 같은 작업을 다시 시도할 수 있습니다.</dd></div>
      <div><dt>기본 보기</dt><dd>보기를 삭제하거나 ‘기본 보기’를 고르면 처음 배치로 돌아갑니다. ‘바꾼 배치 되돌리기’는 지금 보기를 마지막으로 저장한 상태로 되돌립니다.</dd></div>
    </dl>
  </Section>;
}
