import type { CalendarEvent, EventInput } from "./data";

export type Issues = Partial<Record<keyof EventInput, string>>;

export function check(input: EventInput): Issues {
  const { title, allDay, date, endDate, start, end } = input;
  return {
    ...(!title.trim() && { title: "제목을 입력해주세요." }),
    ...(!date && { date: allDay ? "시작일을 입력해주세요." : "날짜를 입력해주세요." }),
    ...(allDay && !endDate && { endDate: "종료일을 입력해주세요." }),
    ...(allDay && date && endDate && endDate < date && { endDate: "종료일은 시작일과 같거나 늦어야 합니다." }),
    ...(!allDay && !start && { start: "시작 시각을 입력해주세요." }),
    ...(!allDay && !end && { end: "종료 시각을 입력해주세요." }),
    ...(!allDay && start && end && end <= start && { end: "종료 시각은 시작 시각보다 늦어야 합니다." }),
  };
}

export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const pad = (value: number) => String(value).padStart(2, "0");
export const timeOf = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
export const timeLabel = (event: CalendarEvent) => (event.allDay ? "종일" : `${event.start}–${event.end}`);

/** 그날의 일정입니다. 종일 일정을 먼저, 나머지는 시작한 순서로 놓습니다. */
export const eventsOn = (events: readonly CalendarEvent[], date: string) =>
  events.filter((event) => event.date <= date && date <= event.endDate)
    .sort((a, b) => (a.start ?? "").localeCompare(b.start ?? "") || (a.end ?? "").localeCompare(b.end ?? "") || a.title.localeCompare(b.title));

export type Placed = { event: CalendarEvent; start: number; end: number; lane: number; lanes: number };
/** 겹치는 일정을 나란히 놓습니다. events는 시작한 순서여야 합니다. */
export function placeEvents(events: readonly CalendarEvent[]): Placed[] {
  const placed: Placed[] = [];
  let group: Placed[] = [], laneEnds: number[] = [];
  for (const event of events) {
    const start = minutesOf(event.start ?? "00:00"), end = minutesOf(event.end ?? "00:00");
    if (laneEnds.every((laneEnd) => laneEnd <= start)) {
      group = [];
      laneEnds = [];
    }
    const free = laneEnds.findIndex((laneEnd) => laneEnd <= start);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = end;
    const item = { event, start, end, lane, lanes: laneEnds.length };
    group.push(item);
    placed.push(item);
    for (const other of group) other.lanes = laneEnds.length;
  }
  return placed;
}
