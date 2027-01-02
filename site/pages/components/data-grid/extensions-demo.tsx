import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import { ToolbarExtensionGrid } from './extensions.example';

export function DataGridExtensionsDemo() {
  return <Section id="data-grid-extensions" title="상단 도구 확장" className="site-grid-reference"
    description="확장 슬롯에 앱에서 직접 구현한 버튼을 연결합니다. 아래 초기화·프로젝트 추가·선택 완료 처리는 DataGrid 내장 기능이 아닌 사용자 정의 동작입니다.">
    <dl className="site-grid-reference-notes">
      <div><dt><code>toolbarActions</code> · 상시 작업</dt><dd>선택 여부와 무관하게 표시할 UI를 전달합니다. 예제의 초기화는 샘플을 복원하고, 프로젝트 추가는 부모의 rows 상태에 새 행을 넣습니다.</dd></div>
      <div><dt><code>selectionActions</code> · 선택 작업</dt><dd>행을 선택했을 때만 표시합니다. selectedRowIds와 onSelectedRowIdsChange를 연결하고, 선택 완료 처리는 해당 ID의 상태를 변경한 뒤 선택을 해제합니다. 검색 결과 밖에서 선택한 행도 처리합니다.</dd></div>
      <div><dt><code>toolbarSize</code> · <code>toolbarOrder</code></dt><dd>크기를 생략한 추가 버튼은 상단 도구 크기를 따릅니다. 이 예제는 actions → search → selection 순서를 먼저 지정합니다. actions는 상시 작업 묶음, selection은 선택 작업·선택 내보내기·해제 묶음입니다. 나머지 내장 도구는 기본 순서로 이어집니다.</dd></div>
      <div><dt>상태와 이벤트 연결</dt><dd>조회·등록·일괄 변경과 오류 처리는 앱이 담당합니다. 실제 API 호출 결과를 rows에 반영하고, 조회·저장 중에는 각 추가 버튼에 disabled를 지정하세요. DataGrid의 loading이 사용자 정의 버튼을 자동으로 비활성화하지는 않습니다.</dd></div>
      <div><dt><code>columns[].cell</code> · 표시 확장</dt><dd>상태 열은 읽기 전용 Chip으로 렌더링합니다. 검색·정렬·내보내기에 쓰는 원시 값은 accessor가 반환하고, cell은 화면에 보일 UI만 구성합니다.</dd></div>
    </dl>
    <ExampleFrame language="tsx" label="확장 슬롯과 상태 연결 예제" maxHeight={480} code={sources['data-grid/extensions']}
      heading={<h3 className="site-example-title">확장 슬롯과 상태 연결 예제</h3>}>
      <DeferredExample height={320}>
        <ToolbarExtensionGrid />
      </DeferredExample>
    </ExampleFrame>
    <p className="site-caption">프로젝트를 추가하고 행을 선택해 완료 처리해보세요. 초기화 버튼은 샘플 데이터와 검색·선택을 복원합니다. 실제 서버 요청이나 저장은 수행하지 않습니다.</p>
  </Section>;
}
