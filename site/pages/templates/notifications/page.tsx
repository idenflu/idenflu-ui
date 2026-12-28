import { RecoveryTable } from "../../../components/RecoveryTable";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { TemplateExample } from "../template-example";

export function NotificationsTemplate() {
  return (
    <>
      <Section
        id="notifications-example"
        numbered={false}
        title="알림 확인부터 업무 처리까지"
        description="유형과 읽음 상태로 알림을 골라 봅니다. 알림을 누르면 읽음으로 바뀌면서 관련 업무가 열리고, 처리한 뒤 보던 알림으로 돌아옵니다."
      >
        <TemplateExample id="notifications" />
      </Section>
      <Section
        id="notifications-usage"
        numbered={false}
        title="사용 기준"
        description="자리를 비운 동안 온 소식이나 여러 업무의 요청을 나중에 다시 찾아야 할 때 사용합니다."
      >
        <ul>
          <li>방금 누른 버튼의 결과는 <a href={documentHref("components/toast")}>Toast</a>로, 화면 전체에 계속 적용되는 상태는 <a href={documentHref("components/alert")}>Alert</a>로 알립니다. 알림 센터에는 다시 볼 필요가 있는 소식만 쌓습니다.</li>
          <li>제목만 보고 무엇을 해야 하는지 알 수 있게 적고, 보낸 사람과 시각을 함께 보여 줍니다. 누르면 알림 상세가 아니라 처리할 업무를 바로 엽니다.</li>
          <li>읽음과 처리 완료를 구분합니다. 읽은 알림도 업무가 끝나지 않았을 수 있으므로 처리한 알림에는 ‘처리 완료’를 따로 표시합니다.</li>
          <li>읽지 않음은 점과 함께 글로도 전달하고, 메뉴에는 읽지 않은 수를 표시합니다.</li>
          <li>‘읽지 않은 알림만’ 보는 중에 읽은 알림은 조건을 바꿀 때까지 목록에 남깁니다. 바로 사라지면 보던 자리를 잃습니다.</li>
          <li>모두 읽음은 지금 보이는 유형에만 적용하고 건수를 버튼에 적습니다. 실행한 뒤에는 되돌릴 수 있게 합니다.</li>
        </ul>
        <h3>관련 문서</h3>
        <ul>
          <li><a href={documentHref("templates/approvals")}>전자결재</a> · 알림에서 연 결재 문서를 승인하거나 반려하는 흐름입니다.</li>
          <li><a href={documentHref("patterns/project-detail")}>상세 조회와 수정</a> · 항목을 보고 원래 위치로 돌아오는 기준입니다.</li>
        </ul>
      </Section>
      <Section
        id="notifications-recovery"
        numbered={false}
        title="오류와 복구"
        description="읽음 상태를 저장하지 못해도 업무는 계속 볼 수 있어야 합니다."
      >
        <RecoveryTable label="알림 센터 오류와 복구" rows={[
          ["읽음 상태 저장 실패", "알림은 읽지 않은 상태로 남습니다. 함께 연 업무는 그대로 볼 수 있습니다.", "안내의 ‘다시 시도’를 누릅니다."],
          ["실수로 모두 읽음 처리", "처리한 건수와 ‘실행 취소’를 함께 보여 줍니다.", "‘실행 취소’를 누르면 다시 읽지 않음으로 바뀝니다."],
          ["업무 처리나 댓글 등록 실패", "업무 상태가 바뀌지 않고 작성한 댓글이 남습니다.", "같은 버튼을 다시 누릅니다."],
          ["삭제되었거나 주소가 바뀐 업무", "찾을 수 없는 업무 번호와 이유를 보여 줍니다.", "업무 목록으로 이동해 다시 찾습니다."],
          ["알림 조회 실패", "빈 목록 대신 불러오지 못했다고 알립니다.", "‘다시 조회’를 누릅니다."],
        ]} />
      </Section>
      <Section id="notifications-testing" numbered={false} title="테스트 절차" description="위 예제를 새 탭에서 열고 순서대로 확인합니다. 앱에 옮긴 뒤에도 같은 순서로 검사합니다.">
        <ol>
          <li>‘읽지 않은 알림만’을 켜고 알림을 엽니다. 돌아왔을 때 같은 조건이 남고 열었던 알림으로 포커스가 돌아와야 합니다.</li>
          <li>유형을 하나 고르고 모두 읽음을 누릅니다. 다른 유형의 알림은 그대로이고, ‘실행 취소’로 되돌아오는지 봅니다.</li>
          <li>‘다음 저장 실패’를 고르고 읽음으로 표시합니다. 읽지 않은 수가 줄지 않고 ‘다시 시도’로 저장되어야 합니다.</li>
          <li>업무에 댓글을 적다가 알림 목록에 다녀옵니다. 적던 댓글이 남아 있어야 합니다.</li>
          <li>업무를 승인하거나 완료한 뒤 알림 목록에 ‘처리 완료’가 표시되는지 봅니다. 브라우저의 뒤로 가기로 돌아올 때도 같은지 확인합니다.</li>
          <li>너비를 320px로 좁히고 키보드만으로 유형을 바꿔 알림을 엽니다. 가로 스크롤 없이 모든 버튼에 닿아야 합니다.</li>
        </ol>
      </Section>
    </>
  );
}
