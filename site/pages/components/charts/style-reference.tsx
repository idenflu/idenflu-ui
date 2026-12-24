import { ReferenceTable } from "../field-api-table";

/** Defaults are compared with chart.css in site/tests/css-variables.test.mjs. */
export function ChartStyleTable() {
  return (
    <ReferenceTable
      label="차트 스타일"
      rows={[
        ["--chart-bar-emphasis", "CSS 변수", "--primary", "BarChart에서 강조하는 첫째 계열의 막대입니다."],
        ["--chart-bar-muted", "CSS 변수", "라이트 #8495AD · 다크 #667791 · bordered이면 --secondary", "BarChart에서 비교하는 계열(tone=\"muted\")의 막대와 PieChart의 다섯째 항목입니다."],
        ["--chart-bar-border", "CSS 변수", "--text-muted", "BarChart에 bordered를 지정했을 때의 1px 테두리입니다."],
        ["--chart-bar-radius", "CSS 변수", "0", "막대의 값 쪽 모서리와 ProportionBar 구간의 모서리입니다. --control-radius를 바꿔도 그대로입니다."],
        ["--chart-series-1", "CSS 변수", "--primary", "LineChart·ProportionBar·PieChart의 첫째 계열과 Sparkline입니다."],
        ["--chart-series-2", "CSS 변수", "라이트 #109D7B · 다크 #12B382", "둘째 계열의 초록입니다. BarChart에서는 강조하는 둘째 계열이며 셋째와 넷째도 같습니다."],
        ["--chart-series-3", "CSS 변수", "라이트 #D8621A · 다크 #E07A2C", "셋째 계열의 주황입니다."],
        ["--chart-series-4", "CSS 변수", "라이트 #A67AD6 · 다크 #AE5ECF", "넷째 계열의 보라입니다."],
        ["--chart-line-width", "CSS 변수", "2px", "LineChart·Sparkline의 선입니다. 강조한 계열은 1px 굵게, 나머지는 75% 굵기로 그립니다."],
        ["--chart-area", "CSS 변수", "라이트 --primary-lightest · 다크 --primary 20%", "LineChart·Sparkline의 area 채움입니다. 계열의 color나 colors를 지정하면 그 색을 16% 농도로 채웁니다."],
        ["--chart-grid", "CSS 변수", "--border-subtle", "보조 눈금입니다. transparent로 숨길 수 있습니다."],
        ["--chart-baseline", "CSS 변수", "--border-strong", "0 기준선입니다."],
        ["--chart-reference", "CSS 변수", "--text-secondary", "referenceLine의 선과 이름입니다."],
        ["--chart-selection", "CSS 변수", "--surface-selected", "BarChart에서 고른 항목의 배경입니다."],
        ["--chart-surface", "CSS 변수", "--surface-raised", "숫자와 마커의 가장자리, 집계 중인 막대의 빗금 사이입니다. 차트를 카드가 아닌 배경에 놓을 때 var(--canvas)처럼 그 배경색을 지정합니다."],
      ]}
    />
  );
}
