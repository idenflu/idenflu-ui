import { Rejection, respond } from "../shared/server";
import { createArrival, createReservations, me, type Reservation, type ReservationInput } from "./data";
import { check, editable, nowOf, overlapOf, timeLabel, timeProblem } from "./rules";

/** 실제 앱에서는 list에 보고 있는 날짜를 함께 보내 필요한 예약만 조회하세요. 저장한 뒤에는 최신 목록을 반환합니다. */
export function createReservationsApi(empty: boolean) {
  let reservations: Reservation[] = empty ? [] : createReservations();
  let arrival = empty ? null : createArrival();
  let sequence = reservations.length;

  const editing = (id: string) => {
    const found = reservations.find((item) => item.id === id);
    if (!found) throw new Rejection("이미 취소된 예약입니다.");
    if (!editable(found, nowOf())) throw new Rejection("이미 시작했거나 다른 사람이 한 예약은 바꿀 수 없습니다.");
    return found;
  };

  return {
    list: (signal?: AbortSignal) => respond("read", () => {
      const current = reservations;
      // 조회한 뒤에 다른 사람의 예약이 들어옵니다. 다음 조회나 저장부터 보입니다.
      if (arrival) reservations = [...reservations, arrival];
      arrival = null;
      return current;
    }, signal),

    /**
     * id가 없으면 새 예약입니다. 화면이 알고 있는 예약은 오래되었을 수 있으므로 서버가 겹침을 다시 확인합니다.
     * 실제 서버에서는 확인과 저장을 한 트랜잭션으로 묶거나 겹침을 막는 제약을 두어 동시에 온 요청도 하나만 받습니다.
     */
    save: (id: string | null, input: ReservationInput) => respond("write", () => {
      const saved = id ? editing(id) : null;
      const [issue] = Object.entries(check(input));
      if (issue) throw new Rejection(issue[1], issue[0]);
      const taken = overlapOf(reservations, input, id ?? undefined);
      if (taken) throw new Rejection(`그사이 ${taken.owner} 님이 ${timeLabel(taken)}에 먼저 예약했습니다.`, "start");
      const problem = timeProblem(reservations, input, id ?? undefined, nowOf());
      if (problem) throw new Rejection(problem, "start");
      const reservation: Reservation = {
        ...input, id: saved?.id ?? `R-${(sequence += 1)}`, owner: me, purpose: input.purpose.trim(), date: input.date!, people: Number(input.people),
      };
      reservations = [...reservations.filter((item) => item.id !== reservation.id), reservation];
      return { reservations, reservation };
    }),

    cancel: (id: string) => respond("write", () => {
      editing(id);
      reservations = reservations.filter((item) => item.id !== id);
      return reservations;
    }),
  };
}

export type ReservationsApi = ReturnType<typeof createReservationsApi>;
