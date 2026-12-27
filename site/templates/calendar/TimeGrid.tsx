import * as React from "react";
import { dateOf } from "../shared/format";
import { categories, type CalendarEvent } from "./data";
import { dayLabel, dayNumber, weekOf, weekdayOf, weekdays } from "./dates";
import { useEventDrag } from "./drag";
import type { ViewProps } from "./EventList";
import { eventsOn, minutesOf, placeEvents, timeLabel, timeOf } from "./rules";

const hourHeight = 52;

/** 하루나 한 주의 시간표입니다. 업무 시간을 기본으로 표시하고 그보다 이르거나 늦은 일정이 있으면 늘립니다. */
export function TimeGrid({ events, date, actions, week = false, onOpenDay, onCreate }: ViewProps & {
  week?: boolean;
  onOpenDay: (date: string) => void;
  onCreate: (date: string, start: string) => void;
}) {
  const drag = useEventDrag(actions);
  const today = dateOf(new Date());
  const days = (week ? weekOf(date) : [date]).map((day) => ({ day, items: eventsOn(events, day) }));
  const timed = days.flatMap(({ items }) => items.filter((event) => !event.allDay));
  const first = Math.min(8, ...timed.map((event) => Math.floor(minutesOf(event.start!) / 60)));
  const last = Math.max(19, ...timed.map((event) => Math.ceil(minutesOf(event.end!) / 60)));
  const hours = Array.from({ length: last - first }, (_, index) => first + index);
  const block = (event: CalendarEvent, day: string) => ({
    type: "button" as const, "data-event": event.id, "data-category": event.category, onClick: () => actions.onOpen(event), ...drag.source(event, day),
  });
  return (
    <div className="app-stack">
      <div className="cal-time" data-week={week || undefined} style={{ "--cal-days": days.length, "--cal-hours": hours.length, "--cal-hour": `${hourHeight}px` } as React.CSSProperties}>
        <div className="cal-hours" aria-hidden="true">
          <span />
          <span>종일</span>
          <div>{hours.map((hour) => <span key={hour} className="app-number">{timeOf(hour * 60)}</span>)}</div>
        </div>
        {days.map(({ day, items }) => (
          <section key={day} className="cal-column" aria-label={dayLabel(day)} {...drag.target(day)}>
            {week ? (
              <button type="button" className="cal-day" aria-current={day === today ? "date" : undefined} onClick={() => onOpenDay(day)}>
                <span aria-hidden="true">{dayNumber(day)}</span><span aria-hidden="true" className="cal-weekday">{weekdays[weekdayOf(day)]}</span>
                <span className="app-hidden">{dayLabel(day)} 일간으로 보기</span>
              </button>
            ) : <span />}
            <ul className="cal-all-day" aria-label="종일 일정">
              {items.filter((event) => event.allDay).map((event) => (
                <li key={event.id}><button {...block(event, day)} className="cal-chip">{event.title}<span className="app-hidden">, 종일, {categories[event.category].label}</span></button></li>
              ))}
            </ul>
            {/* 빈 시간을 누르면 그 시각으로 등록합니다. 키보드로는 ‘새 일정’에서 시각을 고릅니다. */}
            <ul className="cal-hours-body" aria-label="시간 일정" onClick={(event) => {
              if (event.target !== event.currentTarget) return;
              const hour = first + Math.floor((event.clientY - event.currentTarget.getBoundingClientRect().top) / hourHeight);
              onCreate(day, timeOf(Math.min(last - 1, Math.max(first, hour)) * 60));
            }}>
              {placeEvents(items.filter((event) => !event.allDay)).map(({ event, start, end, lane, lanes }) => (
                <li key={event.id} style={{
                  top: ((start - first * 60) / 60) * hourHeight, height: Math.max(24, ((end - start) / 60) * hourHeight - 2),
                  insetInlineStart: `${(lane / lanes) * 100}%`, width: `calc(${100 / lanes}% - 2px)`,
                }}>
                  <button {...block(event, day)} className="cal-block">
                    <span>
                      <strong>{event.title}</strong> <span className="app-number">{timeLabel(event)}</span> {event.room}
                      <span className="app-hidden">, {categories[event.category].label}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="app-sub">
        빈 시간을 누르면 그 시각으로 등록합니다. {week ? "일정은 다른 요일로 끌어 놓거나 눌러서 날짜를 바꿉니다." : "날짜를 바꾸려면 일정을 눌러 편집하세요."}
      </p>
    </div>
  );
}
