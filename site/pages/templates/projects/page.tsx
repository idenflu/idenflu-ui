import { RecoveryTable } from "../../../components/RecoveryTable";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { TemplateExample } from "../template-example";

export function ProjectsTemplate() {
  return (
    <>
      <Section
        id="projects-example"
        numbered={false}
        title="일정, 진행 상태와 담당자를 한곳에서 관리"
        description="같은 작업을 간트 차트, 보드와 목록으로 봅니다. 어느 보기에서 바꾸든 다른 보기에 바로 반영합니다."
      >
        <TemplateExample id="projects" />
      </Section>
      <Section
        id="projects-usage"
        numbered={false}
        title="사용 기준"
        description="일정의 선후 관계와 진행 상태를 여러 사람이 함께 관리하는 앱을 새로 시작할 때 사용합니다."
      >
        <ul>
          <li><a href={documentHref("patterns/project-planning")}>프로젝트 일정 관리</a> 패턴과 같은 화면 소스를 사용합니다. 새 앱을 시작한다면 이 템플릿을 내려받고, 이미 있는 앱에 화면 하나를 넣거나 저장 규칙을 자세히 살펴볼 때는 패턴을 봅니다.</li>
          <li>기간과 선후 관계는 간트 차트에서, 진행 상태는 보드에서, 담당자처럼 여러 작업을 한 칸씩 고칠 때는 목록에서 바꿉니다. 작업은 한 배열에만 두고 ID와 바뀐 항목만 저장합니다.</li>
          <li>선행 작업이 끝나지 않으면 완료로 바꿀 수 없습니다. 이 규칙은 세 보기와 서버가 함께 확인합니다. 선행 작업보다 먼저 시작하면 간트 차트에 표시만 하고 날짜를 자동으로 옮기지 않습니다. 업무 규칙이 다르면 <code>rules.ts</code>를 바꿉니다.</li>
          <li>관리자는 모든 항목을, 담당자는 자기 작업의 상태, 진행률과 메모를 바꿉니다. 화면 아래 ‘예제 사용자’에서 권한별 화면을 확인합니다.</li>
          <li>상위 작업, 휴일을 뺀 작업일 계산과 작업 삭제는 다루지 않습니다. 필요하면 <a href={documentHref("components/gantt-chart")}>GanttChart</a>와 <a href={documentHref("components/kanban-board")}>KanbanBoard</a> 문서를 참고해 추가합니다.</li>
        </ul>
        <h3>모의 API의 한계</h3>
        <ul>
          <li>작업, 변경 이력과 보기 설정은 화면을 여는 동안만 메모리에 있습니다. 새로고침하면 처음으로 돌아갑니다. 배율, 열 너비와 조건을 남기려면 <code>ProjectPlanning</code>의 <code>storage</code>를 브라우저 저장소나 서버에 연결합니다.</li>
          <li>버전 비교와 저장은 한 화면 안에서만 순서를 지킵니다. 실제 서버에서는 두 작업을 한 번의 갱신으로 처리해야 합니다.</li>
          <li>다른 사람의 변경을 실시간으로 받지 않습니다. 필요하면 <code>PlanApi</code>의 <code>subscribe</code>를 WebSocket이나 주기적인 조회에 연결합니다. 탭 두 개가 함께 바뀌는 예제는 패턴 문서에 있습니다.</li>
          <li>오늘은 예제 날짜에 맞춰 고정했습니다. API를 연결할 때 <code>planToday</code>를 실제 날짜로 바꿉니다.</li>
        </ul>
        <h3>관련 문서</h3>
        <ul>
          <li><a href={documentHref("templates/calendar")}>일정 관리</a> · 기간보다 날짜와 시간의 겹침을 봐야 할 때 봅니다.</li>
          <li><a href={documentHref("patterns/project-workflow")}>조회부터 저장까지</a> · 서버에서 한 페이지씩 조회하는 목록이 중심일 때 봅니다.</li>
        </ul>
      </Section>
      <Section
        id="projects-recovery"
        numbered={false}
        title="오류와 복구"
        description="저장하지 못한 작업만 되돌리고, 바꾸려던 내용은 다시 보낼 수 있게 남깁니다."
      >
        <RecoveryTable label="프로젝트 관리 오류와 복구" rows={[
          ["끝나지 않은 선행 작업이 있는데 완료로 변경", "보드에서는 이동 메뉴에 남은 작업을 알리고, 목록과 상세에서는 입력 옆에 이유를 표시합니다. 어느 보기에서도 상태가 바뀌지 않습니다.", "선행 작업을 먼저 완료합니다."],
          ["간트 차트나 보드의 저장 실패", "그 작업만 이전 값으로 돌아가고 바꾸려던 내용은 위쪽에 보관합니다.", "‘다시 시도’를 누르거나 변경을 버립니다."],
          ["상세나 목록의 저장 실패", "입력한 값이 그대로 있습니다.", "같은 자리에서 다시 저장합니다."],
          ["다른 편집자가 먼저 저장", "편집 시작 값, 내 변경과 최신 값을 비교합니다.", "저장할 값을 고르거나 ‘나중에 결정’을 누릅니다."],
          ["실수로 바꿈", "저장한 내용과 ‘실행 취소’를 함께 표시합니다.", "‘실행 취소’를 누르거나 나중에 변경 이력에서 복구합니다."],
          ["조회 실패", "작업 영역에 실패를 알립니다.", "‘다시 조회’를 누릅니다."],
        ]} />
      </Section>
      <Section id="projects-testing" numbered={false} title="테스트 절차" description="위 예제를 새 탭에서 열고 순서대로 확인합니다. 앱에 옮긴 뒤에도 같은 순서로 검사합니다.">
        <ol>
          <li>간트 차트에서 ‘알림 문구 정리’의 기간을, 목록에서 담당자를, 보드에서 상태를 바꿉니다. 세 보기에 세 값이 모두 반영되고 변경 이력에 세 번 남아야 합니다.</li>
          <li>보드에서 ‘통합 테스트’의 이동 메뉴를 엽니다. 완료로 옮길 수 없고 남은 선행 작업을 알려야 합니다. 목록에서도 완료로 저장되지 않아야 합니다.</li>
          <li>‘다음 저장 실패’를 고르고 카드를 옮깁니다. 원래 열로 돌아온 뒤 ‘다시 시도’로 옮겨져야 합니다.</li>
          <li>화면 아래 ‘동시 수정 만들기’를 누르고 작업의 상세를 저장합니다. 비교 창이 열리고, ‘나중에 결정’을 누르면 입력이 남아 있어야 합니다.</li>
          <li>‘예제 사용자’를 담당자와 열람자로 바꿉니다. 권한이 없는 편집은 보이지 않거나 사용할 수 없어야 합니다.</li>
          <li>‘데이터 없이 시작’에서 첫 작업을 추가합니다. 세 보기에 모두 보여야 합니다.</li>
          <li>너비를 320px로 좁히고 키보드만으로 카드를 옮기고 상세를 저장합니다. 닫은 뒤 포커스가 이어져야 합니다.</li>
        </ol>
      </Section>
    </>
  );
}
