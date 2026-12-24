import { Box, CodeBlock, Segmented } from "@idenflu/idf-ui-react";
import { ListIcon, GridIcon, CalendarIcon } from "@idenflu/idf-ui-react/icons";
import { PreviewWidth } from "../../../components/PreviewWidth";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { sizes } from "../control-sizes";
import { APIReference, KeyboardReference } from "./api-reference";
import { SegmentedMotionExample } from "./motion.example";
import { SegmentedNarrowExample } from "./narrow.example";

const viewLabels: Record<string, string> = {
  list: "목록",
  grid: "격자",
  calendar: "캘린더",
};
const viewOptions = ([
  ["list", <ListIcon />],
  ["grid", <GridIcon />],
  ["calendar", <CalendarIcon />],
] as const).map(([value, icon]) => ({
  value,
  label: (
    <>
      {icon}
      {viewLabels[value]}
    </>
  ),
}));

export function SegmentedDemos() {
  return (
    <>
      <Section
        id="segmented-options"
        title="선택형 버튼"
        description="선택형 그룹은 항목 중 하나를 선택합니다. 항목은 1px 선을 공유하며, 선택된 항목은 옅은 프라이머리 배경과 그 선을 덮는 강조 테두리로 표시합니다."
      >
        <Box display="flex" flexWrap="wrap" rowGap={16} columnGap={12}>
          <Segmented
            label="보기 방식"
            options={viewOptions}
            onValueChange={(value) =>
              console.log(`${viewLabels[value]} 보기를 선택했습니다.`)
            }
          />
          <Segmented
            label="조회 기간"
            options={[
              { value: "day", label: "일간" },
              { value: "week", label: "주간" },
              { value: "month", label: "월간" },
            ]}
            defaultValue="week"
          />
        </Box>
        <CodeBlock
          code={optionsUsage}
          language="tsx"
          copy
          aria-label="선택형 버튼 예제 코드"
          maxHeight={480}
        />
      </Section>
      <Section
        id="segmented-usage-guide"
        numbered={false}
        title="사용 기준"
        description="몇 개의 짧은 선택지 중 하나를 바로 적용할 때 Segmented를 사용합니다."
      >
        <ul>
          <li>
            같은 내용의 보기 방식이나 조회 범위를 바꿀 때 사용합니다. 선택마다
            다른 패널을 표시할 때는 <a className="foundation-token-link" href="#/components/tabs">Tabs</a>를 사용합니다.
          </li>
          <li>
            선택지가 많거나 이름이 길면 줄 수가 늘어 비교하기 어려우므로
            <a className="foundation-token-link" href="#/components/select">Select</a>를 사용합니다. 폼에서 설명이 필요한 선택지는 라디오 그룹으로
            표시합니다.
          </li>
          <li>선택지에 상위와 하위가 있으면 <a className="foundation-token-link" href="#/components/tree-select">TreeSelect</a>를 사용합니다.</li>
          <li>화면의 배치를 바꾸는 예제는 <a className="foundation-token-link" href="#/patterns/master-detail">목록과 상세 분할</a>에서 확인합니다.</li>
          <li>
            서로 다른 동작을 실행하는 버튼은 ButtonGroup으로 묶습니다.
          </li>
          <li>
            폼으로 제출할 때는 name을 지정합니다. 선택값은 숨은 입력으로
            함께 제출합니다.
          </li>
        </ul>
      </Section>
      <Section
        id="segmented-sizes"
        title="선택형 버튼 사이즈"
        description="버튼과 같은 sm 32px · md 36px · lg 40px 높이를 사용하며, 아이콘과 좌우 패딩도 함께 조정됩니다."
      >
        <Box
          display="flex"
          flexWrap="wrap"
          rowGap={16}
          columnGap={12}
          overflowX="auto"
        >
          {sizes.map((size) => (
            <Box
              display="flex"
              flexDirection="column"
              justifyContent="center"
              flexShrink={0}
              gap={8}
              key={size}
            >
              <span className="site-caption">
                {size.toUpperCase()}
                {size === "md" ? " · 기본" : ""}
              </span>
              <Segmented
                label={`${size.toUpperCase()} 보기 방식`}
                size={size}
                options={viewOptions}
              />
            </Box>
          ))}
        </Box>
        <CodeBlock
          code={sizesUsage}
          language="tsx"
          copy
          aria-label="선택형 버튼 사이즈 예제 코드"
          maxHeight={480}
        />
      </Section>
      <Section
        id="segmented-narrow"
        numbered={false}
        title="좁은 영역"
        description="모든 항목을 같은 너비로 놓을 수 없으면 글자 길이에 맞춰 줄바꿈합니다. 손잡이로 너비를 바꾸면 줄 수와 선택 표시가 함께 바뀝니다."
      >
        <PreviewWidth label="Segmented 예제 너비">
          <SegmentedNarrowExample />
        </PreviewWidth>
        <CodeBlock
          code={sources["segmented/narrow"]}
          language="tsx"
          copy
          aria-label="좁은 영역 예제 코드"
          maxHeight={480}
        />
      </Section>
      <Section
        id="segmented-motion"
        title="선택 전환"
        description="항목을 선택하면 세 줄이 함께 바뀝니다. 선택값은 바로 바뀌고 배경과 테두리만 이동합니다. 기기에서 동작 줄이기를 켜면 모두 즉시 전환됩니다."
      >
        <SegmentedMotionExample />
        <CodeBlock
          code={sources["segmented/motion"]}
          language="tsx"
          copy
          aria-label="선택 전환 예제 코드"
          maxHeight={480}
        />
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

const optionsUsage = `import { Box, Segmented } from '@idenflu/idf-ui-react';
import { ListIcon, GridIcon, CalendarIcon } from '@idenflu/idf-ui-react/icons';

const viewOptions = [
  { value: 'list', label: <><ListIcon />목록</> },
  { value: 'grid', label: <><GridIcon />격자</> },
  { value: 'calendar', label: <><CalendarIcon />캘린더</> },
];

const periodOptions = [
  { value: 'day', label: '일간' },
  { value: 'week', label: '주간' },
  { value: 'month', label: '월간' },
];

export function SegmentedExample() {
  return (
    <Box display="flex" flexWrap="wrap" rowGap={16} columnGap={12}>
      <Segmented
        label="보기 방식"
        options={viewOptions}
        onValueChange={(value) => console.log(value)}
      />
      <Segmented label="조회 기간" options={periodOptions}
                 defaultValue="week" />
    </Box>
  );
}`;

const sizesUsage = `import { Box, Segmented } from '@idenflu/idf-ui-react';
import { ListIcon, GridIcon, CalendarIcon } from '@idenflu/idf-ui-react/icons';

const viewOptions = [
  { value: 'list', label: <><ListIcon />목록</> },
  { value: 'grid', label: <><GridIcon />격자</> },
  { value: 'calendar', label: <><CalendarIcon />캘린더</> },
];

export function SegmentedSizesExample() {
  return (
    <Box display="flex" flexWrap="wrap" rowGap={16} columnGap={12}>
      <Segmented label="SM 보기 방식" size="sm" options={viewOptions} />
      <Segmented label="MD 보기 방식" size="md" options={viewOptions} />
      <Segmented label="LG 보기 방식" size="lg" options={viewOptions} />
    </Box>
  );
}`;
