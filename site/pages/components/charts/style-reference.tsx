import { ReferenceTable } from "../field-api-table";

/** Defaults are compared with chart.css in site/tests/css-variables.test.mjs. */
export function ChartStyleTable() {
  return (
    <ReferenceTable
      label="차트 스타일"
      rows={[
        ["--ids-chart-bar-emphasis", "CSS 변수", "--ids-chart-series-1", "BarChart에서 강조하는 첫째 계열의 막대입니다."],
        ["--ids-chart-bar-muted", "CSS 변수", "라이트 #868E9D · 다크 #667791 · bordered이면 --ids-secondary", "BarChart에서 비교하는 계열(tone=\"muted\")의 막대, PieChart·ProportionBar의 다섯째 항목, ChartMarker의 dash 기호에 씁니다."],
        ["--ids-chart-bar-border", "CSS 변수", "--ids-text-muted", "BarChart에 bordered를 지정했을 때의 1px 테두리입니다."],
        ["--ids-chart-bar-radius", "CSS 변수", "0", "막대의 값 쪽 모서리와 ProportionBar 구간의 모서리입니다. --ids-control-radius를 바꿔도 그대로입니다."],
        ["--ids-chart-series-1", "CSS 변수", "라이트 #438AF5 · 다크 #8FBDFF", "LineChart·ProportionBar·PieChart의 첫째 계열과 Sparkline의 파랑입니다. BarChart의 강조 막대도 따릅니다."],
        ["--ids-chart-series-2", "CSS 변수", "라이트 #008466 · 다크 #10C37B", "둘째 계열은 라이트에서 청록, 다크에서 초록입니다. BarChart에서는 강조하는 둘째 계열이며 셋째와 넷째도 같습니다."],
        ["--ids-chart-series-3", "CSS 변수", "라이트 #E46920 · 다크 #F4750B", "셋째 계열의 주황입니다."],
        ["--ids-chart-series-4", "CSS 변수", "라이트 #9551BD · 다크 #B95EF2", "넷째 계열의 보라입니다."],
        ["--ids-chart-line-width", "CSS 변수", "2px", "LineChart·Sparkline의 선입니다. 강조한 계열은 1px 굵게, 나머지는 75% 굵기로 그립니다."],
        ["--ids-chart-area", "CSS 변수", "선 색의 라이트 13% · 다크 19%", "LineChart·Sparkline의 area 채움입니다. LineChart에 계열의 color나 차트의 colors로 색을 지정하면 그 색을 16% 농도로 채웁니다."],
        ["--ids-chart-grid", "CSS 변수", "--ids-border-subtle", "보조 눈금입니다. transparent로 숨길 수 있습니다."],
        ["--ids-chart-baseline", "CSS 변수", "--ids-border-strong", "0 기준선입니다."],
        ["--ids-chart-reference", "CSS 변수", "--ids-text-secondary", "referenceLine의 선과 이름입니다."],
        ["--ids-chart-selection", "CSS 변수", "--ids-surface-selected", "BarChart에서 고른 항목의 배경입니다."],
        ["--ids-chart-surface", "CSS 변수", "--ids-surface-raised", "숫자와 마커의 가장자리, 집계 중인 막대의 빗금 사이입니다. 차트를 카드가 아닌 배경에 놓을 때 var(--ids-canvas)처럼 그 배경색을 지정합니다."],
      ]}
    />
  );
}
