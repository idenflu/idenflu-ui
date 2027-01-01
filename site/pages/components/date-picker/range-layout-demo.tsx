import { Box, DateRangePicker } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const layouts = [
  { rangeLayout: "auto", name: "자동 · auto" },
  { rangeLayout: "inline", name: "한 줄 · inline" },
  { rangeLayout: "stacked", name: "두 줄 · stacked" },
] as const;

const widths = [
  { width: 240, title: "최대 폭 240px", suffix: "240" },
  { width: 640, title: "최대 폭 640px", suffix: "640" },
] as const;

const code = `import { DateRangePicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function RangeLayoutExample() {
  return <>
    {/* 생략하면 auto: 필드 폭이 18em보다 좁을 때만 두 줄로 바뀝니다. */}
    <DateRangePicker label="조회 기간" defaultValue={['2026-11-02', '2026-11-06']} />
    {/* 조회 행처럼 높이를 맞춰야 하면 한 줄로 고정하고 필드 폭을 18em 이상으로 둡니다. */}
    <DateRangePicker label="조회 기간" rangeLayout="inline" defaultValue={['2026-11-02', '2026-11-06']} />
    {/* 좁은 사이드 패널에서는 폭과 관계없이 두 줄로 고정합니다. */}
    <DateRangePicker label="조회 기간" rangeLayout="stacked" defaultValue={['2026-11-02', '2026-11-06']} />
  </>;
}`;

export function DateRangeLayoutDemo() {
  return (
    <Section
      id="date-range-layout"
      numbered={false}
      title="기간 입력 배치"
      description="DateRangePicker는 필드 폭이 18em(기본 글자 크기 14px에서 252px)보다 좁으면 값이 잘리지 않도록 시작일과 종료일을 두 줄로 바꿉니다. 화면 폭이 아니라 필드에 주어진 폭을 기준으로 합니다. rangeLayout으로 이 전환을 한 줄이나 두 줄로 고정할 수 있습니다."
    >
      <ExampleFrame language="tsx" label="기간 입력 배치 코드" code={code}>
        {widths.map(({ width, title, suffix }) => (
          <Box key={width} className="site-stack" style={{ maxWidth: width }}>
            <h3 className="site-example-title">{title}</h3>
            {layouts.map(({ rangeLayout, name }) => (
              <DateRangePicker
                key={rangeLayout}
                label={`${name} · ${suffix}px`}
                startLabel={`${name} ${suffix}px 시작일`}
                endLabel={`${name} ${suffix}px 종료일`}
                rangeLayout={rangeLayout}
                defaultValue={["2026-11-02", "2026-11-06"]}
              />
            ))}
          </Box>
        ))}
      </ExampleFrame>
      <ul className="site-stack">
        <li>auto는 기본값입니다. 필터 영역, 표의 셀, 드로어처럼 폭이 바뀌는 곳에서 18em을 경계로 한 줄과 두 줄을 오갑니다.</li>
        <li>inline은 옆 필드와 높이를 맞춰야 하는 조회 행에 사용합니다. 18em보다 좁으면 값이 입력 안에서 잘릴 수 있고, 잘린 값은 입력에 포커스해 가로로 스크롤해야 전체를 볼 수 있습니다. 포커스 없이 시작일과 종료일을 구분할 수 있도록 필드 폭을 18em 이상으로 확보하세요.</li>
        <li>stacked는 좁은 사이드 패널처럼 항상 두 줄이 필요한 곳에 사용합니다. 넓은 폭에서도 구분선과 달력 버튼 열은 auto의 두 줄 배치와 같고, 높이는 컨트롤 높이의 두 배입니다.</li>
        <li>읽기 전용과 비활성 필드는 값을 스크롤해 확인하기 어렵습니다. 전체 값이 보이도록 auto나 stacked를 사용하고, inline은 18em 이상의 폭이 보장될 때만 지정하세요.</li>
        <li>글자 크기를 키우면 em 기준 폭도 함께 커집니다. 글자 18px에서는 324px이 경계입니다.</li>
      </ul>
    </Section>
  );
}
