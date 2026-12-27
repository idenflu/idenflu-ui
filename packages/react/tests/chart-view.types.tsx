import * as React from 'react';
import { BarChart, LineChart, PieChart, type BarChartProps, type ChartRange, type ChartViewProps } from '../dist/index.js';

interface Week { id: string; web: number | null; phone: number }
const weeks: readonly Week[] = [{ id: 'w1', web: 1, phone: 2 }];
const base: BarChartProps<Week> = { label: '채널', data: weeks, categoryKey: 'id', series: [{ key: 'web', label: '홈페이지' }, { key: 'phone', label: '전화' }] };

function Controlled() {
  // The setters of plain state fit both callbacks.
  const [hidden, setHidden] = React.useState<string[]>([]);
  const [range, setRange] = React.useState<ChartRange | null>(null);
  return <BarChart {...base} legendToggle hiddenSeries={hidden} onHiddenSeriesChange={setHidden} rangeSelection range={range} onRangeChange={setRange} classNames={{ range: 'a' }} />;
}
<Controlled />;
<LineChart label="채널" data={weeks} categoryKey="id" series={[{ key: 'web', label: '홈페이지' }]} legendToggle defaultHiddenSeries={['web']} rangeSelection defaultRange={{ start: 'w1', end: 'w1' }} />;
const view: ChartViewProps = { legendToggle: true, rangeSelection: true };
<BarChart {...base} {...view} />;
// @ts-expect-error A range names both of its ends.
<BarChart {...base} range={{ start: 'w1' }} />;
// @ts-expect-error The ends are keys of items, not their positions.
<BarChart {...base} range={{ start: 2, end: 5 }} />;
// @ts-expect-error A pie has no axis with a range.
<PieChart label="비중" items={[]} rangeSelection />;
// @ts-expect-error Only charts with range selection expose a range control.
<PieChart label="비중" items={[]} classNames={{ range: 'a' }} />;
