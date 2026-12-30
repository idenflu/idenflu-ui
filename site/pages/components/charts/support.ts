/**
 * What each chart supports, for the table on this page. site/tests/charts-support.test.mjs compares it with
 * the declarations and with what the built charts draw, so change it together with them.
 */
export const chartNames = ["BarChart", "LineChart", "ComboChart", "PieChart", "ProportionBar", "Sparkline", "WaterfallChart", "GaugeChart"] as const;
export type ChartName = (typeof chartNames)[number];

/** Where to try each chart. */
export const chartExamples: Record<ChartName, string> = {
  BarChart: "bar-chart-playground",
  LineChart: "line-chart-playground",
  ComboChart: "combo-chart-playground",
  PieChart: "pie-chart-playground",
  ProportionBar: "proportion-bar-playground",
  Sparkline: "sparkline-playground",
  WaterfallChart: "charts-waterfall",
  GaugeChart: "charts-gauge",
};

export type Support = {
  /** partial works only in some layouts, or in another way than the property of the row. */
  state: "yes" | "partial" | "no";
  /** Default of every property the chart has, as in the API tables. */
  defaults: Readonly<Record<string, string>>;
  note?: string;
};
const yes = (defaults: Support["defaults"], note?: string): Support => ({ state: "yes", defaults, note });
const partial = (defaults: Support["defaults"], note: string): Support => ({ state: "partial", defaults, note });
const no = (note?: string): Support => ({ state: "no", defaults: {}, note });

export type Feature = {
  name: string;
  /** Section that shows it. */
  example: string;
  charts: Record<ChartName, Support>;
};

const view = { legendToggle: "false", hiddenSeries: "undefined", defaultHiddenSeries: "[]", onHiddenSeriesChange: "undefined" };
const range = { rangeSelection: "false", range: "undefined", defaultRange: "null", onRangeChange: "undefined" };
const choice = { value: "undefined", defaultValue: "null", onValueChange: "undefined" };

export const features: readonly Feature[] = [
  {
    name: "범례 위치", example: "charts-limits",
    charts: {
      WaterfallChart: yes({ legend: "top" }), GaugeChart: no(),
      BarChart: yes({ legend: "auto" }, "auto는 차트 위"),
      LineChart: yes({ legend: "auto" }, "auto는 선 끝, 좁으면 차트 위"),
      ComboChart: yes({ legend: "auto" }, "auto는 차트 위"),
      PieChart: yes({ legend: "right" }, "auto 없음"),
      ProportionBar: yes({ legend: "none" }, "auto 없음"),
      Sparkline: no(),
    },
  },
  {
    name: "범례 정렬", example: "pie-chart-playground",
    charts: {
      WaterfallChart: yes({ legendAlign: "start" }), GaugeChart: no(),
      BarChart: yes({ legendAlign: "start" }),
      LineChart: partial({ legendAlign: "start" }, "이름이 선 끝에 있으면 적용하지 않음"),
      ComboChart: yes({ legendAlign: "start" }),
      PieChart: yes({ legendAlign: "center" }),
      ProportionBar: partial({ legendAlign: "start" }, "legend를 지정했을 때"),
      Sparkline: no(),
    },
  },
  {
    name: "범례에서 계열 숨기기", example: "charts-compare",
    charts: {
      WaterfallChart: no(), GaugeChart: no(),
      BarChart: yes(view), LineChart: yes(view), ComboChart: yes(view),
      PieChart: no("항목을 빼면 비중이 바뀜"), ProportionBar: no("항목을 빼면 비중이 바뀜"), Sparkline: no("계열 하나"),
    },
  },
  {
    name: "구간 확대", example: "charts-combo-view",
    charts: {
      WaterfallChart: no(), GaugeChart: no(),
      BarChart: partial(range, "세로 막대만"), LineChart: yes(range), ComboChart: yes(range),
      PieChart: no(), ProportionBar: no(), Sparkline: no(),
    },
  },
  {
    name: "값 축의 범위", example: "charts-domain",
    charts: {
      WaterfallChart: no("항상 0을 포함"), GaugeChart: yes({ min: "0", max: "100" }),
      BarChart: no("항상 0을 포함"),
      LineChart: yes({ domain: "zero" }),
      ComboChart: partial({ leftAxis: "{}", rightAxis: "{}" }, "축마다 domain. 막대가 있는 축은 0을 포함"),
      PieChart: no("축 없음"), ProportionBar: no("축 없음"), Sparkline: no("축 없음. area를 켜면 0부터"),
    },
  },
  {
    name: "보조 눈금선", example: "bar-chart-playground",
    charts: {
      WaterfallChart: yes({ grid: "true" }), GaugeChart: no(),
      BarChart: yes({ grid: "true" }), LineChart: yes({ grid: "true" }), ComboChart: yes({ grid: "true" }),
      PieChart: no("축 없음"), ProportionBar: no("축 없음"), Sparkline: no("축 없음"),
    },
  },
  {
    name: "목표선과 구간", example: "charts-references",
    charts: {
      WaterfallChart: no(), GaugeChart: yes({ target: "undefined", bands: "undefined" }),
      BarChart: yes({ referenceLine: "undefined", referenceLines: "undefined", referenceBands: "undefined" }), LineChart: yes({ referenceLine: "undefined", referenceLines: "undefined", referenceBands: "undefined" }),
      ComboChart: partial({}, "leftAxis·rightAxis 안에 기준선과 구간 지정"), PieChart: no(), ProportionBar: no(), Sparkline: no(),
    },
  },
  {
    name: "그림 안의 숫자", example: "charts-limits",
    charts: {
      WaterfallChart: yes({ valueLabels: "auto" }), GaugeChart: no("현재값은 항상 표시"),
      BarChart: yes({ valueLabels: "auto" }, "닿으면 생략"),
      LineChart: no("선 끝이나 범례에 최신값"),
      ComboChart: no("0과 ‘없음’만 표시"),
      PieChart: yes({ valueLabels: "auto" }, "범례에 비중이 있으면 생략"),
      ProportionBar: no("값은 툴팁에"), Sparkline: no(),
    },
  },
  {
    name: "계열색", example: "charts-colors",
    charts: {
      WaterfallChart: yes({ colors: "undefined" }), GaugeChart: yes({ color: "undefined" }),
      BarChart: yes({ colors: "undefined" }, "muted 계열 제외"),
      LineChart: yes({ colors: "undefined" }),
      ComboChart: yes({ colors: "undefined" }, "muted 계열 제외"),
      PieChart: yes({ colors: "undefined" }),
      ProportionBar: yes({ colors: "undefined" }),
      Sparkline: partial({ color: "primary" }, "계열색 번호나 neutral 중 하나"),
    },
  },
  {
    name: "마커", example: "line-chart-playground",
    charts: {
      WaterfallChart: no(), GaugeChart: no(),
      BarChart: no("막대로 구분"),
      LineChart: yes({ markers: "auto" }, "양 끝과 교차 지점"),
      ComboChart: no("선의 점에 항상 표시하고 좁으면 줄임"),
      PieChart: yes({ markers: "none" }, "auto는 6% 이상인 조각"),
      ProportionBar: yes({ markers: "auto" }, "6% 이상인 구간"),
      Sparkline: partial({ endMarker: "true" }, "마지막 값의 점만"),
    },
  },
  {
    name: "테두리", example: "bar-chart-playground",
    charts: {
      WaterfallChart: no(), GaugeChart: no(),
      BarChart: yes({ bordered: "false" }), LineChart: no(), ComboChart: no(),
      PieChart: yes({ bordered: "false" }), ProportionBar: no(), Sparkline: no(),
    },
  },
  {
    name: "선을 잇는 방식", example: "charts-curve",
    charts: {
      WaterfallChart: no(), GaugeChart: no(),
      BarChart: no(), LineChart: yes({ curve: "linear" }), ComboChart: yes({ curve: "linear" }, "모든 선에 적용"),
      PieChart: no(), ProportionBar: no(), Sparkline: yes({ curve: "linear" }),
    },
  },
  {
    name: "면 채우기", example: "charts-curve",
    charts: {
      WaterfallChart: no(), GaugeChart: no(),
      BarChart: no(),
      LineChart: partial({ area: "false" }, "계열이 하나이고 축에 0이 있을 때"),
      ComboChart: no(), PieChart: no(), ProportionBar: no(),
      Sparkline: yes({ area: "false" }),
    },
  },
  {
    name: "항목 선택", example: "charts-dashboard",
    charts: {
      WaterfallChart: yes(choice), GaugeChart: no("읽기 전용"),
      BarChart: yes(choice), LineChart: yes(choice), ComboChart: yes(choice), PieChart: yes(choice),
      ProportionBar: no("눌러서 툴팁만 고정"), Sparkline: no(),
    },
  },
  {
    name: "툴팁", example: "charts-series",
    charts: {
      WaterfallChart: yes({ tooltip: "axis" }), GaugeChart: no(),
      BarChart: yes({ tooltip: "axis" }, "모든 계열의 값"), LineChart: yes({ tooltip: "axis" }, "모든 계열의 값"),
      ComboChart: yes({ tooltip: "axis" }, "모든 계열의 값"), PieChart: yes({ tooltip: "item" }, "조각 하나의 값과 비중"),
      ProportionBar: yes({ tooltip: "item" }, "구간 하나의 값과 비중"), Sparkline: no(),
    },
  },
  {
    name: "키보드로 읽기", example: "charts-dashboard",
    charts: {
      WaterfallChart: yes({}), GaugeChart: no("Tab 정지 지점 없음"),
      BarChart: yes({}), LineChart: yes({}), ComboChart: yes({}), PieChart: yes({}, "→와 ↓가 시계 방향"),
      ProportionBar: no("Tab 정지 지점 없음"), Sparkline: no("Tab 정지 지점 없음"),
    },
  },
  {
    name: "파일로 저장", example: "charts-export",
    charts: {
      WaterfallChart: yes({ exportable: "false" }), GaugeChart: no(),
      BarChart: yes({ exportable: "false" }, "PNG·SVG·CSV"), LineChart: yes({ exportable: "false" }, "PNG·SVG·CSV"),
      ComboChart: yes({ exportable: "false" }, "PNG·SVG·CSV"), PieChart: yes({ exportable: "false" }, "PNG·SVG·CSV"),
      ProportionBar: no("값은 옆의 목록이나 표에"), Sparkline: no(),
    },
  },
  {
    name: "모션", example: "charts-motion",
    charts: {
      WaterfallChart: yes({ motion: "true" }), GaugeChart: yes({ motion: "true" }),
      BarChart: yes({ motion: "true" }), LineChart: yes({ motion: "true" }), ComboChart: yes({ motion: "true" }),
      PieChart: yes({ motion: "true" }), ProportionBar: yes({ motion: "true" }), Sparkline: yes({ motion: "true" }),
    },
  },
  {
    name: "크기(px)", example: "bar-chart-playground",
    charts: {
      WaterfallChart: yes({ height: "160" }), GaugeChart: yes({ size: "240" }),
      BarChart: yes({ height: "150" }, "가로 막대는 항목 수에 따라 자동"),
      LineChart: yes({ height: "150" }), ComboChart: yes({ height: "150" }),
      PieChart: yes({ size: "240" }, "최대 너비와 높이"), ProportionBar: yes({ size: "10" }, "막대 높이"),
      Sparkline: yes({ height: "24" }),
    },
  },
  {
    name: "막대의 최대 폭(px)", example: "bar-chart-playground",
    charts: {
      WaterfallChart: yes({ maxBarSize: "44" }), GaugeChart: no(),
      BarChart: yes({ maxBarSize: "자동" }), LineChart: no(), ComboChart: yes({ maxBarSize: "28" }),
      PieChart: no(), ProportionBar: no(), Sparkline: no(),
    },
  },
];

/** Shared by several charts but about data, names, files and classes, so the table leaves them to the API tables. */
export const unlisted = ["label", "data", "items", "series", "categoryKey", "formatCategory", "formatCategoryTick", "formatCategoryDetail", "formatValue", "formatTick", "exportFormats", "exportFileName", "classNames"] as const;
