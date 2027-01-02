import { RecoveryTable } from "../../../components/RecoveryTable";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { TemplateExample } from "../template-example";

export function CalendarTemplate() {
  return (
    <>
      <Section
        id="calendar-example"
        numbered={false}
        title="일정 보기와 등록, 이동"
        description="월간·주간·일간을 바꿔 가며 일정을 봅니다. 날짜나 시간을 골라 등록하고, 끌거나 메뉴를 사용해 다른 날짜로 옮깁니다."
      >
        <TemplateExample id="calendar" />
      </Section>
      <Section
        id="calendar-usage"
        numbered={false}
        title="사용 기준"
        description="언제 일이 있는지, 서로 겹치는지를 날짜와 시간의 위치로 비교해야 할 때 사용합니다."
      >
        <ul>
          <li>마감일 순서로 처리하는 업무는 날짜로 정렬한 목록이 더 읽기 쉽습니다. 날짜를 입력받기만 할 때는 <a href={documentHref("components/date-picker")}>DatePicker</a>를 사용합니다.</li>
          <li>월간은 바쁜 날을 찾을 때, 주간과 일간은 시간이 겹치는지 볼 때 사용합니다. 보기를 바꿔도 보던 날짜를 유지합니다.</li>
          <li>끌어서 옮기는 동작은 보조 수단입니다. 키보드와 터치에서도 메뉴와 편집 창으로 같은 날짜로 옮길 수 있게 합니다.</li>
          <li>옮길 때는 시각과 기간을 유지하고 날짜만 바꿉니다. 바로 저장되므로 결과를 알리면서 되돌릴 수 있게 합니다.</li>
          <li>회의실처럼 한 번에 하나만 쓸 수 있는 자원은 서버가 겹침을 거절합니다. 어느 일정과 겹치는지 함께 알려야 사용자가 시간을 다시 정할 수 있습니다.</li>
          <li>분류는 색과 함께 글로 적습니다. 좁은 화면에서는 시간표를 줄이지 않고 날짜별 목록으로 바꿉니다. 좁은 월간은 일정을 점으로 표시하고, 4건부터는 ‘4건’처럼 전체 건수를 적습니다.</li>
          <li>앱에서는 보고 있는 기간의 일정만 조회합니다. 여러 지역에서 쓴다면 시간대와 반복 일정을 어떻게 다룰지 먼저 정합니다. 이 예제에는 두 기능이 없습니다.</li>
        </ul>
        <h3>관련 문서</h3>
        <ul>
          <li><a href={documentHref("templates/reservations")}>시설 예약 관리</a> · 날짜보다 공간별 빈 시간을 먼저 비교해야 할 때 봅니다.</li>
          <li><a href={documentHref("patterns/form/project", "form-booking")}>일정 예약</a> · 비어 있는 날짜와 시간을 고르는 입력만 필요할 때 봅니다.</li>
          <li><a href={documentHref("patterns/layout")}>앱 레이아웃</a> · 설비 점검 일정이 들어간 전체 업무 화면을 비교합니다.</li>
        </ul>
      </Section>
      <Section
        id="calendar-recovery"
        numbered={false}
        title="오류와 복구"
        description="옮기지 못한 일정이 옮겨진 것처럼 보이지 않게 하고, 어디를 고치면 되는지 알립니다."
      >
        <RecoveryTable label="일정 관리 오류와 복구" rows={[
          ["옮길 날짜의 회의실이 겹침", "일정은 원래 날짜에 남고, 겹치는 일정의 이름과 시간을 알립니다.", "‘시간이나 장소 바꾸기’를 누르면 옮기려던 날짜로 편집 창이 열립니다."],
          ["일정 이동 요청 실패", "일정은 원래 날짜에 남고 옮기려던 날짜를 기억합니다.", "‘다시 시도’를 누릅니다."],
          ["실수로 다른 날짜에 옮김", "옮긴 날짜와 ‘실행 취소’를 함께 보여 줍니다.", "‘실행 취소’를 누르면 이전 날짜로 돌아갑니다."],
          ["빠졌거나 순서가 맞지 않는 시간", "입력한 내용이 그대로 있고 첫 오류로 포커스가 이동합니다.", "시간을 고치고 다시 저장합니다."],
          ["입력 중에 창 닫기", "저장하지 않은 내용을 버릴지 묻습니다.", "‘계속 입력’을 누르면 이어서 작성합니다."],
        ]} />
      </Section>
      <Section id="calendar-testing" numbered={false} title="테스트 절차" description="위 예제를 새 탭에서 열고 순서대로 확인합니다. 앱에 옮긴 뒤에도 같은 순서로 검사합니다.">
        <ol>
          <li>다음 달로 옮긴 뒤 주간과 일간으로 바꿉니다. 보던 날짜가 유지되고 ‘오늘’을 누르면 돌아와야 합니다.</li>
          <li>제목 없이 일정을 등록해 오류를 확인하고, 제목을 적어 등록합니다. 저장한 날짜로 이동해 새 일정이 보이는지 봅니다.</li>
          <li>일정 메뉴의 ‘다음 날로 옮기기’와 마우스로 끌기를 각각 실행합니다. 시각은 그대로이고 ‘실행 취소’로 되돌아와야 합니다.</li>
          <li>같은 회의실과 시간에 일정을 하나 더 등록합니다. 겹치는 일정을 알려주고 입력한 내용이 남는지 봅니다.</li>
          <li>‘다음 저장 실패’를 고르고 일정을 옮깁니다. 원래 날짜에 남아 있고 ‘다시 시도’로 옮겨져야 합니다.</li>
          <li>여러 날에 걸친 종일 일정과 월말에서 다음 달로 넘어가는 일정을 확인합니다.</li>
          <li>너비를 320px로 좁히고 키보드만으로 일정을 등록하고 옮깁니다. 옮긴 일정으로 포커스가 이어져야 합니다.</li>
        </ol>
      </Section>
    </>
  );
}
