import * as React from "react";
import type { EventActions } from "./EventList";
import type { CalendarEvent } from "./data";
import { addDays, daysBetween } from "./dates";

/**
 * 마우스로 일정을 다른 날짜에 끌어 놓습니다. 키보드와 터치에서는 일정 목록의 메뉴나 편집 창에서 날짜를 바꿉니다.
 * 여러 날에 걸친 일정은 잡은 날짜와 놓은 날짜의 차이만큼 옮깁니다.
 */
export function useEventDrag({ moving, onMove }: EventActions) {
  const [dragged, setDragged] = React.useState<{ event: CalendarEvent; from: string } | null>(null);
  const [over, setOver] = React.useState<string | null>(null);
  const reset = () => {
    setDragged(null);
    setOver(null);
  };
  return {
    source: (event: CalendarEvent, from: string) => ({
      draggable: moving === null,
      "data-moving": moving === event.id || undefined,
      onDragStart: (drag: React.DragEvent) => {
        drag.dataTransfer.effectAllowed = "move";
        drag.dataTransfer.setData("text/plain", event.title);
        setDragged({ event, from });
      },
      onDragEnd: reset,
    }),
    target: (date: string) => ({
      "data-over": (dragged !== null && over === date) || undefined,
      onDragOver: (drag: React.DragEvent) => {
        if (!dragged) return;
        drag.preventDefault();
        drag.dataTransfer.dropEffect = "move";
        if (over !== date) setOver(date);
      },
      onDrop: (drag: React.DragEvent) => {
        if (!dragged) return;
        drag.preventDefault();
        onMove(dragged.event, addDays(dragged.event.date, daysBetween(dragged.from, date)));
        reset();
      },
    }),
  };
}
