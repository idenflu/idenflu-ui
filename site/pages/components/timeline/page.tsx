import * as React from "react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference } from "./api-reference";
import { ApprovalTimeline } from "./approval.example";
import { ProjectChangeHistory } from "./changes.example";
import { ExampleSource } from "../../../components/ExampleSource";
import { HistoryTimeline } from "./history.example";

export function TimelinePage() {
  return (
    <>
      <Section id="timeline-history" numbered={false} title="작업 이력" description="일어난 일을 앱이 정한 순서대로 표시합니다. 본문과 상태가 없는 기록도 함께 놓을 수 있습니다.">
        <ExampleFrame language="tsx" maxHeight={480} label="작업 이력 코드" code={sources["timeline/history"]}>
          <HistoryTimeline />
        </ExampleFrame>
      </Section>
      <Section id="timeline-usage" numbered={false} title="사용 기준" description="Timeline은 이미 일어난 사건의 기록을, Stepper는 정해진 절차에서 지금 있는 위치를 보여 줍니다.">
        <ul>
          <li>반려와 재요청처럼 <strong>같은 사건이 반복될 수 있으면</strong> Timeline을 사용합니다. 앞으로 남은 단계를 안내하려면 <a href="#/components/stepper">Stepper</a>를 사용합니다. Stepper의 ‘완료’는 지나온 단계를 뜻하고, Timeline의 상태는 그 사건의 결과를 뜻합니다.</li>
          <li>컴포넌트는 순서를 바꾸거나 날짜별로 묶지 않습니다. 정렬 방향, 시간대 변환, 날짜 그룹과 더 불러오기는 앱이 정합니다.</li>
          <li>상태는 색과 함께 <strong>status 문구</strong>로 적습니다. 표시점, 아이콘, 연결선은 보조 기술이 읽지 않습니다.</li>
          <li>기록마다 안정적인 id를 사용합니다. 시각이나 상태가 같아도 id는 달라야 합니다.</li>
          <li>상세 보기는 action에 Link나 Button을 넣습니다. Tab은 이 요소에만 멈춥니다.</li>
          <li>목록에는 aria-label로 어떤 기록인지 적습니다.</li>
        </ul>
      </Section>
      <Section id="timeline-approval" numbered={false} title="승인 내역" description="요청, 반려, 재요청, 승인이 같은 날과 다른 날에 이어지는 흐름입니다.">
        <ExampleFrame language="tsx" maxHeight={480} label="승인 내역 코드" code={sources["timeline/approval"]}>
          <ApprovalTimeline />
        </ExampleFrame>
      </Section>
      <Section id="timeline-changes" numbered={false} title="변경 전후 비교" description="기록의 ‘변경 내용 비교’를 누르면 그때의 직전 값과 직후 값을 표로 확인합니다. ‘비교 닫기’나 Escape를 누르면 고른 기록의 버튼으로 돌아갑니다.">
        <ExampleSource id="timeline-changes-code" title="변경 전후 비교 전체 코드" label="변경 전후 비교 예제 코드" code={sources["timeline/changes"]}>
          <ProjectChangeHistory />
        </ExampleSource>
        <ul>
          <li>이미 저장된 기록을 조회하는 예제입니다. 이력 저장, 버전 복원, 수정 충돌 처리는 포함하지 않습니다.</li>
          <li>비교에는 기록에 남긴 값을 사용합니다. 현재 값으로 과거 값을 다시 만들지 않습니다.</li>
          <li>바뀐 항목만 표시하고 추가·변경·삭제를 문구로 적습니다. 값이 없으면 ‘값 없음’, 비워 둔 값은 ‘빈 값’, 숫자 0은 0입니다.</li>
          <li>열람 권한이 없는 항목은 서버에서 제외해 전달합니다. 화면에서 숨기는 것으로 대신하지 않습니다.</li>
        </ul>
      </Section>
      <APIReference />
    </>
  );
}
