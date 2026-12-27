import * as React from "react";
import { placeDays } from "./GanttAxis";
import { dayDate, type DateFormats } from "./gantt-dates";
import type { DayRange, TickUnit } from "./gantt-model";
import type { TaskText } from "./gantt-text";
import type { BarDrag } from "./use-gantt-drag";
import type { RowPosition } from "./use-gantt-rows";

/** Half the room in px of a date over the axis, and of two dates in one label. */
const labelRoom = 36;
const periodRoom = 72;

/** One day on the axis that a drag changes. The lines stand where the bar begins, ends or, for a milestone, has its middle. */
interface GuideDay {
  day: number;
  start: boolean;
  end: boolean;
  center: boolean;
}

/** The days that a drag changes and that are on the axis. Progress has none. */
export function guideDays({ part, values: { start, end } }: BarDrag, milestone: boolean, range: DayRange): GuideDay[] {
  if (part === "progress") return [];
  const from = part === "end" ? null : start, to = part === "start" ? null : end;
  const days = milestone ? [{ day: to ?? from, start: false, end: false, center: true }]
    : from === to ? [{ day: from, start: true, end: true, center: false }]
      : [{ day: from, start: true, end: false, center: false }, { day: to, start: false, end: true, center: false }];
  return days.filter((guide): guide is GuideDay => guide.day !== null && guide.day >= range.start && guide.day <= range.end);
}

interface GuideProps {
  days: readonly GuideDay[];
  range: DayRange;
  unit: TickUnit;
}

const Days = ({ days, range, unit }: GuideProps) => days.map(({ day, start, end, center }) => (
  <div
    key={start ? "start" : "end"}
    className="idsGanttChart-guideDay"
    data-shaded={unit === "day" || undefined}
    data-start={start || undefined}
    data-end={end || undefined}
    data-center={center || undefined}
    style={placeDays(range, day, 1)}
  />
));

/** Marks the dragged dates on the axis. A day too narrow for its number gets a label instead. */
export function GanttAxisGuides({ days, range, unit, dayWidth, texts, formats, showWeekdays }: GuideProps & {
  dayWidth: number;
  texts: TaskText;
  formats: DateFormats;
  showWeekdays: boolean;
}) {
  if (unit === "day")
    return (
      <div aria-hidden="true" className="idsGanttChart-axisGuides" data-weekdays={showWeekdays || undefined}>
        <Days days={days} range={range} unit={unit} />
        {days.map(({ day, start }) => (
          <div key={start ? "start" : "end"} className="idsGanttChart-guideTick" style={placeDays(range, day, 1)}>
            {dayDate(day).getUTCDate()}
            {showWeekdays && <span>{formats.weekday(day)}</span>}
          </div>
        ))}
      </div>
    );
  const [first, last] = days, width = (range.end - range.start + 1) * dayWidth;
  // Two labels that would touch become one.
  const labels = last && (last.day - first.day) * dayWidth < 2 * labelRoom
    ? [{ at: (first.day + last.day) / 2, room: periodRoom, text: texts.text.period(formats.short(first.day), formats.short(last.day)) }]
    : days.map(({ day }) => ({ at: day, room: labelRoom, text: formats.short(day) }));
  return (
    <div aria-hidden="true" className="idsGanttChart-axisGuides">
      {labels.map(({ at, room, text }, index) => {
        const middle = (at + 0.5 - range.start) * dayWidth;
        const align = middle < room ? "start" : middle > width - room ? "end" : undefined;
        return (
          <span
            key={index}
            className="idsGanttChart-guideLabel"
            data-align={align}
            style={align ? undefined : { insetInlineStart: `${(middle / width) * 100}%` }}
          >
            {text}
          </span>
        );
      })}
    </div>
  );
}

/** Lines from the axis down to the dragged bar. */
export function GanttGuides({ position: { top, height }, milestone, ...guides }: GuideProps & {
  /** Place of the row in the body. */
  position: RowPosition;
  milestone: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="idsGanttChart-guides"
      data-milestone={milestone || undefined}
      style={{ "--_ids-gantt-chart-guide-middle": `${top + height / 2}px` } as React.CSSProperties}
    >
      <Days {...guides} />
    </div>
  );
}
