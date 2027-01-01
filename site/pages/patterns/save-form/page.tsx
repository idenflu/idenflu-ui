import { Section } from "../../../components/Section";
import { ExampleCode } from "../../../components/ExampleCode";
import { documentHref } from "../../../document-routes";
import sources from "../../../dist/demo-sources.json";
import { SaveFormDemo } from "./example";
import { SavePendingExample } from "./save-pending.example";

export function SaveFormPattern() {
  return (
    <>
      <Section
        id="save-form-example"
        title="변경 감지와 저장 실패 복구"
        description="저장 실패를 선택해 입력이 유지되는지 확인하고 저장 성공으로 바꿔 다시 시도하세요. 내용을 고친 뒤 닫기를 누르면 계속 작성하거나 변경을 폐기할 수 있습니다."
      >
        <SaveFormDemo />
        <p className="site-caption">모의 서버는 이 화면에서만 응답하며 프로젝트를 실제로 만들지 않습니다.</p>
      </Section>
      <Section
        id="save-form-usage-guide"
        numbered={false}
        title="사용 기준"
        description="등록·수정 화면에서 입력 중인 초안을 서버에 저장하기 전까지 지켜야 할 때 사용합니다."
      >
        <ul>
          <li>초안과 마지막으로 저장한 값을 따로 보관하고 항목별로 비교합니다. 저장에 성공하면 서버가 받은 값을 새 기준으로 삼아 변경 표시와 이탈 확인을 함께 지웁니다.</li>
          <li>저장 중에는 닫기와 목록 이동을 막고, 응답이 오면 다시 사용할 수 있게 합니다. 중복 제출과 늦은 응답은 아래 <a href={documentHref("patterns/save-form", "form-save-pending")}>저장 중 상태와 중복 제출</a>에서 확인합니다.</li>
          <li>저장에 실패하면 입력을 그대로 두고 실패 이유를 알립니다. 같은 저장 버튼으로 다시 시도하며, 저장 버튼은 로딩이 끝나면 포커스를 되찾습니다.</li>
          <li>변경이 없으면 확인 없이 화면을 닫습니다. 변경이 있으면 계속 작성을 기본 선택으로 두고, Escape도 계속 작성으로 처리해 마지막으로 입력하던 필드로 돌아갑니다. 변경 폐기를 골라야만 초안을 지웁니다.</li>
          <li>실제 앱에서는 라우터의 이동 차단과 브라우저의 beforeunload를 같은 변경 여부에 연결합니다. 예제는 문서 사이트의 이동을 막지 않도록 예제 안의 닫기와 목록 이동만 확인합니다.</li>
        </ul>
        <h3>관련 패턴</h3>
        <ul>
          <li><a href={documentHref("patterns/form/project")}>입력 검증과 오류 처리</a> · 오류 요약과 서버가 거절한 값의 표시를 다룹니다.</li>
          <li><a href={documentHref("patterns/project-detail")}>상세 조회와 수정</a> · 목록에서 연 항목을 고치고 목록으로 돌아가는 흐름입니다. 기존 항목을 수정할 때 이 예제의 변경 기준을 함께 적용합니다.</li>
          <li><a href={documentHref("patterns/data-states")}>데이터 상태</a> · 저장이 아닌 조회의 대기·실패·재시도를 구분합니다.</li>
          <li>컴포넌트: <a href={documentHref("components/alert")}>Alert</a>, <a href={documentHref("components/dialog")}>Dialog</a></li>
        </ul>
      </Section>
      <Section
        id="form-save-pending"
        numbered={false}
        title="저장 중 상태와 중복 제출"
        description="공지 저장을 두 번 누르거나 Enter를 연달아 눌러도 저장 요청은 한 번만 보냅니다. 모의 서버의 응답을 직접 골라 실패 뒤 재시도와 늦은 응답을 확인하세요."
      >
        <ExampleCode id="form-save-pending-code" title="저장 중 상태와 중복 제출 전체 코드" code={sources["patterns/save-form/save-pending"]}>
          <SavePendingExample />
        </ExampleCode>
        <ul>
          <li>처리 중인 요청을 ref에 기억해 버튼이 다시 렌더링되기 전에 들어온 두 번째 클릭이나 Enter를 무시합니다. 초기화하거나 화면을 떠나면 요청을 취소해 늦은 응답이 화면을 바꾸지 않게 합니다.</li>
          <li>Button의 loading은 스피너와 aria-busy를 표시하고 버튼을 비활성화합니다. 저장하는 동안 입력은 비활성 대신 읽기 전용으로 바꿔 포커스와 보낸 값을 유지합니다.</li>
          <li>서버는 네트워크 재시도나 다른 탭에서 같은 저장이 다시 도착해도 한 번만 처리하도록 요청 키(Idempotency-Key)나 고유 제약으로 중복을 막습니다.</li>
        </ul>
      </Section>
    </>
  );
}
