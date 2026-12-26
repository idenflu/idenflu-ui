import * as React from 'react';
import { ComboChart, type ComboChartAxis, type ComboChartProps, type ComboChartSeries, type ChartViewProps } from '../dist/index.js';

interface Month { id: string; received: number; rate: number | null }
const months: readonly Month[] = [{ id: '11', received: 200, rate: 85 }];
const series: ComboChartSeries<'received' | 'rate'>[] = [
  { type: 'bar', key: 'received', label: '접수', tone: 'muted' },
  { type: 'line', key: 'rate', label: '처리율', axis: 'right', marker: 'circle', dash: 'solid' },
];
const rate: ComboChartAxis = { label: '%', domain: [0, 100], formatValue: value => `${value}%`, formatTick: String };
const props: ComboChartProps<Month> = { label: '실적', data: months, categoryKey: 'id', series };
<ComboChart ref={React.createRef<HTMLDivElement>()} {...props} rightAxis={rate} curve="step" value="11" onValueChange={(value: string | null) => value} />;
<ComboChart label="실적" data={months} categoryKey="id" series={[{ type: 'bar', key: 'received', label: '접수' }]} />;
const view: ChartViewProps = { legendToggle: true, defaultHiddenSeries: ['rate'], rangeSelection: true, defaultRange: { start: '11', end: '11' } };
<ComboChart {...props} {...view} classNames={{ range: 'a' }} />;
// @ts-expect-error A range names both of its ends.
<ComboChart {...props} range={{ start: '11' }} />;
// @ts-expect-error Every series says how it is drawn.
<ComboChart label="실적" data={months} categoryKey="id" series={[{ key: 'received', label: '접수' }]} />;
// @ts-expect-error Bars have no line pattern.
<ComboChart label="실적" data={months} categoryKey="id" series={[{ type: 'bar', key: 'received', label: '접수', dash: 'solid' }]} />;
// @ts-expect-error A series reads a field of the rows.
<ComboChart label="실적" data={months} categoryKey="id" series={[{ type: 'line', key: 'goal', label: '목표' }]} />;
// @ts-expect-error A goal that is the same for every item is a BarChart with a reference line.
<ComboChart {...props} referenceLine={{ value: 1, label: '목표' }} />;
