import * as React from 'react';
import { GanttChart, type GanttChartColumn, type GanttChartProps, type GanttChartTaskIdMode } from '../dist/index.js';

const base = { label: '일정', tasks: [] };
const columns: readonly GanttChartColumn[] = ['id', 'start'];
const modes: readonly GanttChartTaskIdMode[] = ['wbs', 'sequence', 'id'];
<GanttChart {...base} defaultColumns={columns} />;
modes.map(mode => <GanttChart {...base} key={mode} columns={columns} taskIdMode={mode} />);
const open: GanttChartProps['taskIdMode'] = undefined;
<GanttChart {...base} columns={['id']} taskIdMode={open} />;
// @ts-expect-error The name of the task is no form of its number.
<GanttChart {...base} taskIdMode="name" />;
// @ts-expect-error The mode has one value.
<GanttChart {...base} taskIdMode={['wbs']} />;
