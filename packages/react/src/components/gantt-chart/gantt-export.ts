import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import type { ShownLink } from "./GanttLinks";
import type { WorkCalendar } from "./gantt-calendar";
import type { DateFormats } from "./gantt-dates";
import type { GanttExportTools } from "./gantt-export-tools";
import type { DayRange, TaskLink, TaskPlan } from "./gantt-model";
import type { TaskText } from "./gantt-text";
import type { GanttChartScale } from "./gantt-types";

/** Everything a file needs. It comes from the tasks and not from the page, which may draw only a few of them. */
export interface GanttExportSource {
  label: string;
  locale: string;
  plans: readonly TaskPlan[];
  links: readonly TaskLink[];
  /** Positions of the plans outside collapsed parents, and the arrows between them. */
  rows: readonly number[];
  shownLinks: readonly ShownLink[];
  range: DayRange | null;
  scale: GanttChartScale;
  today: number | null;
  calendar: WorkCalendar;
  shadeWeeks: boolean;
  showWeekdays: boolean;
  showBaseline: boolean;
  compact: boolean;
  nameWidth: number;
  critical: ReadonlySet<number>;
  issues: ReadonlyMap<number, readonly string[]>;
  text: Required<GanttChartMessages>;
  texts: TaskText;
  formats: DateFormats;
  tools: GanttExportTools;
}

/** Outline numbers such as 1, 1.1 and 1.2.1. They tell tasks of the same name apart. */
export function taskNumbers(plans: readonly TaskPlan[]): string[] {
  const numbers: string[] = [];
  const used = new Map<number, number>();
  for (const { parent } of plans) {
    const next = (used.get(parent) ?? 0) + 1;
    used.set(parent, next);
    numbers.push(parent < 0 ? `${next}` : `${numbers[parent]}.${next}`);
  }
  return numbers;
}

/** Links by the row of the later task. */
export function linksBefore(links: readonly TaskLink[]) {
  const found = new Map<number, TaskLink[]>();
  for (const link of links) {
    const list = found.get(link.to);
    if (list) list.push(link);
    else found.set(link.to, [link]);
  }
  return found;
}
