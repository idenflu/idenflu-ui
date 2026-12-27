import * as React from "react";
import { BarChart, Caption, Card, LineChart } from "@idenflu/idf-ui-react";
import { modeNames } from "./labels";
import { themeScope } from "./scope";
import type { ThemeMode, ThemeSettings } from "./settings";

/** Series in the order of the four colors. The color fields use the same names. */
export const chartSeries = [
  { key: "web", label: "웹" },
  { key: "mobile", label: "모바일" },
  { key: "store", label: "매장" },
  { key: "partner", label: "제휴" },
] as const;
const quarters = [
  { id: "q1", name: "1분기", web: 42, mobile: 31, store: 24, partner: 12 },
  { id: "q2", name: "2분기", web: 48, mobile: 39, store: 22, partner: 15 },
  { id: "q3", name: "3분기", web: 45, mobile: 47, store: 27, partner: 19 },
  { id: "q4", name: "4분기", web: 56, mobile: 52, store: 25, partner: 23 },
];
const onCanvas = { "--ids-chart-surface": "var(--ids-canvas)" } as React.CSSProperties;

/** The charts an app would show, on the two surfaces the contrast is measured against. */
export function ChartPreview({ settings, mode, title, compared = false }: {
  settings: ThemeSettings;
  mode: ThemeMode;
  /** Shown before the theme name while two settings are side by side. */
  title?: string;
  compared?: boolean;
}) {
  const name = compared ? `비교 ${modeNames[mode]}` : modeNames[mode];
  const { className, ...attributes } = themeScope(settings, mode);
  const common = {
    data: quarters, series: chartSeries, categoryKey: "id" as const, height: 130, legend: "top" as const, legendToggle: true,
    formatCategory: (row: (typeof quarters)[number]) => row.name, formatValue: (value: number) => `${value}건`,
  };
  return (
    <div role="region" aria-label={`${name} 차트 미리보기`} {...attributes} className={`${className} theme-preview`}>
      {title && <p className="theme-preview-name" aria-hidden="true">{title}</p>}
      <Card>
        <Caption as="p">카드 위 막대 차트</Caption>
        <BarChart {...common} label={`${name} 채널별 주문 막대`} valueLabels="none" />
      </Card>
      <div>
        <Caption as="p">페이지 배경 위 선 차트</Caption>
        <LineChart {...common} label={`${name} 채널별 주문 추이`} style={onCanvas} />
      </div>
    </div>
  );
}
