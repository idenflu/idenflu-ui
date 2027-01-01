import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import completeExamples from "../../../dist/complete-examples.json";
import { LatestRequestExample } from "./latest-request/example";

/** Overlapping queries whose responses the reader orders by hand; only the latest request reaches the screen. */
export function LatestRequestDemo() {
  return (
    <Section
      id="data-state-latest-request"
      numbered={false}
      title="겹친 조회와 늦은 응답"
      description="팀 버튼을 연달아 눌러 조회를 겹친 뒤 모의 서버에서 응답 순서와 결과를 정합니다. 화면에는 마지막으로 요청한 조회만 반영하고, 초기화하거나 화면을 닫은 뒤 도착한 응답은 버립니다."
    >
      <ExampleFrame language="tsx" label="겹친 조회와 늦은 응답 예시 코드" code={completeExamples["patterns/data-states/latest-request"]}>
        <LatestRequestExample />
      </ExampleFrame>
      <h3>useLatestRequest로 요청 순서 관리</h3>
      <ul className="site-stack">
        <li>예제의 <code>useLatestRequest</code>는 패키지의 공개 API가 아니라 앱에 복사해 쓰는 코드입니다. 이 예제와 <a href="#/patterns/project-list">조회와 목록</a>, <a href="#/patterns/master-detail">목록과 상세 분할</a>의 복사 코드에 같은 내용이 들어 있으며, 여러 화면에서 사용한다면 한 파일로 옮깁니다.</li>
        <li><code>run(조건)</code>은 이전 요청의 signal을 취소하고 새 요청에 조건과 signal을 전달합니다. 취소한 요청이 늦게 성공하거나 실패해도 결과와 조회 중 표시를 바꾸지 않습니다. 화면을 떠날 때도 요청을 취소합니다.</li>
        <li><code>retry()</code>는 입력 중인 값이 아니라 마지막으로 요청한 조건을 다시 보냅니다. <code>clear()</code>는 요청과 결과를 함께 비우므로 조회 대상이 없어졌을 때 사용합니다.</li>
        <li>조회하거나 실패하는 동안 <code>data</code>에는 마지막으로 성공한 결과가 남습니다. 같은 목록을 다시 조회할 때는 그대로 보여주고, 다른 항목의 상세처럼 대상이 바뀌면 <code>success</code>일 때만 표시합니다.</li>
        <li>요청은 훅을 호출한 곳마다 따로 관리합니다. 목록과 상세처럼 서로 독립된 조회에는 각각 호출해야 한쪽의 새 요청이 다른 쪽을 취소하지 않습니다.</li>
      </ul>
      <h3>사용할 화면 고르기</h3>
      <ul className="site-stack">
        <li><strong>useDataState</strong>: 받은 목록 안에서 검색하고, 화면을 열면 바로 조회하는 목록에 사용합니다. 조건 없이 <code>load(signal)</code>을 호출하며 빈 목록과 검색 결과 없음까지 구분합니다.</li>
        <li><strong>useLatestRequest</strong>: 검색 조건이나 선택한 항목 ID를 서버에 보내는 조회에 사용합니다. 빈 목록의 구분은 화면이 맡습니다.</li>
        <li>조회 라이브러리를 쓰는 앱에서는 그 라이브러리의 취소와 최신 요청 처리를 사용합니다. 두 훅은 응답을 캐시하거나 같은 조회를 합치지 않습니다.</li>
        <li><strong>저장과 삭제</strong>에는 사용하지 않습니다. 요청을 취소해도 서버가 이미 처리했을 수 있으므로 새 요청으로 바꾸지 않고, 응답이 올 때까지 중복 실행을 막습니다. <a href="#/patterns/save-form?section=form-save-pending-title">저장 중 상태와 중복 제출</a>을 참고하세요.</li>
      </ul>
    </Section>
  );
}
