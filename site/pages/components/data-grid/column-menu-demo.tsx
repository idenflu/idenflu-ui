import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import OrderGrid from './column-menu.example';

export function DataGridColumnMenuDemo() {
  return <Section id="data-grid-column-menu" numbered={false} title="열 머리글 메뉴" description="머리글의 메뉴 버튼에서 그 열의 정렬, 필터, 고정, 숨기기와 너비를 바꿉니다. 메뉴 위쪽에서 열 이름과 현재 상태를 확인할 수 있습니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="열 머리글 메뉴 코드" code={sources['data-grid/column-menu']}>
      <DeferredExample height={460}>
        <OrderGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>표시하는 작업</dt><dd>columnMenu에 배열을 전달하면 sort, filter, pin, hide, width 중 지정한 작업만 표시합니다. 열에 지정한 값이 그리드의 값보다 우선하며, 정렬이나 필터를 쓰지 않는 열에는 해당 작업을 표시하지 않습니다.</dd></div>
      <div><dt>열 고정</dt><dd>pinnedColumns와 onPinnedColumnsChange로 앱이 고정을 관리합니다. 둘 다 생략하면 그리드가 관리하고, 콜백만 지정하면 요청만 전달합니다. <a className="foundation-token-link" href="#/components/data-grid?section=data-grid-views">저장한 보기</a>와 함께 쓸 때는 보기의 pinnedColumns에 받은 값을 넣으세요.</dd></div>
      <div><dt>필터</dt><dd>컬럼 필터를 꺼 두었어도 ‘필터 입력으로 이동’을 고르면 필터를 켜고 그 열의 입력으로 이동합니다.</dd></div>
      <div><dt>숨긴 열</dt><dd>숨긴 열은 표시 열 메뉴에서 다시 표시합니다. 마지막으로 보이는 열은 숨길 수 없습니다. 숨긴 뒤에는 옆 열의 메뉴 버튼으로 포커스를 옮깁니다.</dd></div>
      <div><dt>편집 중인 값</dt><dd>저장하지 않은 값이 있으면 정렬, 필터 지우기와 열 숨기기를 실행하지 않고 편집하던 셀로 돌아가 저장하거나 취소하도록 안내합니다.</dd></div>
      <div><dt>기존 조작</dt><dd>머리글 클릭 정렬, 열 이동과 너비 조절선은 그대로 사용할 수 있습니다. 메뉴 버튼을 눌러도 정렬하거나 열을 옮기지 않습니다. 카드에는 메뉴를 표시하지 않습니다.</dd></div>
    </dl>
  </Section>;
}
