import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { ChartDashboardDemo, type ChartPalette } from "./dashboard-demo";
import { ChartDecisionTable } from "./decisions";
import { ChartLimitsDemo } from "./limits-demo";

export function ChartsPage() {
  const [palette, setPalette] = useState<ChartPalette>("tokens");
  return (
    <>
      <Alert severity="info">
        <AlertTitle>개발 중인 차트 미리보기</AlertTitle>
        <AlertDescription>
          이 문서에서 차트의 색상과 표시 방식을 비교해 보세요. 이름과 동작은 바뀔 수 있으며 아직 React 패키지에 포함되지 않습니다.
        </AlertDescription>
      </Alert>
      <Section
        id="charts-dashboard"
        title="월별 접수 및 처리 대시보드"
        description="조회 월을 바꾸면 지표, 차트와 표가 함께 바뀝니다. 차트에서 고른 주는 표로 전환해도 표시됩니다. 9월은 모든 값이 0건이고 8월은 집계 데이터가 없습니다."
      >
        <ChartDashboardDemo palette={palette} onPaletteChange={setPalette} />
      </Section>
      <Section
        id="charts-limits"
        title="라벨 배치와 누적 막대"
        description="최신값이 모두 같거나 채널명이 길 때 이름과 값을 어디에 놓는지 확인합니다. 누적 막대에서는 11월 3주의 처리 완료 46건과 미처리 1건을 비교합니다."
      >
        <ChartLimitsDemo palette={palette} />
      </Section>
      <Section
        id="charts-decisions"
        title="차트 12종 선별 결과"
        description="7가지 표현을 컴포넌트 4개로 묶고 2종은 문서 예제로 둡니다. 나머지 3종은 실제 화면에서 필요해질 때 다시 검토합니다."
      >
        <ChartDecisionTable />
      </Section>
      <Section
        id="charts-guidelines"
        title="표시 기준"
        description="미리보기에 적용한 규칙입니다."
      >
        <ul>
          <li>계열은 색, 마커와 선 패턴을 함께 씁니다. 표시 순서나 강조할 채널을 바꿔도 채널마다 같은 조합을 유지합니다.</li>
          <li>선 끝 라벨을 놓고도 그림 영역이 300px 이상이면 이름과 최신값을 선 끝에 적습니다. 그보다 좁으면 차트 위 범례로 옮기고 고른 주의 값을 표시합니다.</li>
          <li>막대는 0에서 시작합니다. 숫자가 막대 폭에 들어가지 않으면 막대 위 표기를 생략하고 고른 주의 값을 차트 위에 표시합니다.</li>
          <li>작은 구간도 실제 비율로 그립니다. 폭을 늘리는 대신 건수와 비중을 옆이나 표에 적습니다.</li>
          <li>0건은 값으로 그리고 집계가 없는 주에서는 선을 끊습니다. 전체가 0건이면 비중과 처리율을 계산하지 않습니다.</li>
          <li>4색 후보는 비교용입니다. 색각 이상 조건에서 전화와 방문을 색만으로 구분하기 어려워 차트 전용 색상 토큰으로 정하지 않았습니다.</li>
        </ul>
        <p>로딩과 조회 실패를 포함한 화면 흐름은 <a href={documentHref("patterns/dashboard")}>대시보드 패턴</a>에서 확인합니다.</p>
      </Section>
    </>
  );
}
