import * as React from "react";
import { Button, EmptyState, Heading } from "@idenflu/idf-ui-react";
import { dateOf } from "../shared/format";
import { addDays, addMonths, dayLabel, dayNumber, monthWeeks, weekOf, weekdays } from "./dates";
import { useEventDrag } from "./drag";
import { EventList, type ViewProps } from "./EventList";
import { eventsOn } from "./rules";

const visibleEvents = 3;

/** 화살표 키로 고른 날짜를 옮깁니다. 앞뒤 달의 날짜로 가면 그 달을 표시합니다. */
function dateFromKey(key: string, date: string) {
  if (key === "ArrowLeft") return addDays(date, -1);
  if (key === "ArrowRight") return addDays(date, 1);
  if (key === "ArrowUp") return addDays(date, -7);
  if (key === "ArrowDown") return addDays(date, 7);
  if (key === "Home") return weekOf(date)[0];
  if (key === "End") return weekOf(date)[6];
  if (key === "PageUp") return addMonths(date, -1);
  if (key === "PageDown") return addMonths(date, 1);
}

/** 달력에서 날짜를 고르면 옆의 목록에 그날 일정을 모두 표시합니다. compact에서는 제목 대신 점을, 점으로 다 적지 못하는 날에는 전체 건수를 표시합니다. */
export function MonthView({ events, date, actions, compact, onDateChange, onCreate }: ViewProps & {
  compact: boolean;
  onDateChange: (date: string) => void;
  onCreate: (date: string) => void;
}) {
  const drag = useEventDrag(actions);
  const table = React.useRef<HTMLTableElement>(null);
  const focusDate = React.useRef(false);
  const hintId = React.useId();
  const today = dateOf(new Date());
  const selected = eventsOn(events, date);
  // 달이 바뀌면 날짜 버튼을 새로 그리므로 고른 날짜로 포커스를 옮깁니다.
  React.useEffect(() => {
    if (!focusDate.current) return;
    focusDate.current = false;
    table.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  }, [date]);
  const select = (next: string) => {
    focusDate.current = next !== date;
    onDateChange(next);
  };
  return (
    <div className="cal-month">
      <div className="app-stack cal-month-grid">
        <table ref={table} aria-label="월간 달력" aria-describedby={hintId} data-compact={compact || undefined}>
          <thead><tr>{weekdays.map((day) => <th key={day} scope="col"><span aria-hidden="true">{day}</span><span className="app-hidden">{day}요일</span></th>)}</tr></thead>
          <tbody>
            {monthWeeks(date).map((week) => (
              <tr key={week[0]}>
                {week.map((day) => {
                  const items = eventsOn(events, day);
                  return (
                    <td key={day} data-outside={day.slice(0, 7) !== date.slice(0, 7) || undefined} data-selected={day === date || undefined}
                      onClick={(event) => { if (!(event.target as Element).closest("button")) select(day); }} {...drag.target(day)}>
                      <button type="button" className="cal-day" tabIndex={day === date ? 0 : -1} aria-pressed={day === date} aria-current={day === today ? "date" : undefined}
                        onClick={() => select(day)}
                        onKeyDown={(event) => {
                          const next = event.ctrlKey || event.metaKey || event.altKey ? undefined : dateFromKey(event.key, day);
                          if (!next) return;
                          event.preventDefault();
                          select(next);
                        }}>
                        <span aria-hidden="true">{dayNumber(day)}</span>
                        <span className="app-hidden">{dayLabel(day)}, 일정 {items.length}건</span>
                      </button>
                      {/* 건수는 날짜 버튼의 이름에도 있어 보조 기술에는 한 번만 알립니다. */}
                      {compact ? items.length > 0 && (items.length > visibleEvents
                        ? <span className="cal-count app-number" aria-hidden="true">{items.length}건</span>
                        : <span className="cal-dots" aria-hidden="true">{items.map((event) => <span key={event.id} data-category={event.category} />)}</span>
                      ) : (
                        <>
                          {/* 같은 일정이 옆 목록에도 있어 Tab 순서에서는 뺍니다. */}
                          {items.slice(0, visibleEvents).map((event) => (
                            <button key={event.id} type="button" tabIndex={-1} className="cal-chip" data-category={event.category} title={event.title}
                              onClick={() => actions.onOpen(event)} {...drag.source(event, day)}>
                              {event.start && <span className="app-number">{event.start}</span>} {event.title}
                            </button>
                          ))}
                          {items.length > visibleEvents && <span className="app-sub cal-more">+{items.length - visibleEvents}건</span>}
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="app-sub" id={hintId}>
          날짜에서 화살표 키로 하루나 한 주씩, Page Up과 Page Down으로 한 달씩 이동합니다. {!compact && "일정은 다른 날짜로 끌어 놓거나 선택한 날의 목록에서 옮깁니다."}
        </p>
      </div>
      <section className="app-stack" aria-labelledby="cal-selected">
        <Heading as="h2" size="sm" id="cal-selected">{dayLabel(date)}</Heading>
        {selected.length ? <EventList events={selected} actions={actions} label={`${dayLabel(date)} 일정`} /> : (
          <EmptyState size="sm" titleAs="p" title="일정이 없는 날입니다" actions={<Button size="sm" variant="outline" color="secondary" onClick={() => onCreate(date)}>이 날짜에 등록</Button>} />
        )}
      </section>
    </div>
  );
}
