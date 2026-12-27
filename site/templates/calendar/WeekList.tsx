import { Heading } from "@idenflu/idf-ui-react";
import { dateOf } from "../shared/format";
import { dayLabel, weekOf } from "./dates";
import { EventList, type ViewProps } from "./EventList";
import { eventsOn } from "./rules";

/** 좁은 화면에서는 시간표 대신 요일별 목록으로 표시합니다. */
export function WeekList({ events, date, actions, onOpenDay }: ViewProps & { onOpenDay: (date: string) => void }) {
  const today = dateOf(new Date());
  return (
    <div className="cal-week-list">
      {weekOf(date).map((day) => {
        const items = eventsOn(events, day);
        return (
          <section key={day} className="app-stack" aria-label={dayLabel(day)}>
            <Heading as="h2" size="sm">
              <button type="button" className="app-text-button" aria-current={day === today ? "date" : undefined} onClick={() => onOpenDay(day)}>{dayLabel(day)}</button>
              {day === today && " · 오늘"}
            </Heading>
            {items.length ? <EventList events={items} actions={actions} label={`${dayLabel(day)} 일정`} /> : <p className="app-sub">일정 없음</p>}
          </section>
        );
      })}
    </div>
  );
}
