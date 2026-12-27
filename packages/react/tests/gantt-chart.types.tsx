import * as React from 'react';
import { GanttChart, LocaleProvider, type GanttChartMessages, type GanttChartProps, type GanttChartScale, type GanttChartTask } from '../dist/index.js';

const tasks: readonly GanttChartTask[] = [
  { id: 'a', name: '설계', start: '2027-01-04', end: '2027-01-08', progress: 50 },
  { id: 'b', name: '개발', start: null, end: undefined, progress: null, dependsOn: ['a'], description: '담당자' },
];
const base: GanttChartProps = { label: '일정', tasks };

function Controlled() {
  // The setters of plain state fit both callbacks.
  const [scale, setScale] = React.useState<GanttChartScale>('week');
  const [selected, setSelected] = React.useState<string | null>(null);
  const ref = React.useRef<HTMLDivElement>(null);
  return <GanttChart {...base} ref={ref} scale={scale} onScaleChange={setScale} selectionMode="single" selectedTaskId={selected} onSelectedTaskIdChange={setSelected} classNames={{ row: 'a', name: 'b', bar: 'c' }} data-testid="chart" />;
}
<Controlled />;
<GanttChart {...base} rangeStart="2027-01-01" rangeEnd="2027-01-31" today={null} maxHeight="20rem" emptyMessage={<p>없음</p>} />;
const messages: Partial<GanttChartMessages> = { today: '기준일' };
<LocaleProvider messages={{ ganttChart: messages }}><GanttChart {...base} /></LocaleProvider>;
// @ts-expect-error The name of the chart is required.
<GanttChart tasks={tasks} />;
// @ts-expect-error Dates are text, so no time zone can move them.
<GanttChart label="일정" tasks={[{ id: 'a', name: '설계', start: new Date() }]} />;
// @ts-expect-error Only days and weeks.
<GanttChart {...base} scale="month" />;
// @ts-expect-error One task at a time.
<GanttChart {...base} selectionMode="multiple" />;
// @ts-expect-error className is on the outer element.
<GanttChart {...base} classNames={{ root: 'a' }} />;
