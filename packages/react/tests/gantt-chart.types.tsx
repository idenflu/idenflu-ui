import * as React from 'react';
import {
  GanttChart, LocaleProvider, addGanttChartWorkdays, countGanttChartWorkdays, findGanttChartCriticalPath, findGanttChartIssues,
  type GanttChartCalendar, type GanttChartIssue, type GanttChartMessages, type GanttChartProps, type GanttChartScale, type GanttChartTask,
  type GanttChartTaskChange,
} from '../dist/index.js';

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
function Editable() {
  const [plan, setPlan] = React.useState<GanttChartTask[]>([{ id: 'a', name: '설계', milestone: true, status: 'onHold', parentId: null }]);
  const [width, setWidth] = React.useState(240);
  const [closed, setClosed] = React.useState<string[]>([]);
  const refuse = (change: GanttChartTaskChange) => (change.type === 'progress' ? '진행률은 바꿀 수 없습니다.' : null);
  // Plain state setters fit, and a handler may take the change as well.
  <GanttChart {...base} onTasksChange={(next, change) => { setPlan(next); change.previous.id.trim(); }} />;
  return <GanttChart label="일정" tasks={plan} editable onTasksChange={setPlan} validateTaskChange={refuse} onTaskEdit={task => task.id} nameWidth={width} onNameWidthChange={setWidth} collapsed={closed} onCollapsedChange={setClosed} virtualized={{ overscan: 4 }} />;
}
<Editable />;
const calendar: GanttChartCalendar = { workingDays: [1, 2, 3], holidays: [{ date: '2027-01-01', name: '신정' }] };
<GanttChart {...base} calendar={calendar} scale="fit" showIssues={['dateConflict']} showCriticalPath density="compact" virtualized />;
const found: GanttChartIssue[] = findGanttChartIssues(tasks, { today: '2027-01-04', calendar });
const path: string[] = findGanttChartCriticalPath(tasks, { calendar }).taskIds;
const days: number | null = countGanttChartWorkdays('2027-01-04', '2027-01-08', calendar);
const date: string | null = addGanttChartWorkdays('2027-01-04', 2);
void [found, path, days, date];
// @ts-expect-error Hours are not a scale.
<GanttChart {...base} scale="hour" />;
// @ts-expect-error Only the four statuses.
<GanttChart label="일정" tasks={[{ id: 'a', name: '설계', status: 'late' }]} />;
// @ts-expect-error Only the known issues.
<GanttChart {...base} showIssues={['overdue']} />;
// @ts-expect-error One task at a time.
<GanttChart {...base} selectionMode="multiple" />;
// @ts-expect-error className is on the outer element.
<GanttChart {...base} classNames={{ root: 'a' }} />;
