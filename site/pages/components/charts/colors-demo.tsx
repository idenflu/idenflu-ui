import { Box, Caption, Card, ChartMarker, Grid, LineChart, ProportionBar } from "@idenflu/idf-ui-react";
import { channels, count, monthReport } from "./chart-data";
import { ExampleFrame } from "../../../components/ExampleFrame";

const byTheme = {
  light: ["#03998c", "#862d58", "#cf741e", "#9d75ed"],
  dark: ["#3cc4c9", "#d73f6b", "#e7ab48", "#7d8bf0"],
};
const two = ["#1e9479", "#f2579c"];

const code = `import { ChartMarker, LineChart, ProportionBar } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

// 테마마다 다른 색을 씁니다. 배열 하나만 넘기면 라이트와 다크에 같은 색을 씁니다.
const byTheme = {
  light: ["#03998c", "#862d58", "#cf741e", "#9d75ed"],
  dark: ["#3cc4c9", "#d73f6b", "#e7ab48", "#7d8bf0"],
};
const weeks = [
  { id: "11-1", name: "11월 1주", web: 18, phone: 12, mail: 8, visit: 4 },
  { id: "11-2", name: "11월 2주", web: 23, phone: 14, mail: 10, visit: 4 },
  { id: "11-3", name: "11월 3주", web: 22, phone: 12, mail: 9, visit: 4 },
  { id: "11-4", name: "11월 4주", web: 28, phone: 14, mail: 10, visit: 6 },
];

export function ThemeColors() {
  return (
    <LineChart
      label="채널별 접수"
      data={weeks}
      categoryKey="id"
      formatCategory={(row) => row.name}
      formatValue={(value) => \`\${value}건\`}
      colors={byTheme}
      series={[
        { key: "web", label: "홈페이지" },
        { key: "phone", label: "전화" },
        { key: "mail", label: "이메일" },
        { key: "visit", label: "방문" },
      ]}
    />
  );
}

// 두 색만 넘기면 셋째와 넷째 항목은 기본 색으로 표시합니다.
const two = ["#1e9479", "#f2579c"];
const channels = [
  { id: "web", label: "홈페이지", value: 91, marker: "circle" },
  { id: "phone", label: "전화", value: 52, marker: "square" },
  { id: "mail", label: "이메일", value: 37, marker: "diamond" },
  { id: "visit", label: "방문", value: 18, marker: "triangle" },
] as const;

export function SharedColors() {
  return (
    <>
      <ProportionBar label="11월 채널별 접수 비중" items={channels} colors={two} />
      <ul>
        {channels.map((channel, index) => (
          <li key={channel.id}>
            {/* 차트 밖의 기호에는 colors가 전달되지 않으므로 같은 색을 넘깁니다. */}
            <ChartMarker marker={channel.marker} color={two[index]} /> {channel.label} {channel.value}건
          </li>
        ))}
      </ul>
    </>
  );
}`;

const report = monthReport("2026-11")!;
const series = channels.map(({ key, label }) => ({ key, label }));

export function ChartColorsDemo() {
  const theme = "테마마다 다른 네 가지 색", shared = "두 색만 지정하고 목록의 기호와 맞춤";
  return (
    <Box display="grid" gap="var(--ids-space-04)" minWidth={0}>
      <ExampleFrame language="tsx" filename="ChartColors.tsx" code={code}>
        <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
          <Card data-chart-colors="theme">
            <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
              <Caption>{theme}</Caption>
              <LineChart
                label={theme}
                data={report.rows}
                categoryKey="id"
                formatCategory={(week) => week.label}
                formatValue={count}
                colors={byTheme}
                series={series}
              />
            </Box>
          </Card>
          <Card data-chart-colors="list">
            <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
              <Caption>{shared}</Caption>
              <ProportionBar
                label={shared}
                items={report.channels.map(({ key, label, marker, total }) => ({ id: key, label, marker, value: total }))}
                formatValue={count}
                colors={two}
              />
              <Box as="ul" display="grid" gap="var(--ids-space-02)" margin={0} padding={0} style={{ listStyle: "none" }}>
                {report.channels.map((channel, index) => (
                  <li key={channel.key}>
                    <ChartMarker marker={channel.marker} color={two[index]} /> {channel.label} {count(channel.total)}
                  </li>
                ))}
              </Box>
            </Box>
          </Card>
        </Grid>
      </ExampleFrame>
    </Box>
  );
}
