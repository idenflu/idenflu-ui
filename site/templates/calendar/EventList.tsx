import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem, IconButton } from "@idenflu/idf-ui-react";
import { MoreHorizontalIcon } from "@idenflu/idf-ui-react/icons";
import { categories, type CalendarEvent } from "./data";
import { addDays, shortDate } from "./dates";
import { timeLabel } from "./rules";

export type EventActions = {
  /** 날짜를 옮기는 중인 일정의 ID입니다. */
  moving: string | null;
  onMove: (event: CalendarEvent, date: string) => void;
  onOpen: (event: CalendarEvent) => void;
  onRemove: (event: CalendarEvent) => void;
};
export type ViewProps = { events: CalendarEvent[]; date: string; actions: EventActions };

const moves = { previous: -1, next: 1, week: 7 };

/** 하루의 일정 목록입니다. 끌어서 옮기는 동작을 메뉴로도 할 수 있습니다. */
export function EventList({ events, actions, label }: { events: CalendarEvent[]; actions: EventActions; label: string }) {
  return (
    <ul className="cal-list" aria-label={label}>
      {events.map((event) => (
        <li key={event.id} data-category={event.category} data-moving={actions.moving === event.id || undefined}>
          <div>
            <button type="button" className="app-text-button" data-event={event.id} onClick={() => actions.onOpen(event)}>{event.title}</button>
            <span className="app-sub">
              {[timeLabel(event), event.date !== event.endDate && `${shortDate(event.date)}–${shortDate(event.endDate)}`, categories[event.category].label, event.room].filter(Boolean).join(" · ")}
            </span>
          </div>
          <DropdownMenu label={`${event.title} 작업`} placement="bottom-end"
            trigger={<IconButton size="sm" variant="ghost" color="secondary" label={`${event.title} 작업`} disabled={actions.moving !== null}><MoreHorizontalIcon /></IconButton>}
            onSelect={(value) => {
              if (value === "edit") actions.onOpen(event);
              else if (value === "remove") actions.onRemove(event);
              else actions.onMove(event, addDays(event.date, moves[value as keyof typeof moves]));
            }}>
            <DropdownMenuItem value="previous">전날로 옮기기</DropdownMenuItem>
            <DropdownMenuItem value="next">다음 날로 옮기기</DropdownMenuItem>
            <DropdownMenuItem value="week">다음 주로 옮기기</DropdownMenuItem>
            <DropdownMenuDivider />
            <DropdownMenuItem value="edit">편집</DropdownMenuItem>
            <DropdownMenuItem value="remove" color="danger">삭제</DropdownMenuItem>
          </DropdownMenu>
        </li>
      ))}
    </ul>
  );
}
