import * as React from 'react';
import { GanttChart, type GanttChartProps, type GanttChartTask } from '../dist/index.js';

interface AppTask extends GanttChartTask { cost: number }
const tasks: AppTask[] = [{ id: 'a', name: '작업', cost: 1 }];
const save = (next: GanttChartTask[]) => { void next; };
<GanttChart label="일정" tasks={tasks} reorderable onTaskListChange={save} />;
<GanttChart label="일정" tasks={tasks} reorderable={false} />;
// Without a callback it only stays off.
<GanttChart label="일정" tasks={tasks} reorderable />;
const open: GanttChartProps['reorderable'] = undefined;
<GanttChart label="일정" tasks={tasks} reorderable={open} />;
// @ts-expect-error It is on or off.
<GanttChart label="일정" tasks={tasks} reorderable="rows" />;
