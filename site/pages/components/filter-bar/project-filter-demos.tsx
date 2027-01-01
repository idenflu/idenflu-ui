import { PreviewWidth } from "../../../components/PreviewWidth";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { PeriodExample } from "./period.example";
import { WidthExample } from "./width.example";
import { SurfaceExample } from "./surface.example";
import { ManyFieldsExample } from "./many.example";
import { FailureExample } from "./failure.example";
import { SummaryExample } from "./summary.example";
import { GridExample } from "./grid.example";
import { ActionsExample } from "./actions.example";
import { GroupsExample } from "./groups.example";
import { DetailsExample } from "./details.example";

export function ProjectFilterDemos() {
  return (
    <>
      <Section
        id="filter-bar-period"
        title="기간 조건"
        description="조회하면 시작일과 종료일이 한 칩에 표시됩니다. 종료일을 비우고 조회하면 ‘2026-07-01부터’로 표시됩니다. 기간 칩을 해제하면 편집 중인 날짜도 모두 지웁니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="기간 조건 코드" code={sources["filter-bar/period"]}>
          <PeriodExample />
        </ExampleFrame>
      </Section>
      <Section
        id="filter-bar-width"
        title="필드 너비 조정"
        description="검색어는 22rem, 상태는 10rem에서 시작해 남은 너비를 3 대 1로 나눕니다. 320px로 보기를 눌러 두 필드가 줄바꿈되는 모습을 비교하세요."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="필드 너비 조정 코드" code={sources["filter-bar/width"]}>
          <WidthExample />
        </ExampleFrame>
      </Section>
      <Section
        id="filter-bar-surface"
        title="테두리와 배경으로 외곽 지정"
        description="FilterBar의 className에 테두리, 배경과 안쪽 여백을 지정합니다. 테마를 전환해 입력 경계를 확인하세요."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="테두리와 배경으로 외곽 지정 코드" code={sources["filter-bar/surface"]}>
          <SurfaceExample />
        </ExampleFrame>
      </Section>
      <Section
        id="filter-bar-many"
        title="필드가 많은 조회"
        description="Grid에 container를 지정하고 columns로 열 수를 정합니다. Grid 너비가 26rem 미만이면 1열, 40rem 미만이면 2열, 그 이상이면 3열입니다. 기간을 감싼 Grid의 size를 2로 지정하면 2·3열에서 두 칸을 차지합니다. 레이아웃 CSS는 따로 작성하지 않습니다. 조회하면 직접 지정한 조건만 표시됩니다. 조절 막대로 영역 너비를 바꾸면 FilterBar 안쪽 여백을 뺀 Grid의 실제 너비와 적용 구간을 확인할 수 있습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="필드가 많은 조회 코드" code={sources["filter-bar/many"]}>
          {/* Documentation-only frame; the copied code is many.example.tsx alone. */}
          <PreviewWidth label="필드가 많은 조회 예제 너비">
            <ManyFieldsExample />
          </PreviewWidth>
        </ExampleFrame>
      </Section>
      <Section
        id="filter-bar-grid"
        numbered={false}
        title="필드마다 다른 너비로 배치"
        description="12열 Grid에서 필드마다 차지할 열 수를 정합니다. Grid 너비가 40rem 미만이면 한 줄에 한 필드, 그 이상이면 6·3·3열과 다음 줄 12열, 60rem 이상이면 한 줄에 4·2·2·4열로 놓입니다. 조절 막대로 너비를 바꿔도 입력값과 Tab 순서는 유지됩니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="필드마다 다른 너비로 배치 코드" code={sources["filter-bar/grid"]}>
          <PreviewWidth label="필드마다 다른 너비로 배치 예제 너비">
            <GridExample />
          </PreviewWidth>
        </ExampleFrame>
      </Section>
      <Section
        id="filter-bar-action-layout"
        numbered={false}
        title="조회 버튼 배치"
        description="auto는 공간이 있으면 마지막 필드 옆에, bottom은 필드 아래 줄 끝에 버튼을 놓습니다. stretch는 필드 아래 한 줄을 버튼 수만큼 같은 너비로 나눕니다. 조절 막대로 너비를 줄여도 두 버튼은 같은 줄에 있습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="조회 버튼 배치 코드" code={sources["filter-bar/actions"]}>
          <PreviewWidth label="조회 버튼 배치 예제 너비">
            <ActionsExample />
          </PreviewWidth>
        </ExampleFrame>
      </Section>
      <Section
        id="filter-bar-details"
        numbered={false}
        title="상세 조건 접기"
        description="상세 필터를 눌러 담당자 이메일과 시작 기간을 펼칩니다. 값을 입력하고 접은 뒤 조회해도 조건에 포함됩니다. 이메일을 ‘minsu’까지만 입력하고 접은 뒤 조회하면 상세 조건이 열리고 오류가 있는 필드로 이동합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="상세 조건 접기 코드" code={sources["filter-bar/details"]}>
          <PreviewWidth label="상세 조건 접기 예제 너비">
            <DetailsExample />
          </PreviewWidth>
        </ExampleFrame>
      </Section>
      <Section
        id="filter-bar-groups"
        numbered={false}
        title="같은 항목의 조건 묶기"
        description="같은 group을 지정한 조건은 이름을 한 번만 표시하고 값마다 해제할 수 있습니다. 스위치를 꺼 기존 표시와 비교하세요. ‘입력 초기화’는 편집 중인 필드만 비우고, ‘적용 조건 모두 해제’는 결과에 적용된 조건을 지웁니다. 고정한 조회 범위는 남습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="같은 항목의 조건 묶기 코드" code={sources["filter-bar/groups"]}>
          <GroupsExample />
        </ExampleFrame>
      </Section>
      <Section
        id="filter-bar-failure"
        title="조회 실패와 다시 시도"
        description="실패 재현을 누르면 검색어를 바꿔도 마지막으로 성공한 조건과 결과가 유지됩니다. 다시 시도는 실패 시점의 검색어로 조회합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="조회 실패와 다시 시도 코드" code={sources["filter-bar/failure"]}>
          <FailureExample />
        </ExampleFrame>
      </Section>
      <Section
        id="filter-bar-summary"
        title="적용 조건 요약만 표시"
        description="조건 설정에서 상태를 바꾸고 적용하세요. Drawer를 다시 열지 않고도 칩에서 조건을 하나씩 해제할 수 있습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="적용 조건 요약만 표시 코드" code={sources["filter-bar/summary"]}>
          <SummaryExample />
        </ExampleFrame>
      </Section>
    </>
  );
}
