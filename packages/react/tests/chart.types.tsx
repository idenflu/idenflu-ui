import * as React from 'react';
import {
  BarChart, LineChart, LocaleProvider, PieChart, ProportionBar, Sparkline, ChartMarker,
  type BarChartProps, type BarChartSeries, type ChartMessages, type ChartColors, type ChartCurve, type ChartMarkerShape, type LineChartSeries, type PieChartItem, type ProportionBarItem,
} from '../dist/index.js';

interface Week { id: string; from: string; received: number; done: number | null }
const weeks: readonly Week[] = [{ id: 'w1', from: '11.1', received: 42, done: null }];
const div = React.createRef<HTMLDivElement>();
const bars: BarChartSeries<'received' | 'done'>[] = [{ key: 'received', label: '접수', tone: 'muted' }, { key: 'done', label: '처리 완료' }];
const lines: LineChartSeries<'received'>[] = [{ key: 'received', label: '접수', marker: 'square', dash: 'dotted' }];

<BarChart ref={div} id="weekly" label="주별 접수" data={weeks} categoryKey="id" series={bars} formatCategoryDetail={row => row.from}
  onValueChange={(value: string | null) => value} classNames={{ legend: 'a', plot: 'b', tooltip: 'c' }} tooltip="none" />;
<LineChart ref={div} label="주별 접수" data={weeks} categoryKey="id" series={lines} emphasizedKey="received" domain={[0, 100]} />;
const props: BarChartProps<Week> = { label: '주별 접수', data: weeks, categoryKey: 'id', series: bars };
<BarChart {...props} orientation="horizontal" />;
<Sparkline ref={React.createRef<HTMLSpanElement>()} label="추이" data={[1, null, 2]} color="neutral" />;
<Sparkline label="두 번째 계열" data={[1, 2]} color="series-2" area />;
// @ts-expect-error The chart palette has four series.
<Sparkline label="다섯 번째 계열" data={[1, 2]} color="series-5" />;
const items: ProportionBarItem[] = [{ id: 'a', label: '메일', value: 1, marker: 'triangle' }];
<ProportionBar ref={div} label="비중" items={items} tooltip="item" classNames={{ tooltip: 'c' }} />;
// @ts-expect-error A proportion has no axis to read along.
<ProportionBar label="비중" items={items} tooltip="axis" />;
<BarChart {...props} legend="bottom" legendAlign="center" />;
<LineChart label="주별 접수" data={weeks} categoryKey="id" series={lines} legend="right" legendAlign="end" />;
<ProportionBar label="비중" items={items} legend="top" classNames={{ legend: 'a', plot: 'b' }} />;
// @ts-expect-error The left side belongs to the value axis.
<BarChart {...props} legend="left" />;
// @ts-expect-error A proportion shows names only where the app puts them.
<ProportionBar label="비중" items={items} legend="auto" />;
const colors: ChartColors = { light: ['#1062d3'], dark: ['#7fabee'] };
<ProportionBar label="비중" items={items} colors={colors} />;
<LineChart label="주별 접수" data={weeks} categoryKey="id" series={lines} colors={['teal', 'var(--phone)']} />;
// @ts-expect-error Colors by theme need both themes.
<BarChart label="주별 접수" data={weeks} categoryKey="id" series={bars} colors={{ light: ['teal'] }} />;
// @ts-expect-error A Sparkline has one line.
<Sparkline label="추이" data={[1]} colors={['teal']} />;
const slices: readonly PieChartItem[] = items;
<PieChart ref={div} label="비중" items={slices} colors={colors} legend="bottom" value="a" onValueChange={(value: string | null) => value} />;
<PieChart label="비중" items={items} variant="donut" thickness={24} center={<b>1건</b>} valueLabels="none" markers="none" />;
<PieChart label="비중" items={items} sliceGap={2} valueLabels="value" legendValues="both" formatShare={(share) => share.toFixed(2)} />;
<PieChart bordered variant="donut" sliceGap={2} label="비중" items={items} />;
// @ts-expect-error An outline is on or off. Its color belongs to the package.
<PieChart label="비중" items={items} bordered="gray" />;
// @ts-expect-error The slices hold one number, so both belong in the legend.
<PieChart label="비중" items={items} valueLabels="both" />;
<PieChart label="비중" items={items} valueLabelPlacement="outside" formatSliceLabel={(item: PieChartItem, share: number) => `${item.label} ${share.toFixed(2)}`} />;
// @ts-expect-error A label is one line of text. An empty string leaves it out.
<PieChart label="비중" items={items} formatSliceLabel={(item) => <b>{item.label}</b>} />;
// @ts-expect-error Labels are inside or outside the slices.
<PieChart label="비중" items={items} valueLabelPlacement="top" />;
// @ts-expect-error A pie has no axis to read along.
<PieChart label="비중" items={items} tooltip="axis" />;
const curve: ChartCurve = 'step';
<LineChart label="주별 접수" data={weeks} categoryKey="id" series={lines} curve={curve} />;
<Sparkline label="추이" data={[1, null, 2]} curve="smooth" />;
// @ts-expect-error A curve is one of three names.
<Sparkline label="추이" data={[1]} curve="natural" />;
// @ts-expect-error A curve belongs to the whole chart, not to one series.
<LineChart label="주별 접수" data={weeks} categoryKey="id" series={[{ key: 'received', label: '접수', curve: 'step' }]} />;
// @ts-expect-error Bars have no line.
<BarChart {...props} curve="step" />;
// A dictionary written before `total` was added still has every required text.
const messages: ChartMessages = {
  plot: label => label, firstItem: item => item, lastItem: item => item, noValue: '없음', noData: '', noTrend: '', incomplete: '', incompleteHint: '',
  reference: (label, value) => label + value, zeroTotal: '', invalidShare: '',
};
<LocaleProvider messages={{ chart: messages }}><BarChart {...props} stacked /></LocaleProvider>;
<><BarChart {...props} motion={false} /><LineChart label="주별 접수" data={weeks} categoryKey="id" series={lines} motion /></>;
<><PieChart label="비중" items={items} motion={false} /><ProportionBar label="비중" items={items} motion={false} /><Sparkline label="추이" data={[1]} motion={false} /></>;
// @ts-expect-error Motion is on or off. Its time and easing follow the motion scale.
<BarChart {...props} motion="slow" />;
const marker: ChartMarkerShape = 'diamond';
<ChartMarker ref={React.createRef<SVGSVGElement>()} marker={marker} />;
<ChartMarker marker="dash" />;

// @ts-expect-error The rows have no such field.
<BarChart label="주별 접수" data={weeks} categoryKey="week" series={bars} />;
// @ts-expect-error A series reads a field of the rows.
<BarChart label="주별 접수" data={weeks} categoryKey="id" series={[{ key: 'closed', label: '종료' }]} />;
// @ts-expect-error An accessible name is required.
<LineChart data={weeks} categoryKey="id" series={lines} />;
// @ts-expect-error Charts draw their own content.
<BarChart label="주별 접수" data={weeks} categoryKey="id" series={bars}>본문</BarChart>;
// @ts-expect-error Colors of a Sparkline are roles, not CSS values.
<Sparkline label="추이" data={[1]} color="teal" />;
