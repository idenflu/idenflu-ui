import * as React from "react";
import { Alert, Button, DatePicker, EmptyState, IconButton, Select, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { KeyboardArrowLeftIcon, KeyboardArrowRightIcon, PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useFocusFallback, useLast, useLoad, useView } from "../shared/hooks";
import { createReservationsApi, type ReservationsApi } from "./api";
import { Board } from "./Board";
import { facilities, facilityOf, kinds, type Facility, type Reservation } from "./data";
import { DetailDialog } from "./DetailDialog";
import { Mine, upcomingOf } from "./Mine";
import { ReservationDialog, type ReservationTarget } from "./ReservationDialog";
import { addDays, closesAt, dayLabel, earliestOn, editable, gapsOf, lengthLabel, nextOpenDay, nowOf, timeLabel, timeOf, unit } from "./rules";

const views = [{ value: "board", label: "시설 현황" }, { value: "mine", label: "내 예약" }] as const;
type View = (typeof views)[number]["value"];

type Filters = { kind: string; people: string; length: string };
const noFilters: Filters = { kind: "all", people: "0", length: "60" };
const kindOptions = [{ value: "all", label: "전체" }, ...Object.entries(kinds).map(([value, label]) => ({ value, label }))];
const peopleOptions = [{ value: "0", label: "전체" }, ...[4, 8, 12, 20].map((count) => ({ value: String(count), label: `${count}명 이상` }))];
const lengthOptions = [30, 60, 90, 120, 180].map((minutes) => ({ value: String(minutes), label: lengthLabel(minutes) }));
const matches = (facility: Facility, { kind, people }: Filters) => (kind === "all" || facility.kind === kind) && facility.capacity >= Number(people);

function Planner({ api, view, onViewChange, date, onDateChange }: {
  api: ReservationsApi;
  view: View;
  onViewChange: (view: View) => void;
  date: string;
  onDateChange: (date: string) => void;
}) {
  const toast = useToast();
  const loaded = useLoad(api.list);
  const [filters, setFilters] = React.useState(noFilters);
  const [target, setTarget] = React.useState<ReservationTarget | null>(null);
  const [detail, setDetail] = React.useState<Reservation | null>(null);
  const [canceling, setCanceling] = React.useState<Reservation | null>(null);
  const canceled = useLast(canceling);

  // 예약하면 누른 빈 시간이, 취소하면 누른 예약이 사라집니다. 저장한 예약에서, 없으면 현황 영역에서 이어서 탐색합니다.
  const region = React.useRef<HTMLElement>(null);
  const changed = React.useRef("");
  const [fallback] = React.useState<React.RefObject<HTMLElement | null>>(() => ({
    get current() { return region.current?.querySelector<HTMLElement>(`[data-reservation="${changed.current}"]`) ?? region.current; },
  }));
  const keepFocus = useFocusFallback(fallback, target !== null || detail !== null || canceling !== null);
  const settle = (next: Reservation[], reservation?: Reservation) => {
    loaded.replace(next);
    changed.current = reservation?.id ?? "";
    if (reservation && view === "board") {
      // 저장한 날짜와 시설을 표시해 결과를 바로 확인하게 합니다. 내 예약에서 바꿀 때는 보던 현황을 그대로 둡니다.
      onDateChange(reservation.date);
      if (!matches(facilityOf(reservation.facility), filters)) setFilters(noFilters);
    }
    keepFocus();
  };
  const show = (work: () => void) => {
    changed.current = "";
    work();
    keepFocus();
  };

  const now = nowOf(), reservations = loaded.data ?? [], length = Number(filters.length);
  const shown = facilities.filter((facility) => matches(facility, filters));
  const open = shown.filter((facility) => gapsOf(reservations, facility.id, date, length, now).length > 0);
  const next = loaded.data && shown.length && !open.length ? nextOpenDay(reservations, shown, date, length, now) : undefined;

  const book = (facility: string, on: string, start: number) => {
    const from = Math.min(start, closesAt - unit);
    setTarget({ input: {
      facility, date: on, start: timeOf(from), end: timeOf(Math.min(closesAt, from + length)), purpose: "", people: filters.people === "0" ? null : filters.people,
    } });
  };
  /** 보고 있는 날짜에서 가장 먼저 비는 시설과 시간으로 엽니다. */
  const bookFirst = () => {
    const day = date < now.date ? now.date : date;
    const [first] = shown.flatMap((facility) => gapsOf(reservations, facility.id, day, length, now).slice(0, 1).map((gap) => ({ id: facility.id, start: gap.start })))
      .sort((a, b) => a.start - b.start);
    book(first?.id ?? (shown[0] ?? facilities[0]).id, day, first?.start ?? earliestOn(day, now));
  };
  const openReservation = (reservation: Reservation) => {
    if (!editable(reservation, nowOf())) return setDetail(reservation);
    const { id: _id, owner: _owner, people, ...input } = reservation;
    setTarget({ reservation, input: { ...input, people: String(people) } });
  };

  const board = view === "board", title = board ? `${date.slice(0, 4)}년 ${dayLabel(date)}` : "내 예약";
  const summary = loaded.failed ? "예약을 표시할 수 없습니다." : loaded.loading ? "예약을 불러오는 중입니다."
    : !board ? `앞으로 이용할 예약 ${upcomingOf(reservations).length}건`
    : date < now.date ? "지난 날짜라 예약할 수 없습니다." : `${lengthLabel(length)} 이상 비어 있는 시설 ${open.length}곳`;
  const filter = (name: keyof Filters) => ({ value: filters[name], onValueChange: (value: string) => setFilters((current) => ({ ...current, [name]: value })) });
  return (
    <>
      <PageHead title={title} description={summary}>
        {/* 현황을 모르면 비어 있는 시간을 정할 수 없습니다. */}
        {loaded.data && <Button onClick={bookFirst}><PlusIcon />새 예약</Button>}
      </PageHead>
      {board && (
        <div className="rsv-toolbar">
          <div className="app-row">
            <IconButton variant="outline" color="secondary" label="이전 날" onClick={() => onDateChange(addDays(date, -1))}><KeyboardArrowLeftIcon /></IconButton>
            <Button variant="outline" color="secondary" onClick={() => onDateChange(now.date)}>오늘</Button>
            <IconButton variant="outline" color="secondary" label="다음 날" onClick={() => onDateChange(addDays(date, 1))}><KeyboardArrowRightIcon /></IconButton>
            <DatePicker className="rsv-jump" label="이동할 날짜" hideLabel value={date} onValueChange={(picked) => { if (picked) onDateChange(picked); }} />
          </div>
          <div className="rsv-filters" role="group" aria-label="빈 시간 조건">
            <Select label="필요한 시간" options={lengthOptions} {...filter("length")} />
            <Select label="정원" options={peopleOptions} {...filter("people")} />
            <Select label="시설 종류" options={kindOptions} {...filter("kind")} />
          </div>
        </div>
      )}
      {/* 날짜나 조건을 바꾸면 화면을 보지 않아도 결과를 알 수 있게 합니다. */}
      <p className="app-hidden" role="status">{title} {summary}</p>
      {loaded.loading && <Skeleton shape="rounded" height={440} />}
      {loaded.failed && <LoadError target="예약을" onRetry={loaded.reload} />}
      {loaded.data && (
        <section ref={region} className="rsv-view app-stack" aria-label={board ? `${title} 시설 현황` : "내 예약 목록"} tabIndex={-1}>
          {!board && (
            <Mine reservations={reservations} onOpen={openReservation} onCancel={setCanceling} onFind={() => onViewChange("board")} />
          )}
          {board && shown.length === 0 && (
            <EmptyState titleAs="h2" title="조건에 맞는 시설이 없습니다" description="정원이나 시설 종류를 바꿔 보세요."
              actions={<Button variant="outline" color="secondary" onClick={() => show(() => setFilters(noFilters))}>조건 초기화</Button>} />
          )}
          {board && shown.length > 0 && (
            <>
              {open.length === 0 && (
                <Alert severity="info" action={next && (
                  <Button size="sm" variant="outline" color="secondary" onClick={() => show(() => onDateChange(next))}>{dayLabel(next)} 보기</Button>
                )}>
                  {dayLabel(date)}에는 {lengthLabel(length)} 이상 예약할 수 있는 시설이 없습니다.{!next && " 조건을 바꿔 보세요."}
                </Alert>
              )}
              <ul className="rsv-legend" aria-label="시간대 구분">
                <li data-type="free">예약 가능</li>
                <li data-type="mine">내 예약</li>
                <li data-type="booked">다른 사람 예약</li>
              </ul>
              <Board facilities={shown} reservations={reservations} date={date} length={length} onBook={(facility, start) => book(facility, date, start)} onOpen={openReservation} />
            </>
          )}
        </section>
      )}
      <ReservationDialog api={api} target={target} reservations={reservations} onSaved={settle} onCancelReservation={setCanceling}
        onClose={() => {
          changed.current = target?.reservation?.id ?? "";
          setTarget(null);
          keepFocus();
        }}
        onStale={async () => {
          // 다시 조회하지 못해도 서버가 알려 준 이유는 표시합니다.
          await api.list().then(loaded.replace, () => undefined);
        }} />
      <DetailDialog reservation={detail} onClose={() => setDetail(null)} />
      <ConfirmAction open={canceling !== null} onClose={() => setCanceling(null)} title="예약을 취소할까요?" confirmLabel="예약 취소" cancelLabel="돌아가기" destructive
        onConfirm={async () => {
          if (!canceled) return;
          const latest = await api.cancel(canceled.id);
          setTarget(null);
          settle(latest);
          toast.show({ severity: "success", message: `‘${canceled.purpose}’ 예약을 취소했습니다.` });
        }}>
        {canceled && `${dayLabel(canceled.date)} ${timeLabel(canceled)} ${facilityOf(canceled.facility).name} ‘${canceled.purpose}’ 예약입니다. 취소하면 다른 사람이 바로 이 시간을 예약할 수 있습니다.`}
      </ConfirmAction>
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createReservationsApi);
  const [date, setDate] = React.useState(() => nowOf().date);
  return (
    <AppFrame service="시설 예약" views={views} view={view} onViewChange={setView} situations={situations}>
      <Planner key={key} api={api} view={view} onViewChange={setView} date={date} onDateChange={setDate} />
    </AppFrame>
  );
}
