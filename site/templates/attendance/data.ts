import { addDays, datesOf, weekOf, weekdayOf } from "./dates";

export type Person = {
  id: string;
  name: string;
  team: string;
  /** 해마다 쓸 수 있는 연차 일수입니다. */
  allowance: number;
};
/** 시각은 근무일 0시부터 센 분입니다. 자정을 넘기면 end가 1440보다 큽니다. */
export type Shift = { person: string; date: string; start: number; end: number; rest: number };
export type Entry = { start: number; end: number | null; rest: number };
/** 근무를 시작한 날에 넣습니다. 퇴근하기 전에는 end가 null입니다. */
export type Attendance = Entry & {
  person: string;
  date: string;
  /** 고치기 전 값과 사유를 남깁니다. 새로 추가한 기록은 before가 null입니다. */
  edits: { at: string; reason: string; before: Entry | null }[];
};
export type LeaveType = "annual" | "first-half" | "second-half" | "sick";
export type Leave = { id: string; person: string; type: LeaveType; from: string; to: string; reason: string };

export const people: Person[] = [
  { id: "p1", name: "김서연", team: "생산 1팀", allowance: 15 },
  { id: "p2", name: "박하은", team: "생산 1팀", allowance: 16 },
  { id: "p3", name: "최준서", team: "생산 1팀", allowance: 15 },
  { id: "p4", name: "정유진", team: "설비팀", allowance: 17 },
  { id: "p5", name: "이도윤", team: "설비팀", allowance: 15 },
  { id: "p6", name: "한지우", team: "포장팀", allowance: 15 },
  { id: "p7", name: "오시우", team: "포장팀", allowance: 15 },
  { id: "p8", name: "윤채원", team: "포장팀", allowance: 2 },
];

export const presets = {
  day: { label: "주간", start: 540, end: 1080, rest: 60 },
  evening: { label: "오후", start: 840, end: 1380, rest: 60 },
  night: { label: "야간", start: 1320, end: 1860, rest: 60 },
} as const;
export type Preset = keyof typeof presets;

export const leaveTypes: Record<LeaveType, string> = {
  annual: "연차", "first-half": "반차(근무 앞 절반)", "second-half": "반차(근무 뒤 절반)", sick: "병가",
};
export const isHalf = (type: LeaveType) => type === "first-half" || type === "second-half";

/** 언제 열어도 이번 주가 비지 않도록 now(YYYY-MM-DD HH:MM)를 기준으로 만듭니다. */
export function createData(today: string, minutes: number) {
  const monday = weekOf(today)[0];
  const shifts: Shift[] = [];
  for (const date of datesOf(addDays(monday, -35), addDays(monday, 20))) {
    const weekend = [0, 6].includes(weekdayOf(date));
    const oddWeek = Math.floor(Date.parse(`${weekOf(date)[0]}T00:00:00Z`) / 604_800_000) % 2 !== 0;
    for (const { id } of people) {
      // 설비팀은 오후와 야간을 한 주씩 번갈아 맡고, 오시우는 수요일부터 일요일까지 일합니다.
      const turning = id === "p4" || id === "p5";
      if (id === "p7" ? [1, 2].includes(weekdayOf(date)) : weekend) continue;
      const { start, end, rest } = presets[!turning ? "day" : (id === "p4") === oddWeek ? "night" : "evening"];
      shifts.push({ person: id, date, start, end, rest });
    }
  }

  const past = (person: string) => shifts.filter((shift) => shift.person === person && shift.date < today).reverse();
  const coming = (person: string) => shifts.filter((shift) => shift.person === person && shift.date > today);
  const sick = past("p2")[3].date, half = coming("p6")[0].date, annual = coming("p1").slice(0, 2);
  const leaves: Leave[] = [
    { id: "L-1", person: "p2", type: "sick", from: sick, to: sick, reason: "진료" },
    { id: "L-2", person: "p6", type: "second-half", from: half, to: half, reason: "" },
    { id: "L-3", person: "p1", type: "annual", from: annual[0].date, to: annual[1].date, reason: "가족 행사" },
  ];

  const attendance: Attendance[] = [];
  for (const [index, { id }] of people.entries()) {
    let order = 0;
    for (const shift of [...past(id)]) {
      if (leaves.some((leave) => leave.person === id && leave.from <= shift.date && shift.date <= leave.to)) continue;
      const elapsed = Math.round((Date.parse(today) - Date.parse(shift.date)) / 60_000) + minutes;
      // 끝난 근무부터 거꾸로 세어, 고칠 기록이 늘 최근 날짜에 있게 합니다.
      if (elapsed > shift.end + 300) order += 1;
      const example = `${id}-${order}`;
      if (example === "p3-1") continue;
      const start = shift.start + (example === "p8-2" ? 24 : -((index * 5 + order * 3) % 13));
      const end = shift.end + (example === "p6-3" ? -80 : example === "p1-4" ? 125 : (index * 3 + order * 7) % 11);
      attendance.push({ person: id, date: shift.date, start, end: example === "p5-1" || end > elapsed ? null : end, rest: shift.rest, edits: [] });
    }
    const shift = shifts.find((item) => item.person === id && item.date === today);
    if (!shift) continue;
    const start = shift.start - 2 - index, end = shift.end + index;
    if (start <= minutes) attendance.push({ person: id, date: today, start, end: end <= minutes ? end : null, rest: shift.rest, edits: [] });
  }
  return { shifts, leaves, attendance };
}
