import { dateOf } from "../shared/format";
import { facilities, facilityOf, me, type Facility, type Reservation, type ReservationInput } from "./data";

/** 시각은 자정부터 센 분으로 계산합니다. 모든 시설을 08:00부터 20:00까지 30분 단위로 예약합니다. */
export const opensAt = 8 * 60, closesAt = 20 * 60, unit = 30;
const pad = (value: number) => String(value).padStart(2, "0");
export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const timeOf = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
export const rangeLabel = (start: number, end: number) => `${timeOf(start)}–${timeOf(end)}`;
export const timeLabel = ({ start, end }: Pick<Reservation, "start" | "end">) => `${start}–${end}`;
export const lengthLabel = (minutes: number) =>
  [minutes >= 60 && `${Math.floor(minutes / 60)}시간`, minutes % 60 > 0 && `${minutes % 60}분`].filter(Boolean).join(" ");

/** 시간대가 날짜를 바꾸지 않도록 UTC로만 계산합니다. */
const read = (date: string) => new Date(`${date}T00:00:00Z`);
export const addDays = (date: string, days: number) => new Date(read(date).getTime() + days * 86_400_000).toISOString().slice(0, 10);
export const dayLabel = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일 ${"일월화수목금토"[read(date).getUTCDay()]}요일`;

export type Now = { date: string; minutes: number };
export function nowOf(): Now {
  const now = new Date();
  return { date: dateOf(now), minutes: now.getHours() * 60 + now.getMinutes() };
}
/** 그날 예약을 시작할 수 있는 가장 이른 시각입니다. 지난 날짜는 운영이 끝난 시각입니다. */
export function earliestOn(date: string, now: Now) {
  if (date !== now.date) return date < now.date ? closesAt : opensAt;
  return Math.min(closesAt, Math.max(opensAt, Math.ceil(now.minutes / unit) * unit));
}
const started = ({ date, start }: { date: string; start: string }, now: Now) =>
  date < now.date || (date === now.date && minutesOf(start) < now.minutes);
export const ended = ({ date, end }: Reservation, now: Now) => date < now.date || (date === now.date && minutesOf(end) <= now.minutes);
/** 이미 시작한 예약은 이용 기록이므로 바꾸거나 취소하지 않습니다. */
export const editable = (reservation: Reservation, now: Now) => reservation.owner === me && !started(reservation, now);

export type Segment = { start: number; end: number } & ({ type: "free" | "past" } | { type: "booked"; reservation: Reservation });
/** 한 시설의 하루를 예약과 빈 시간으로 나눕니다. */
export function segmentsOf(reservations: readonly Reservation[], facility: string, date: string, now: Now): Segment[] {
  const earliest = earliestOn(date, now), segments: Segment[] = [];
  const gap = (start: number, end: number) => {
    const split = Math.min(end, Math.max(start, earliest));
    if (start < split) segments.push({ type: "past", start, end: split });
    if (split < end) segments.push({ type: "free", start: split, end });
  };
  let at = opensAt;
  for (const reservation of reservations.filter((item) => item.facility === facility && item.date === date).sort((a, b) => a.start.localeCompare(b.start))) {
    const start = minutesOf(reservation.start), end = minutesOf(reservation.end);
    gap(at, start);
    segments.push({ type: "booked", start, end, reservation });
    at = end;
  }
  gap(at, closesAt);
  return segments;
}
/** length만큼 이어서 비어 있는 시간대입니다. */
export const gapsOf = (reservations: readonly Reservation[], facility: string, date: string, length: number, now: Now) =>
  segmentsOf(reservations, facility, date, now).filter((segment) => segment.type === "free" && segment.end - segment.start >= length);

/** 빈 시간이 있는 다음 날입니다. 지난 날짜를 보고 있으면 오늘부터 찾습니다. */
export function nextOpenDay(reservations: readonly Reservation[], shown: readonly Facility[], date: string, length: number, now: Now) {
  const from = date < now.date ? now.date : addDays(date, 1);
  return Array.from({ length: 30 }, (_, index) => addDays(from, index))
    .find((day) => shown.some((facility) => gapsOf(reservations, facility.id, day, length, now).length));
}

type Slot = Pick<ReservationInput, "facility" | "date" | "start" | "end">;
/** 끝나는 시각에 바로 이어지는 예약은 겹치지 않습니다. */
export const overlapOf = (reservations: readonly Reservation[], { facility, date, start, end }: Slot, id?: string) =>
  reservations.find((other) => other.id !== id && other.facility === facility && other.date === date && other.start < end && start < other.end);
/** 고른 시간에 예약할 수 없는 이유입니다. 예약할 수 있으면 빈 문자열입니다. */
export function timeProblem(reservations: readonly Reservation[], slot: Slot, id: string | undefined, now: Now) {
  const { date, start, end } = slot;
  if (!date) return "";
  if (started({ date, start }, now)) return "이미 지난 시간입니다.";
  if (end <= start || minutesOf(start) < opensAt || minutesOf(end) > closesAt) return `운영 시간 ${rangeLabel(opensAt, closesAt)} 안에서 고르세요.`;
  const taken = overlapOf(reservations, slot, id);
  return taken ? `${timeLabel(taken)} ‘${taken.purpose}’ 예약과 겹칩니다.` : "";
}

export type Issues = Partial<Record<keyof ReservationInput, string>>;
export function check({ purpose, facility, date, people }: ReservationInput): Issues {
  const { name, capacity } = facilityOf(facility);
  return {
    ...(!purpose.trim() && { purpose: "용도를 입력해주세요." }),
    ...(!people && { people: "인원을 입력해주세요." }),
    ...(Number(people) > capacity && { people: `${name} 정원은 ${capacity}명입니다.` }),
    ...(!date && { date: "날짜를 입력해주세요." }),
  };
}

/** 같은 길이로 대신 예약할 수 있는 같은 시설의 가까운 시간과, 같은 시간에 비어 있는 다른 시설입니다. */
export function alternatives(reservations: readonly Reservation[], input: ReservationInput, id: string | undefined, now: Now) {
  const { facility, date, start, end, people } = input;
  if (!date) return { times: [], places: [] };
  const others = reservations.filter((item) => item.id !== id);
  const from = minutesOf(start), length = minutesOf(end) - from;
  return {
    times: gapsOf(others, facility, date, length, now)
      .map((gap) => Math.min(gap.end - length, Math.max(gap.start, from)))
      .sort((a, b) => Math.abs(a - from) - Math.abs(b - from)).slice(0, 3)
      .map((minutes) => ({ start: timeOf(minutes), end: timeOf(minutes + length) })),
    places: facilities.filter((item) => item.id !== facility && item.capacity >= Number(people)
      && !timeProblem(others, { ...input, facility: item.id }, id, now))
      // 필요 이상으로 큰 공간을 먼저 권하지 않습니다.
      .sort((a, b) => a.capacity - b.capacity).slice(0, 3),
  };
}
