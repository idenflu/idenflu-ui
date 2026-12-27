import { Rejection, respond } from "../shared/server";
import { createEvents, type CalendarEvent, type EventInput } from "./data";
import { addDays, daysBetween } from "./dates";
import { check, timeLabel } from "./rules";

/** 실제 앱에서는 list에 보고 있는 기간을 함께 보내 필요한 일정만 조회하세요. 저장한 뒤에는 최신 목록을 반환합니다. */
export function createCalendarApi(empty: boolean) {
  let events: CalendarEvent[] = empty ? [] : createEvents();
  let sequence = events.length;

  /** 같은 회의실을 같은 시간에 두 번 예약할 수 없습니다. */
  const put = (event: CalendarEvent) => {
    const taken = !event.room || event.allDay ? undefined : events.find((other) => other.id !== event.id && other.room === event.room
      && other.date === event.date && (other.start ?? "") < (event.end ?? "") && (event.start ?? "") < (other.end ?? ""));
    if (taken) throw new Rejection(`${event.room}은 ${timeLabel(taken)}에 ‘${taken.title}’ 일정이 있습니다.`, "room");
    events = [...events.filter((other) => other.id !== event.id), event];
    return { events, event };
  };

  return {
    list: (signal: AbortSignal) => respond("read", () => events, signal),

    /** id가 없으면 새 일정입니다. 화면의 검사를 지나쳐도 서버가 다시 확인합니다. */
    save: (id: string | null, input: EventInput) => respond("write", () => {
      const [issue] = Object.entries(check(input));
      if (issue) throw new Rejection(issue[1], issue[0]);
      if (id && !events.some((event) => event.id === id)) throw new Rejection("이미 삭제된 일정입니다.");
      const date = input.date!, { allDay } = input;
      return put({
        ...input, id: id ?? `E-${(sequence += 1)}`, title: input.title.trim(), date,
        ...(allDay ? { endDate: input.endDate!, start: null, end: null, room: "" } : { endDate: date }),
      });
    }),

    /** 시각과 기간은 그대로 두고 시작하는 날짜만 옮깁니다. */
    move: (id: string, date: string) => respond("write", () => {
      const event = events.find((item) => item.id === id);
      if (!event) throw new Rejection("이미 삭제된 일정입니다.");
      return put({ ...event, date, endDate: addDays(date, daysBetween(event.date, event.endDate)) });
    }),

    remove: (id: string) => respond("write", () => {
      events = events.filter((event) => event.id !== id);
      return events;
    }),
  };
}

export type CalendarApi = ReturnType<typeof createCalendarApi>;
