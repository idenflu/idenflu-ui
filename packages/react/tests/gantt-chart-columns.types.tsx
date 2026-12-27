import * as React from 'react';
import { GanttChart, type GanttChartColumn, type GanttChartProps } from '../dist/index.js';

const base = { label: '일정', tasks: [] };
const order: readonly GanttChartColumn[] = ['progress', 'assignee', 'start', 'end', 'duration'];
<GanttChart {...base} columns={order} />;
<GanttChart {...base} defaultColumns={['start']} onColumnsChange={columns => columns.push('end')} />;
// @ts-expect-error The name of the task is always shown and is no column to choose.
<GanttChart {...base} columns={['name']} />;
const choice: GanttChartProps['columns'] = undefined;
export function Chosen() {
  const [columns, setColumns] = React.useState<GanttChartColumn[]>(['start']);
  return <GanttChart {...base} columns={choice ?? columns} onColumnsChange={setColumns} />;
}
