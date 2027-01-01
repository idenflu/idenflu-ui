import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import sources from '../../../dist/demo-sources.json';
import OrderPage from './storage.example';

export function DataGridStorageDemo() {
  return <Section id="data-grid-storage" numbered={false} title="설정 자동 저장" description="storageKey를 지정하면 마지막으로 쓴 설정 한 벌을 이 브라우저에 저장하고 같은 키로 다시 열 때 복원합니다. 설정을 바꾼 뒤 표를 다시 열거나 페이지를 새로 고쳐 확인하세요.">
    <ExampleFrame language="tsx" maxHeight={360} label="설정 자동 저장 코드" code={sources['data-grid/storage']}>
      <DeferredExample height={640}>
        <OrderPage />
      </DeferredExample>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>따라 해 보기</dt><dd>‘표시 열’에서 거래처를 숨기고 금액으로 정렬한 뒤 ‘묶는 기준’에서 부서를 고르세요. ‘표 다시 열기’나 새로 고침 뒤에도 그대로입니다. 다른 사용자는 처음 설정으로 시작합니다.</dd></div>
      <div><dt>저장하는 값</dt><dd>열 너비(columnWidths), 열 순서(columnOrder), 숨긴 열(hiddenColumnIds), 열 고정(pinnedColumns), 행 밀도(density), 페이지당 행 수(pageSize), 다중 정렬의 우선순위를 포함한 정렬(sortModel), 그룹 기준의 순서(rowGrouping)입니다. persist를 지정하면 그 항목만 저장하고 복원합니다.</dd></div>
      <div><dt>저장하지 않는 값</dt><dd>검색어, 필터, 현재 페이지, 스크롤 위치, 선택한 행, 편집 중인 값, 행 데이터, 권한, 그룹의 펼침과 접힘은 저장하지 않습니다. 그룹 계산 함수와 집계 설정도 저장하지 않습니다.</dd></div>
      <div><dt>저장 키</dt><dd>사용자, 화면과 표를 구분하는 storageKey를 지정하세요. 두 표가 같은 키를 쓰면 설정을 서로 덮어씁니다. 키를 바꾸면 표를 새로 열어 해당 설정을 읽습니다. 키를 생략하거나 빈 문자열을 지정하면 저장소를 사용하지 않습니다.</dd></div>
      <div><dt>개인 정보</dt><dd>localStorage는 암호화되지 않고 같은 출처의 스크립트와 이 브라우저를 쓰는 사람이 읽을 수 있습니다. 로그아웃해도 남습니다. 키와 열 ID에는 이름, 이메일, 주민등록번호 같은 개인 정보 대신 내부 ID를 사용하세요.</dd></div>
      <div><dt>권한</dt><dd>저장한 설정은 접근 권한이 아닙니다. 사용자 ID를 키에 넣어도 저장값이 격리되거나 보호되지는 않습니다. 권한이 없는 열은 columns에 넣지 말고 데이터도 서버에서 제외하세요. 저장한 설정은 지금 있는 열에만 적용합니다.</dd></div>
      <div><dt>제어 속성</dt><dd>sortModel, density처럼 앱이 지정한 값이 항상 저장값보다 우선하며, 실제로 적용한 값을 저장합니다. server를 사용하면 정렬과 페이지당 행 수는 server.request가 정하므로 저장하지 않습니다.</dd></div>
      <div><dt>그룹 기준</dt><dd>rowGrouping을 생략하면 저장한 순서로 묶습니다. 이때는 accessor 값으로 묶고 소계는 표시하지 않습니다. rowGrouping을 지정하면 앱의 값이 우선하고 columnIds만 저장합니다. 그룹 해제는 빈 columnIds로 전달합니다.</dd></div>
      <div><dt>저장한 설정 지우기</dt><dd>clearDataGridStorage는 그 키의 저장값만 지우며 지금 화면은 바꾸지 않습니다. 이어서 React key를 바꿔 표를 다시 마운트하고 앱이 가진 제어값도 초기화하세요. 검색어와 선택한 행도 함께 초기화됩니다. 다른 키와 이름을 붙인 보기는 그대로입니다.</dd></div>
      <div><dt>기본 열 복원</dt><dd>‘표시 열’의 ‘기본 열 복원’은 열의 표시, 고정과 순서를 처음으로 되돌리고 그 결과를 저장합니다. 너비, 밀도와 정렬까지 지우려면 저장한 설정 지우기를 사용하세요.</dd></div>
      <div><dt>저장 실패</dt><dd>저장소를 사용할 수 없거나 저장값이 잘못되어도 표의 조회와 조작은 계속할 수 있습니다. 이때는 다시 열었을 때 설정이 복원되지 않을 수 있습니다.</dd></div>
      <div><dt>이름을 붙인 보기와 구분</dt><dd>자동 저장은 마지막 설정 한 벌만 기억합니다. 여러 구성에 이름을 붙여 오가거나 서버에 저장해야 하면 <a className="foundation-token-link" href="#/components/data-grid?section=data-grid-views">이름을 붙인 보기</a>를 사용하세요. 두 저장값은 서로 분리됩니다.</dd></div>
    </dl>
  </Section>;
}
