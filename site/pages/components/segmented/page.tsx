import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Box, CodeBlock, Icon, Segmented } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { sizes } from "../control-sizes";
import { APIReference } from "./api-reference";

const viewLabels: Record<string, string> = {
  list: "목록",
  grid: "격자",
  calendar: "캘린더",
};
const viewOptions = (["list", "grid", "calendar"] as const).map((value) => ({
  value,
  label: (
    <>
      <Icon name={value} />
      {viewLabels[value]}
    </>
  ),
}));

export function SegmentedDemos() {
  const [feedback, setFeedback] = React.useState("");
  return (
    <>
      <Section
        id="segmented-options"
        title="선택형 버튼"
        description="선택형 그룹은 항목 중 하나를 선택합니다. 선택된 항목은 트랙 안쪽의 칩으로 옅은 프라이머리 배경과 강조 테두리를 표시합니다."
      >
        {/* Wrap the comparison on narrow screens. Each wrapper keeps its Segmented at full width; a wider one scrolls here instead of overlapping options. */}
        <Box
          display="flex"
          flexWrap="wrap"
          alignItems="flex-start"
          rowGap={16}
          columnGap={12}
          overflowX="auto"
        >
          <Box flexShrink={0}>
            <Segmented
              label="보기 방식"
              options={viewOptions}
              onValueChange={(value) =>
                console.log(`${viewLabels[value]} 보기를 선택했습니다.`)
              }
            />
          </Box>
          <Box flexShrink={0}>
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
        </Box>
        <CodeBlock
          code={`import { Icon, Segmented } from '@idenflu/idf-ui-react';

<Segmented label="보기 방식" size="md" defaultValue="list"
  options={[
    { value: 'list', label: <><Icon name="list" />목록</> },
    { value: 'grid', label: <><Icon name="grid" />격자</> },
    { value: 'calendar', label: <><Icon name="calendar" />캘린더</> },
  ]}
/>`}
          language="tsx"
          copy
          maxHeight={480}
        />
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
          code={`import { Icon, Segmented } from '@idenflu/idf-ui-react';

<Segmented label="보기 방식" size="md" defaultValue="list"
  options={[
    { value: 'list', label: <><Icon name="list" />목록</> },
    { value: 'grid', label: <><Icon name="grid" />격자</> },
    { value: 'calendar', label: <><Icon name="calendar" />캘린더</> },
  ]}
/>`}
          language="tsx"
          copy
          maxHeight={480}
        />
      </Section>
      <APIReference />
    </>
  );
}
