import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { DashboardDemo } from "./example";

export function DashboardPattern() {
  return (
    <>
      <Section
        id="dashboard-example"
        title="기간별 지표와 추이, 요약 표"
        description="조회 기간을 바꾸면 핵심 지표, 주별 차트와 표가 같은 응답으로 함께 바뀝니다. 2026년 9월은 집계값이 모두 0인 기간, 8월은 집계 데이터가 없는 기간입니다. 조회 실패 재현을 누른 뒤 다시 조회하면 같은 기간을 다시 요청합니다."
      >
        <DashboardDemo />
        <p className="site-caption">예제 데이터는 이 화면에서만 계산하며 실제 서버에 요청하지 않습니다.</p>
      </Section>
      <Section
        id="dashboard-usage-guide"
        numbered={false}
        title="사용 기준"
        description="같은 기간의 핵심 지표와 변화를 한 화면에서 판단하고, 필요한 수치를 표에서 확인할 때 사용합니다."
      >
        <ul>
          <li>조회 기간은 화면의 공통 조건으로 하나만 둡니다. 지표, 차트와 표는 같은 응답에서 계산해 표의 합계가 지표와 일치하게 합니다.</li>
          <li>집계 기간과 비교 기간은 지표 위에 한 번만 적고, 단위는 값에 붙입니다. 비교할 집계가 없으면 비교하지 않았다고 알립니다. 증감은 증가·감소와 개선·악화를 글로 쓰고, 방향에 좋고 나쁨이 없는 접수 건수에는 판단을 붙이지 않습니다.</li>
          <li>기한 초과는 1건 이상이면서 정한 기준을 넘었을 때만 강조하고, 색과 함께 ‘조치 필요’를 적습니다. 이 예제는 접수의 5% 이상을 기준으로 삼으며, 실제 화면에서는 업무 기준에 맞게 바꿉니다.</li>
          <li>응답 대기, 값이 0인 기간, 집계 데이터 없음, 조회 실패를 다르게 표시합니다. 접수가 0건이면 처리율을 0%로 쓰지 않고 계산하지 않았다고 알립니다. 실패하면 이전 기간의 수치를 남기지 않고 같은 조건으로 다시 조회하게 합니다.</li>
          <li>차트는 <a href={documentHref("components/charts")}>BarChart</a>의 기본 스타일을 씁니다. 비교 기준인 접수는 푸른 회색, 처리 완료는 강조색으로 표시하고 주마다 두 값을 적습니다. 같은 수치를 글 요약과 표로도 제공합니다.</li>
          <li>주 이름만으로 기간을 알기 어려우면 날짜 범위를 함께 표시합니다. 폭이 모자라면 축에서는 숨기고, 고른 주의 날짜를 툴팁에 표시합니다.</li>
          <li>지표는 한 줄에 네 개를 놓고, Grid의 열 수로 넓이에 맞춰 2열이나 1열로 줄입니다. 좁은 화면에서 제목과 값은 잘리지 않고 줄바꿈하며, 열이 많은 표는 표 영역 안에서만 가로로 스크롤합니다.</li>
        </ul>
        <h3>관련 패턴</h3>
        <ul>
          <li><a href={documentHref("patterns/layout")}>앱 레이아웃</a> · 사이드바와 업무 홈을 포함한 전체 화면 샘플입니다. 대시보드를 업무 홈에 넣을 때 화면 구조를 참고합니다.</li>
          <li><a href={documentHref("patterns/data-states")}>데이터 상태</a> · 목록의 로딩, 실패와 재시도, 데이터 없음과 검색 결과 없음을 구분합니다. 이 예제는 같은 기준을 지표 화면에 적용합니다.</li>
          <li><a href={documentHref("patterns/project-list")}>조회와 목록</a> · 조건으로 항목을 찾고 선택하는 화면입니다. 지표에서 세부 항목으로 이동할 때 연결합니다.</li>
          <li><a href={documentHref("components/grid")}>Grid</a> · 컨테이너 넓이에 따라 열 수를 바꾸는 기준을 설명합니다.</li>
          <li>컴포넌트: <a href={documentHref("components/skeleton")}>Skeleton</a>, <a href={documentHref("components/table")}>Table</a></li>
        </ul>
      </Section>
    </>
  );
}
