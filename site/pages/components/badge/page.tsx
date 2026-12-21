import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";
import { BadgeOverlayDemos } from "./overlay-demo";

export function BadgeDemos() {
  return (
    <>
      <BadgeOverlayDemos />
      <Section
        id="badge-usage"
        title="사용 기준"
        description="아이콘, 버튼, 아바타 위에 알림을 표시할 때 Badge를 사용합니다."
      >
        <ul className="site-stack">
          <li>개수를 알릴 때는 <code>count</code>를, 알림이 있는지만 알릴 때는 <code>dot</code>을 사용합니다.</li>
          <li>알림이 사라져도 대상을 Badge로 감싼 채 값을 바꾸면 버튼에 포커스가 유지됩니다.</li>
          <li>알림 표시는 스크린 리더가 읽지 않습니다. “읽지 않은 알림 3개”처럼 대상의 접근 가능한 이름에 알림 정보를 포함하세요.</li>
          <li>‘진행 중’, ‘완료’, ‘NEW’처럼 상태나 분류를 나타내는 문구는 <a href="#/components/chips?section=chip-status-title">읽기 전용 Chip</a>으로 표시합니다.</li>
        </ul>
      </Section>
      <APIReference />
    </>
  );
}
