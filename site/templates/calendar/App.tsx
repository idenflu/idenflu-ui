import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, DatePicker, IconButton, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { KeyboardArrowLeftIcon, KeyboardArrowRightIcon, PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { dateOf } from "../shared/format";
import { useExample, useFocusFallback, useLast, useLoad, useMedia, useView } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import { createCalendarApi, type CalendarApi } from "./api";
import { categories, type CalendarEvent } from "./data";
import { dayLabel, rangeOf, step, titleOf, units, type Mode } from "./dates";
import { EventDialog, type EventTarget } from "./EventDialog";
import type { EventActions } from "./EventList";
import { MonthView } from "./MonthView";
import { TimeGrid } from "./TimeGrid";
import { WeekList } from "./WeekList";

const views = [{ value: "month", label: "월간" }, { value: "week", label: "주간" }, { value: "day", label: "일간" }] as const;

function Planner({ api, mode, onModeChange, date, onDateChange }: {
  api: CalendarApi;
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  date: string;
  onDateChange: (date: string) => void;
}) {
  const toast = useToast();
  const events = useLoad(api.list);
  const [target, setTarget] = React.useState<EventTarget | null>(null);
  const [removing, setRemoving] = React.useState<CalendarEvent | null>(null);
  const removed = useLast(removing);
  const [moving, setMoving] = React.useState<string | null>(null);
  const [failure, setFailure] = React.useState<{ event: CalendarEvent; date: string; message: string; rejected: boolean } | null>(null);
  const narrow = useMedia("(max-width: 720px)");

  // 옮기거나 지우면 누른 일정이 다른 자리로 가거나 사라집니다. 옮긴 일정에서, 없으면 일정 영역에서 이어서 탐색합니다.
  const region = React.useRef<HTMLElement>(null);
  const changed = React.useRef("");
  const [fallback] = React.useState<React.RefObject<HTMLElement | null>>(() => ({
    get current() { return region.current?.querySelector<HTMLElement>(`[data-event="${changed.current}"]`) ?? region.current; },
  }));
  // 목록 아래쪽에서 옮기다 실패해도 이유와 다음 행동이 화면에 보이게 합니다.
  const alert = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { if (failure) alert.current?.scrollIntoView({ block: "nearest" }); }, [failure]);
  const keepFocus = useFocusFallback(fallback, target !== null || removing !== null);
  const settle = (next: CalendarEvent[], event?: CalendarEvent) => {
    events.replace(next);
    setFailure(null);
    changed.current = event?.id ?? "";
    // 저장한 날짜를 표시해 결과를 바로 확인하게 합니다.
    if (event) onDateChange(event.date);
    keepFocus();
  };

  const closeDialog = () => {
    changed.current = target?.event?.id ?? "";
    setTarget(null);
    keepFocus();
  };

  const move = async (event: CalendarEvent, next: string, undoing = false) => {
    if (moving || next === event.date) return;
    setMoving(event.id);
    // 같은 일정을 다시 시도하는 동안에는 누른 버튼이 사라지지 않게 안내를 남겨 둡니다.
    if (failure?.event.id !== event.id) setFailure(null);
    try {
      const result = await api.move(event.id, next);
      settle(result.events, result.event);
      // 이어서 옮기면 앞선 알림을 바꿔, 지난 이동을 취소하는 버튼이 쌓이지 않게 합니다.
      const id = toast.show({
        id: "calendar-move", severity: "success", message: `‘${event.title}’ 일정을 ${dayLabel(next)}로 옮겼습니다.`,
        action: undoing ? undefined : (
          <Button size="sm" variant="ghost" color="secondary" onClick={() => {
            toast.dismiss(id);
            void move(result.event, event.date, true);
          }}>실행 취소</Button>
        ),
      });
    } catch (error) {
      setFailure({ event, date: next, message: messageOf(error), rejected: error instanceof Rejection });
    } finally {
      setMoving(null);
    }
  };
  const actions: EventActions = {
    moving, onMove: (event, next) => void move(event, next), onOpen: (event) => setTarget({ event, date: event.date }), onRemove: setRemoving,
  };
  const create = (on: string, start?: string) => setTarget({ date: on, start });
  const openDay = (on: string) => {
    onDateChange(on);
    onModeChange("day");
  };

  const title = titleOf(mode, date), [first, last] = rangeOf(mode, date);
  const count = events.data?.filter((event) => event.date <= last && first <= event.endDate).length;
  const summary = count === undefined ? "일정을 불러오는 중입니다." : count ? `일정 ${count}건` : "등록한 일정이 없습니다.";
  const viewProps = { events: events.data ?? [], date, actions };
  return (
    <>
      <PageHead title={title} description={events.failed ? "일정을 표시할 수 없습니다." : summary}>
        <Button onClick={() => create(date)}><PlusIcon />새 일정</Button>
      </PageHead>
      <div className="cal-toolbar">
        <div className="app-row">
          <IconButton variant="outline" color="secondary" label={`이전 ${units[mode]}`} onClick={() => onDateChange(step(mode, date, -1))}><KeyboardArrowLeftIcon /></IconButton>
          <Button variant="outline" color="secondary" onClick={() => onDateChange(dateOf(new Date()))}>오늘</Button>
          <IconButton variant="outline" color="secondary" label={`다음 ${units[mode]}`} onClick={() => onDateChange(step(mode, date, 1))}><KeyboardArrowRightIcon /></IconButton>
          <DatePicker className="cal-jump" label="이동할 날짜" hideLabel value={date} onValueChange={(next) => { if (next) onDateChange(next); }} />
        </div>
        <ul className="cal-legend" aria-label="일정 분류">
          {Object.entries(categories).map(([value, { label }]) => <li key={value} data-category={value}>{label}</li>)}
        </ul>
      </div>
      {/* 기간을 옮기면 화면을 보지 않아도 어디로 왔는지 알 수 있게 합니다. */}
      <p className="app-hidden" role="status">{title} {summary}</p>
      {events.loading && <Skeleton shape="rounded" height={480} />}
      {events.failed && <LoadError target="일정을" onRetry={events.reload} />}
      {failure && (
        <Alert ref={alert} severity="danger" role="alert" action={(
          <Button size="sm" variant="outline" color="secondary" loading={moving !== null} onClick={() => {
            if (!failure.rejected) return void move(failure.event, failure.date);
            setFailure(null);
            setTarget({ event: failure.event, date: failure.date });
          }}>{failure.rejected ? "시간이나 장소 바꾸기" : "다시 시도"}</Button>
        )}>
          <AlertTitle>‘{failure.event.title}’ 일정을 {dayLabel(failure.date)}로 옮기지 못했습니다</AlertTitle>
          <AlertDescription>{failure.message} 일정은 원래 날짜에 있습니다.</AlertDescription>
        </Alert>
      )}
      {events.data && (
        <section ref={region} className="cal-view" aria-label={`${title} 일정`} tabIndex={-1}>
          {mode === "month" && <MonthView {...viewProps} compact={narrow} onDateChange={onDateChange} onCreate={create} />}
          {mode === "week" && (narrow ? <WeekList {...viewProps} onOpenDay={openDay} /> : <TimeGrid {...viewProps} week onOpenDay={openDay} onCreate={create} />)}
          {mode === "day" && <TimeGrid {...viewProps} onOpenDay={openDay} onCreate={create} />}
        </section>
      )}
      <EventDialog api={api} target={target} onClose={closeDialog} onSaved={settle} onRemove={setRemoving} />
      <ConfirmAction open={removing !== null} onClose={() => setRemoving(null)} title="일정을 삭제할까요?" confirmLabel="삭제" destructive
        onConfirm={async () => {
          if (!removed) return;
          const next = await api.remove(removed.id);
          setTarget(null);
          settle(next);
          toast.show({ severity: "success", message: `‘${removed.title}’ 일정을 삭제했습니다.` });
        }}>
        {removed && `${dayLabel(removed.date)} ‘${removed.title}’ 일정이 사라지며 되돌릴 수 없습니다.`}
      </ConfirmAction>
    </>
  );
}

export function App() {
  const [mode, setMode] = useView<Mode>(views);
  const { api, key, situations } = useExample(createCalendarApi);
  const [date, setDate] = React.useState(() => dateOf(new Date()));
  return (
    <AppFrame service="팀 일정" views={views} view={mode} onViewChange={setMode} situations={situations}>
      <Planner key={key} api={api} mode={mode} onModeChange={setMode} date={date} onDateChange={setDate} />
    </AppFrame>
  );
}
