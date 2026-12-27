import * as React from "react";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import type { WorkCalendar } from "./gantt-calendar";
import { dayDate, type DateFormats } from "./gantt-dates";
import { axisParts, freeParts, type AxisPart, type DayRange, type TickUnit } from "./gantt-model";

/** Place of some days on the axis in percent, so it follows the width without rendering again. */
export const placeDays = ({ start, end }: DayRange, from: number, count: number): React.CSSProperties => {
  const days = end - start + 1;
  return { insetInlineStart: `${((from - start) / days) * 100}%`, width: `${(count / days) * 100}%` };
};
export const placeDay = ({ start, end }: DayRange, day: number): React.CSSProperties => ({
  insetInlineStart: `${((day + 0.5 - start) / (end - start + 1)) * 100}%`,
});

interface AxisProps {
  range: DayRange | null;
  unit: TickUnit;
  /** Width of one day in px, or 0 before it is measured. */
  dayWidth: number;
  today: number | null;
  calendar: WorkCalendar;
  text: GanttChartMessages;
  formats: DateFormats;
  showWeekdays: boolean;
}

const Axis = React.forwardRef<HTMLDivElement, AxisProps>(function GanttAxis(
  { range, unit, dayWidth, today, calendar, text, formats, showWeekdays }, ref
) {
  const bandUnit = unit === "day" || unit === "week" ? "month" : "year";
  const [bands, ticks] = React.useMemo(
    () => (range ? [axisParts(range, bandUnit), axisParts(range, unit)] : [[], []]), [range, bandUnit, unit]);
  const holidays = React.useMemo(
    () => new Map(calendar.holidays.map(({ day, name }) => [day, name || text.holiday])), [calendar, text]);
  if (!range) return <div role="columnheader" className="idsGanttChart-axis" ref={ref}>
    <span className="idsGanttChart-visuallyHidden">{text.schedule}</span>
  </div>;
  /** A part cut by the period may have no room for its label. */
  const fits = (part: AxisPart, room: number) => !dayWidth || part.days * dayWidth >= room;
  const shown = calendar.holidays.filter(({ day }) => day >= range.start && day <= range.end);
  const label = (part: AxisPart) => {
    if (unit === "week") return part.days > 4 && fits(part, 40) && formats.short(part.start);
    if (unit === "month") return fits(part, 26) && formats.monthOnly(part.start);
    return fits(part, 34) && text.quarterLabel(Math.floor(dayDate(part.start).getUTCMonth() / 3) + 1);
  };
  return (
    <div role="columnheader" className="idsGanttChart-axis" ref={ref}>
      <span className="idsGanttChart-visuallyHidden">
        {[
          text.schedule,
          text.period(formats.full(range.start), formats.full(range.end)),
          today !== null && `${text.today} ${formats.full(today)}`,
          shown.length > 0 && text.holidays(shown.map(({ day, name }) => [formats.short(day), name].filter(Boolean).join(" ")).join(", ")),
        ].filter(Boolean).join(", ")}
      </span>
      <div aria-hidden="true" className="idsGanttChart-months">
        {bands.map((part) => (
          <div key={part.start} className="idsGanttChart-month" style={placeDays(range, part.start, part.days)}>
            {fits(part, 40) && <span>{formats[bandUnit](part.start)}</span>}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="idsGanttChart-ticks" data-weekdays={(showWeekdays && unit === "day") || undefined}>
        {ticks.map((part) => {
          const name = unit === "day" ? holidays.get(part.start) : undefined;
          return (
            <div
              key={part.start}
              className="idsGanttChart-tick"
              data-weekend={(unit === "day" && !calendar.isWorking(part.start)) || undefined}
              data-holiday={!!name || undefined}
              title={name}
              style={placeDays(range, part.start, part.days)}
            >
              {unit === "day" ? dayDate(part.start).getUTCDate() : label(part)}
              {unit === "day" && showWeekdays && <span>{formats.weekday(part.start)}</span>}
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" className="idsGanttChart-todayRow">
        {today !== null && <span className="idsGanttChart-todayLabel" style={placeDay(range, today)}>{text.today}</span>}
      </div>
    </div>
  );
});
export const GanttAxis = React.memo(Axis);

/** Lines and shades behind the bars. */
export const GanttBackdrop = React.memo(function GanttBackdrop({ range, unit, today, calendar, shadeWeeks }: {
  range: DayRange | null;
  unit: TickUnit;
  today: number | null;
  calendar: WorkCalendar;
  /** Shades days without work on a weekly axis too. */
  shadeWeeks: boolean;
}) {
  const lines = React.useMemo(() => (range ? axisParts(range, unit === "day" ? "week" : unit) : []), [range, unit]);
  const free = React.useMemo(
    () => (range && (unit === "day" || (shadeWeeks && unit === "week")) ? freeParts(range, calendar.isWorking) : []),
    [range, unit, shadeWeeks, calendar]);
  return (
    <div aria-hidden="true" className="idsGanttChart-backdrop">
      {range && (
        <>
          {lines.map(({ start, days }) => <div key={start} className="idsGanttChart-weekLine" style={placeDays(range, start, days)} />)}
          {free.map(({ start, days }) => <div key={start} className="idsGanttChart-weekend" style={placeDays(range, start, days)} />)}
          {today !== null && <div className="idsGanttChart-todayLine" style={placeDay(range, today)} />}
        </>
      )}
    </div>
  );
});
