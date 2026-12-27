import * as React from "react";
import { Heading } from "@idenflu/idf-ui-react";
import { useMedia } from "../shared/hooks";
import { kinds, me, type Facility, type Reservation } from "./data";
import { closesAt, lengthLabel, nowOf, opensAt, rangeLabel, segmentsOf, timeLabel, timeOf, unit, type Segment } from "./rules";

const slots = (closesAt - opensAt) / unit;
const hours = Array.from({ length: slots / 2 }, (_, index) => opensAt + index * 60);

/** 시설마다 하루를 예약과 빈 시간으로 나눠 보여 줍니다. 좁은 화면에서는 같은 내용을 시설별 목록으로 배치합니다. */
export function Board({ facilities, reservations, date, length, onBook, onOpen }: {
  facilities: readonly Facility[];
  reservations: readonly Reservation[];
  date: string;
  /** 필요한 시간입니다. 이보다 짧은 빈 시간은 누를 수 없습니다. */
  length: number;
  onBook: (facility: string, start: number) => void;
  onOpen: (reservation: Reservation) => void;
}) {
  const now = nowOf();
  const wide = useMedia("(min-width: 1080px)");
  const elapsed = (now.minutes - opensAt) / (closesAt - opensAt);
  const current = date === now.date && elapsed > 0 && elapsed < 1;

  const book = (facility: Facility, segment: Segment, event: React.MouseEvent<HTMLButtonElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    // 시간표에서는 누른 위치의 시각부터, 키보드와 목록에서는 빈 시간이 시작하는 시각부터 예약합니다.
    const offset = wide && event.detail > 0 ? Math.floor(((event.clientX - left) / width) * ((segment.end - segment.start) / unit)) * unit : 0;
    onBook(facility.id, Math.max(segment.start, Math.min(segment.start + offset, segment.end - length)));
  };
  const content = (facility: Facility, segment: Segment) => {
    const range = rangeLabel(segment.start, segment.end), minutes = segment.end - segment.start;
    if (segment.type === "booked") {
      const { reservation } = segment, mine = reservation.owner === me, owner = mine ? "내 예약" : reservation.owner;
      return (
        <button type="button" className="rsv-booked" data-mine={mine || undefined} data-reservation={reservation.id}
          title={`${reservation.purpose} · ${range} · ${owner}`} onClick={() => onOpen(reservation)}>
          <span className="app-hidden">{facility.name}</span>
          <strong>{reservation.purpose}</strong>
          <span className="rsv-meta"><span className="app-number">{timeLabel(reservation)}</span> · {owner}</span>
        </button>
      );
    }
    if (segment.type === "past") return <span className="rsv-past"><span className="app-number">{range}</span> <span>지난 시간</span></span>;
    if (minutes < length) return <span className="rsv-short"><span className="app-number">{range}</span> <span>{lengthLabel(minutes)}만 비어 있음</span></span>;
    return (
      <button type="button" className="rsv-free" onClick={(event) => book(facility, segment, event)}>
        <span className="app-hidden">{facility.name}</span>
        <span className="app-number">{timeOf(segment.start)}<span className={wide && minutes === unit ? "app-hidden" : undefined}>–{timeOf(segment.end)}</span></span>
        <span className={wide ? "app-hidden" : "rsv-meta"}>{lengthLabel(minutes)} 비어 있음</span>
      </button>
    );
  };
  return (
    <div className="rsv-board" style={{ "--rsv-slots": slots } as React.CSSProperties}>
      <div className="rsv-axis app-number" aria-hidden="true"><span />{hours.map((hour) => <span key={hour}>{timeOf(hour)}</span>)}</div>
      <ul className="rsv-rows">
        {facilities.map((facility) => (
          <li key={facility.id}>
            <div className="rsv-facility">
              <Heading as="h2" size="sm">{facility.name}</Heading>
              <span className="app-sub">{kinds[facility.kind]} · {facility.floor} · {facility.capacity}명</span>
            </div>
            <ol className="rsv-track" aria-label={`${facility.name} 시간대`} data-current={current || undefined}
              style={{ "--rsv-now": `${elapsed * 100}%` } as React.CSSProperties}>
              {/* 빈 시간의 일부를 예약하면 남은 시간은 새 버튼입니다. 입력 창이 줄어든 버튼 대신 저장한 예약으로 포커스를 보내게 합니다. */}
              {segmentsOf(reservations, facility.id, date, now).map((segment) => (
                <li key={`${segment.type} ${segment.start}-${segment.end}`} data-type={segment.type}
                  style={{ "--rsv-from": (segment.start - opensAt) / unit + 1, "--rsv-span": (segment.end - segment.start) / unit } as React.CSSProperties}>
                  {content(facility, segment)}
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
    </div>
  );
}
