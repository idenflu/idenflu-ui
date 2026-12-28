import { RecoveryTable } from "../../../components/RecoveryTable";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { TemplateExample } from "../template-example";

export function JobsTemplate() {
  return (
    <>
      <Section
        id="jobs-example"
        numbered={false}
        title="작업 시작부터 실패한 항목 재시도까지"
        description="거래처를 골라 안내를 보내고, 다른 메뉴를 보면서 진행률을 확인합니다. 보내지 못한 곳은 이유를 확인해 고친 뒤 그곳에만 다시 보냅니다."
      >
        <TemplateExample id="jobs" />
      </Section>
      <Section
        id="jobs-usage"
        numbered={false}
        title="사용 기준"
        description="사용자가 기다리는 동안 다른 일을 해야 할 만큼 오래 걸리는 처리에 사용합니다."
      >
        <ul>
          <li>몇 초 안에 끝나는 처리는 <a href={documentHref("patterns/bulk-actions")}>일괄 처리</a>처럼 그 자리에서 결과를 보여 줍니다. 작업 목록을 따로 두면 결과를 보러 가는 단계만 늘어납니다.</li>
          <li>작업은 화면이 아니라 서버에서 이어집니다. 메뉴를 옮기거나 새로고침해도 멈추지 않게 하고, 화면은 서버에 있는 진행 상황을 다시 읽습니다.</li>
          <li>진행률은 막대와 함께 ‘30곳 중 14곳 처리’처럼 실제 건수로 적습니다. 순서를 기다리는 작업에는 앞선 작업 수를 보여 줍니다.</li>
          <li>취소는 남은 항목만 멈춥니다. 실행하기 전에 이미 처리해 되돌릴 수 없는 건수와 멈출 건수를 나눠 알립니다.</li>
          <li>일부만 실패하면 성공과 실패를 항목별로 남깁니다. 다시 시도할 때는 실패한 항목만 보내 이미 받은 거래처에 같은 안내가 가지 않게 합니다.</li>
          <li>같은 대상에 같은 작업이 진행 중이면 시작할 때 빼고 그 수를 알립니다. 서버도 중복 요청을 거절해야 합니다.</li>
          <li>작업이 끝나면 어느 메뉴에 있든 한 번 알리고 결과로 이동할 수 있게 합니다. 진행 중인 작업이 없으면 다시 조회하지 않습니다.</li>
        </ul>
        <h3>관련 문서</h3>
        <ul>
          <li><a href={documentHref("patterns/bulk-actions")}>일괄 처리</a> · 고른 항목을 바로 바꾸고 실패한 항목만 남기는 흐름입니다.</li>
          <li><a href={documentHref("templates/excel-import")}>엑셀 일괄 등록</a> · 처리할 항목을 파일로 받아 검증할 때 봅니다.</li>
          <li><a href={documentHref("components/progress")}>Progress</a> · 진행률의 이름과 값을 정하는 기준입니다.</li>
        </ul>
      </Section>
      <Section
        id="jobs-recovery"
        numbered={false}
        title="오류와 복구"
        description="작업의 실패와 화면의 연결 실패를 구분하고, 이미 처리한 항목을 다시 처리하지 않게 합니다."
      >
        <RecoveryTable label="대량 작업 오류와 복구" rows={[
          ["일부 항목 실패", "작업에 실패한 건수가 남고 상세를 열면 실패한 항목과 이유가 먼저 보입니다.", "이메일처럼 고칠 수 있는 값을 고친 뒤 실패한 항목만 다시 시도합니다."],
          ["진행 상황 조회 실패", "마지막으로 확인한 진행률이 남고, 작업은 서버에서 계속된다고 알립니다.", "‘다시 연결’을 누르면 최신 상태를 읽습니다."],
          ["작업 시작 실패", "보내기 창과 선택한 거래처가 그대로 남습니다.", "‘보내기 시작’을 다시 누릅니다."],
          ["취소하는 사이 작업 완료", "취소할 항목이 없으며 모두 처리했다고 알립니다.", "작업 결과를 확인합니다."],
          ["재시도 요청 실패", "해당 작업 옆에 이유가 표시되고 실패한 항목은 그대로 남습니다.", "같은 버튼을 다시 누릅니다."],
        ]} />
      </Section>
      <Section id="jobs-testing" numbered={false} title="테스트 절차" description="위 예제를 새 탭에서 열고 순서대로 확인합니다. 앱에 옮긴 뒤에도 같은 순서로 검사합니다.">
        <ol>
          <li>거래처를 여러 곳 골라 안내를 보낸 뒤 ‘작업 현황’으로 옮깁니다. 진행률이 이어지고 끝나면 알림이 한 번 나타나야 합니다.</li>
          <li>진행 중인 작업에서 ‘작업 취소’를 누릅니다. 이미 처리한 곳과 멈출 곳의 수가 나뉘고, 취소한 뒤 남은 곳은 ‘보내지 않음’이 되는지 봅니다.</li>
          <li>실패가 있는 작업을 열어 잘못된 이메일을 고치고 다시 시도합니다. 실패했던 곳만 처리되고 완료한 곳의 시도 횟수는 그대로여야 합니다.</li>
          <li>작업이 진행되는 동안 ‘조회 실패로 다시 열기’를 고릅니다. ‘다시 조회’를 누르면 목록이 나타나고 작업이 계속되어야 합니다.</li>
          <li>‘다음 저장 실패’를 고르고 작업을 시작합니다. 선택한 거래처가 남아 있고 다시 누르면 한 번만 시작되는지 봅니다.</li>
          <li>너비를 320px로 좁히고 키보드만으로 작업을 시작해 상세를 열었다가 돌아옵니다. 보던 작업으로 포커스가 돌아와야 합니다.</li>
        </ol>
      </Section>
    </>
  );
}
