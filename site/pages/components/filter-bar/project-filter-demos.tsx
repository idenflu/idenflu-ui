import { CodeBlock } from "@idenflu/idf-ui-react";
import { PreviewWidth } from "../../../components/PreviewWidth";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { PeriodExample } from "./period.example";
import { WidthExample } from "./width.example";
import { SurfaceExample } from "./surface.example";
import { ManyFieldsExample } from "./many.example";
import { FailureExample } from "./failure.example";
import { SummaryExample } from "./summary.example";

export function ProjectFilterDemos() {
  return (
    <>
      <Section
        id="filter-bar-period"
        title="기간 조건"
        description="조회하면 시작일과 종료일이 한 칩에 표시됩니다. 종료일을 비우고 조회하면 ‘2026-07-01부터’로 표시됩니다. 기간 칩을 해제하면 편집 중인 날짜도 모두 지웁니다."
      >
        <PeriodExample />
        <CodeBlock language="tsx" copy maxHeight={320}
          aria-label="기간 조건 코드" code={sources["filter-bar/period"]} />
      </Section>
      <Section
        id="filter-bar-width"
        title="필드 너비 조정"
        description="검색어는 22rem, 상태는 10rem에서 시작해 남은 너비를 3 대 1로 나눕니다. 320px로 보기를 눌러 두 필드가 줄바꿈되는 모습을 비교하세요."
      >
        <WidthExample />
        <CodeBlock language="tsx" copy maxHeight={320}
          aria-label="필드 너비 조정 코드" code={sources["filter-bar/width"]} />
      </Section>
      <Section
        id="filter-bar-surface"
        title="테두리와 배경으로 외곽 지정"
        description="FilterBar의 className에 테두리, 배경과 안쪽 여백을 지정합니다. 테마를 전환해 입력 경계를 확인하세요."
      >
        <SurfaceExample />
        <CodeBlock language="tsx" copy maxHeight={320}
          aria-label="테두리와 배경으로 외곽 지정 코드" code={sources["filter-bar/surface"]} />
      </Section>
      <Section
        id="filter-bar-many"
        title="필드가 많은 조회"
        description="Grid에 container를 지정하고 columns로 열 수를 정합니다. Grid 너비가 26rem 미만이면 1열, 40rem 미만이면 2열, 그 이상이면 3열입니다. 기간을 감싼 Grid의 size를 2로 지정하면 2·3열에서 두 칸을 차지합니다. 레이아웃 CSS는 따로 작성하지 않습니다. 조회하면 직접 지정한 조건만 표시됩니다. 조절 막대로 영역 너비를 바꾸면 FilterBar 안쪽 여백을 뺀 Grid의 실제 너비와 적용 구간을 확인할 수 있습니다."
      >
        {/* Documentation-only frame; the copied code is many.example.tsx alone. */}
        <PreviewWidth label="필드가 많은 조회 예제 너비">
          <ManyFieldsExample />
        </PreviewWidth>
        <CodeBlock language="tsx" copy maxHeight={320}
          aria-label="필드가 많은 조회 코드" code={sources["filter-bar/many"]} />
      </Section>
      <Section
        id="filter-bar-failure"
        title="조회 실패와 다시 시도"
        description="실패 재현을 누르면 검색어를 바꿔도 마지막으로 성공한 조건과 결과가 유지됩니다. 다시 시도는 실패 시점의 검색어로 조회합니다."
      >
        <FailureExample />
        <CodeBlock language="tsx" copy maxHeight={320}
          aria-label="조회 실패와 다시 시도 코드" code={sources["filter-bar/failure"]} />
      </Section>
      <Section
        id="filter-bar-summary"
        title="적용 조건 요약만 표시"
        description="조건 설정에서 상태를 바꾸고 적용하세요. Drawer를 다시 열지 않고도 칩에서 조건을 하나씩 해제할 수 있습니다."
      >
        <SummaryExample />
        <CodeBlock language="tsx" copy maxHeight={320}
          aria-label="적용 조건 요약만 표시 코드" code={sources["filter-bar/summary"]} />
      </Section>
    </>
  );
}
