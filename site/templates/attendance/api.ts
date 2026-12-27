import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { createData, isHalf, people } from "./data";
import { datesOf, minutesOf } from "./dates";
import {
  attendanceOf, checkLeave, checkRecord, checkShift, entryOf, timesOf, type Issues, type LeaveInput, type RecordInput, type ShiftInput, type Snapshot,
} from "./rules";

/**
 * 저장한 뒤에는 최신 상태를 반환합니다. 실제 앱에서는 보고 있는 기간과 팀의 데이터만 조회하고,
 * now는 근무지의 시간대로 적은 서버 시각을 보내세요.
 */
export function createAttendanceApi(empty: boolean) {
  const opened = now();
  let state = empty ? { shifts: [], attendance: [], leaves: [] } as Omit<Snapshot, "now" | "people">
    : createData(opened.slice(0, 10), minutesOf(opened.slice(11)));
  let sequence = state.leaves.length;
  const snapshot = (): Snapshot => ({ now: now(), people, ...state });
  /** 화면의 검사를 지나쳐도 서버가 다시 확인합니다. */
  const reject = (issues: Issues) => {
    const [issue] = Object.entries(issues);
    if (issue) throw new Rejection(issue[1], issue[0]);
  };
  const others = (person: string, date: string) => (item: { person: string; date: string }) => item.person !== person || item.date !== date;

  return {
    load: (signal: AbortSignal) => respond("read", snapshot, signal),

    /** date는 근무를 시작한 날입니다. 고치기 전 값과 사유를 함께 남깁니다. */
    saveRecord: (date: string, input: RecordInput) => respond("write", () => {
      const data = snapshot();
      reject(checkRecord(data, date, input));
      const record = attendanceOf(data, input.person, date);
      const before = record ? { start: record.start, end: record.end, rest: record.rest } : null;
      const saved = {
        ...entryOf(data, date, input)!, person: input.person, date,
        edits: [...(record?.edits ?? []), { at: data.now, reason: input.reason.trim(), before }],
      };
      state = { ...state, attendance: [...state.attendance.filter(others(input.person, date)), saved] };
      return snapshot();
    }),

    removeRecord: (person: string, date: string) => respond("write", () => {
      state = { ...state, attendance: state.attendance.filter(others(person, date)) };
      return snapshot();
    }),

    /** date부터 input.until까지 같은 근무를 배정합니다. 휴무를 고르면 배정을 지웁니다. */
    assign: (person: string, date: string, input: ShiftInput) => respond("write", () => {
      reject(checkShift(snapshot(), person, date, input));
      const dates = datesOf(date, input.until!), times = timesOf(input);
      state = {
        ...state,
        shifts: [
          ...state.shifts.filter((item) => item.person !== person || !dates.includes(item.date)),
          ...(times ? dates.map((item) => ({ person, date: item, start: times.start, end: times.end, rest: times.rest })) : []),
        ],
      };
      return snapshot();
    }),

    /** id가 없으면 새 휴가입니다. */
    saveLeave: (id: string | null, input: LeaveInput) => respond("write", () => {
      if (id && !state.leaves.some((leave) => leave.id === id)) throw new Rejection("이미 취소된 휴가입니다.");
      reject(checkLeave(snapshot(), id, input));
      const { person, type, reason } = input, from = input.from!;
      const leave = { id: id ?? `L-${(sequence += 1)}`, person, type, from, to: isHalf(type) ? from : input.to!, reason: reason.trim() };
      state = { ...state, leaves: [...state.leaves.filter((item) => item.id !== leave.id), leave] };
      return snapshot();
    }),

    /** 휴가를 취소하면 그 기간의 근무가 다시 나타납니다. */
    removeLeave: (id: string) => respond("write", () => {
      state = { ...state, leaves: state.leaves.filter((leave) => leave.id !== id) };
      return snapshot();
    }),
  };
}

export type AttendanceApi = ReturnType<typeof createAttendanceApi>;
