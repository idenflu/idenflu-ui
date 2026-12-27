import { Button, EmptyState } from "@idenflu/idf-ui-react";
import { facilityOf, me, type Reservation } from "./data";
import { dayLabel, editable, ended, nowOf, timeLabel } from "./rules";

export const upcomingOf = (reservations: readonly Reservation[]) => {
  const now = nowOf();
  return reservations.filter((item) => item.owner === me && !ended(item, now))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
};

/** 앞으로 이용할 내 예약입니다. */
export function Mine({ reservations, onOpen, onCancel, onFind }: {
  reservations: readonly Reservation[];
  onOpen: (reservation: Reservation) => void;
  onCancel: (reservation: Reservation) => void;
  onFind: () => void;
}) {
  const now = nowOf(), upcoming = upcomingOf(reservations);
  if (!upcoming.length) return (
    <EmptyState titleAs="h2" title="앞으로 이용할 예약이 없습니다" description="시설 현황에서 빈 시간을 골라 예약하세요."
      actions={<Button variant="outline" color="secondary" onClick={onFind}>빈 시간 찾기</Button>} />
  );
  return (
    <ul className="rsv-mine">
      {upcoming.map((item) => (
        <li key={item.id}>
          <div>
            <strong>{item.purpose}</strong>
            <span className="app-sub app-number">{dayLabel(item.date)} {timeLabel(item)}</span>
            <span className="app-sub">{facilityOf(item.facility).name} · {facilityOf(item.facility).floor} · {item.people}명</span>
          </div>
          {editable(item, now) ? (
            <div className="app-row">
              <Button size="sm" variant="outline" color="secondary" data-reservation={item.id} aria-label={`${item.purpose} 예약 변경`} onClick={() => onOpen(item)}>변경</Button>
              <Button size="sm" variant="ghost" color="danger" aria-label={`${item.purpose} 예약 취소`} onClick={() => onCancel(item)}>취소</Button>
            </div>
          ) : <span className="app-sub">이용 중</span>}
        </li>
      ))}
    </ul>
  );
}
