import * as React from 'react';
import {
  GanttChart, type GanttChartDependenciesChange, type GanttChartDependencyChange, type GanttChartTask, type GanttChartTaskChange, type GanttChartTaskListChange,
} from '../dist/index.js';

const oneArgument = (next: GanttChartTask[]) => { void next; };
function Described(change: GanttChartTaskListChange): string {
  switch (change.type) {
    case 'add': return change.task.id;
    case 'edit': return change.previous.id;
    case 'duplicate': return change.source.id + change.tasks.length;
    case 'remove': return change.task.id + change.updatedTasks.length;
    case 'reorder': return `${change.toParentId ?? ''}${change.toIndex}${change.undo}`;
  }
}
const kinds = ({ changes }: GanttChartDependenciesChange) => changes.map((change: GanttChartDependencyChange) => change.dependency?.type ?? change.previous?.type);
export function Schedule() {
  const [tasks, setTasks] = React.useState<GanttChartTask[]>([]);
  // One handler can still take every change.
  const save = (next: GanttChartTask[], change: GanttChartTaskChange | GanttChartTaskListChange | GanttChartDependenciesChange) => { void change.type; setTasks(next); };
  return (
    <>
      <GanttChart label="일정" tasks={tasks} readOnly onTaskListChange={setTasks} onDependenciesChange={setTasks} />
      <GanttChart label="일정" tasks={tasks} readOnly={false} onTaskListChange={oneArgument} onDependenciesChange={oneArgument} />
      <GanttChart label="일정" tasks={tasks} onTasksChange={save} onTaskListChange={save} onDependenciesChange={save} />
      <GanttChart label="일정" tasks={tasks} onTaskListChange={(_, change) => Described(change)} onDependenciesChange={(_, change) => kinds(change)} />
    </>
  );
}
// @ts-expect-error Only a reorder tells the places.
const place = (change: GanttChartTaskListChange) => change.toIndex;
void place;
