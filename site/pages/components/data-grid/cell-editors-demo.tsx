import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import OrderGrid from './cell-editors.example';

export function DataGridCellEditorsDemo() {
  return <Section id="data-grid-cell-editors" numbered={false} title="값에 맞는 셀 편집기" description="품목과 수량은 입력하고 상태는 목록에서, 납기일은 달력에서, 거래처는 검색해 고릅니다. 출고 완료한 주문은 편집할 수 없습니다.">
    <ExampleFrame language="tsx" maxHeight={360} label="셀 편집기 코드" code={sources['data-grid/cell-editors']}>
      <DeferredExample height={420}>
        <OrderGrid />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>편집 시작</dt><dd>값을 두 번 클릭하거나 연필 버튼을 누르세요. 연필 버튼에 포커스를 두고 F2를 눌러도 열립니다.</dd></div>
      <div><dt>수량 조절</dt><dd>NumberField에 직접 입력하거나 위아래 방향키로 값을 바꿉니다. 셀 너비가 충분하면 증감 버튼도 표시합니다.</dd></div>
      <div><dt>편집 도구</dt><dd>저장·취소 버튼은 입력칸 아래에 띄우고, 아래쪽이 좁으면 위에 표시합니다. 목록이나 달력을 열면 잠시 숨깁니다.</dd></div>
      <div><dt>연속 편집</dt><dd>이 예제는 editOnTab을 켰습니다. 입력에서 Tab을 누르면 저장한 뒤 다음 편집 가능한 셀로, Shift+Tab은 이전 셀로 이동합니다. 오류가 나면 같은 셀에서 고칩니다.</dd></div>
      <div><dt>저장과 취소</dt><dd>고르거나 입력한 값은 초안입니다. 저장 버튼이나 Enter로 한 번 전달하고, 취소 버튼이나 Escape로 버립니다. 목록에서는 값을 바꾼 뒤 Enter를 누르면 저장하고, 바꾸기 전에는 목록을 엽니다.</dd></div>
      <div><dt>열린 목록과 달력</dt><dd>방향키와 Enter, Escape는 열린 목록이나 달력을 먼저 조작합니다. 닫으면 셀의 입력으로 돌아와 이어서 저장하거나 취소할 수 있습니다.</dd></div>
      <div><dt>표시 이름과 값</dt><dd>editorOptions의 label을 보여 주고 value를 onCellEdit에 전달합니다. 셀에는 accessor 값을 표시하므로 이름은 cell에서, 이름으로 찾으려면 searchAccessor에서 지정하세요. editorOptions를 생략하면 filterOptions를 사용합니다.</dd></div>
      <div><dt>빈 값</dt><dd>비운 값은 모든 편집기에서 빈 문자열입니다. 목록에서 값을 비우게 하려면 value가 빈 문자열인 항목을 추가하세요.</dd></div>
      <div><dt>날짜 형식</dt><dd>2026.12.24나 20261224로 입력해도 YYYY-MM-DD로 전달합니다. 읽을 수 없는 날짜는 저장하지 않고 고칠 수 있도록 그대로 둡니다.</dd></div>
      <div><dt>다른 입력 추가</dt><dd>editor에 함수를 전달하면 앱의 입력을 같은 초안과 검사, 포커스 규칙으로 사용합니다. inputProps를 입력에 연결하면 오류를 설명으로 읽습니다. 고르는 즉시 저장하려면 고른 값을 commit에 전달하세요.</dd></div>
    </dl>
  </Section>;
}
