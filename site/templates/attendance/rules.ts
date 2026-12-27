import { addDays, clockOf, datesOf, day, daysBetween, dayLabel, durationLabel, from, minutesOf, rangeLabel, shortDate, spanLabel, timeLabel } from "./dates";
import { isHalf, leaveTypes, presets, type Attendance, type Entry, type Leave, type LeaveType, type Person, type Preset, type Shift } from "./data";

/** 회사와 근로 형태에 맞게 바꾸는 기준입니다. 분 단위입니다. */
export const policy = {
  /** 앞 근무가 끝나고 다음 근무를 시작할 때까지 쉬는 시간입니다. */
  minimumRest: 11 * 60,
  weeklyLimit: 52 * 60,
  longestWork: 16 * 60,
  /** 근무가 끝나고 이만큼 지나도 퇴근 기록이 없으면 확인할 기록으로 봅니다. */
  checkoutGrace: 4 * 60,
};

/** 서버가 보내는 전체 상태입니다. now는 서버의 현재 시각이며, 화면의 시계 대신 이 값으로 판단합니다. */
export type Snapshot = { now: string; people: Person[]; shifts: Shift[]; attendance: Attendance[]; leaves: Leave[] };
export type Issues = Record<string, string>;

export const todayOf = (data: Snapshot) => data.now.slice(0, 10);
/** date 0시부터 지금까지 지난 분입니다. */
const elapsed = (data: Snapshot, date: string) => from(date, todayOf(data), minutesOf(data.now.slice(11)));
export const personOf = (data: Snapshot, id: string) => data.people.find((person) => person.id === id)!;
export const shiftOf = (data: Snapshot, person: string, date: string) => data.shifts.find((item) => item.person === person && item.date === date);
export const attendanceOf = (data: Snapshot, person: string, date: string) => data.attendance.find((item) => item.person === person && item.date === date);
export const leaveOf = (data: Snapshot, person: string, date: string) =>
  data.leaves.find((item) => item.person === person && item.from <= date && date <= item.to);
export const paid = ({ start, end, rest }: Pick<Shift, "start" | "end" | "rest">) => end - start - rest;

export function presetOf(shift: Shift): Preset | "custom" {
  const found = (Object.keys(presets) as Preset[]).find((key) => presets[key].start === shift.start && presets[key].end === shift.end && presets[key].rest === shift.rest);
  return found ?? "custom";
}
export const shiftName = (shift: Shift) => {
  const preset = presetOf(shift);
  return preset === "custom" ? "직접 입력" : presets[preset].label;
};

/** 휴가를 뺀 실제 근무 예정 시간입니다. 반차는 휴게를 뺀 근무 시간의 절반을 쉽니다. */
export function planOf(data: Snapshot, person: string, date: string): Entry & { end: number } | null {
  const shift = shiftOf(data, person, date), leave = leaveOf(data, person, date);
  if (!shift || (leave && !isHalf(leave.type))) return null;
  const { start, end, rest } = shift, half = Math.round(paid(shift) / 2);
  if (leave?.type === "first-half") return { start: end - half, end, rest: 0 };
  if (leave?.type === "second-half") return { start, end: start + half, rest: 0 };
  return { start, end, rest };
}

/** 22:00–06:00에 걸친 시간입니다. 전날 밤과 다음 날 밤까지 확인합니다. */
export const nightMinutes = (start: number, end: number) =>
  [-day, 0, day].reduce((sum, offset) => sum + Math.max(0, Math.min(end, offset + 1800) - Math.max(start, offset + 1320)), 0);

export const states = {
  off: { label: "휴무", color: "neutral" },
  leave: { label: "휴가", color: "neutral" },
  planned: { label: "출근 전", color: "neutral" },
  absent: { label: "출근 기록 없음", color: "danger" },
  working: { label: "근무 중", color: "info" },
  open: { label: "퇴근 기록 없음", color: "danger" },
  done: { label: "정상", color: "success" },
} as const;
export type State = keyof typeof states;

/** 한 사람의 하루를 출퇴근, 근무와 휴가를 합쳐 계산합니다. */
export function dayOf(data: Snapshot, person: string, date: string) {
  const plan = planOf(data, person, date), record = attendanceOf(data, person, date), passed = elapsed(data, date);
  const state: State = record
    ? record.end !== null ? "done" : passed > (plan?.end ?? record.start + policy.longestWork) + policy.checkoutGrace ? "open" : "working"
    : plan ? (passed <= plan.start ? "planned" : "absent") : leaveOf(data, person, date) && shiftOf(data, person, date) ? "leave" : "off";
  const worked = record && record.end !== null ? record.end - record.start - record.rest : 0;
  return {
    person, date, plan, record, state, worked,
    shift: shiftOf(data, person, date),
    leave: leaveOf(data, person, date),
    late: record && plan ? Math.max(0, record.start - plan.start) : 0,
    early: record && record.end !== null && plan ? Math.max(0, plan.end - record.end) : 0,
    extra: state === "done" ? Math.max(0, worked - (plan ? paid(plan) : 0)) : 0,
    night: record && record.end !== null ? nightMinutes(record.start, record.end) : 0,
  };
}
export type Day = ReturnType<typeof dayOf>;
export const needsCheck = (item: Day) => item.state === "absent" || item.state === "open";
/** 근무도 기록도 없는 날은 뺍니다. */
export const daysOn = (data: Snapshot, date: string) => data.people.map((person) => dayOf(data, person.id, date)).filter((item) => item.state !== "off");
/** 어느 날짜든 고칠 기록을 최근 날짜부터 모읍니다. */
export function openDays(data: Snapshot) {
  const keys = new Set([...data.shifts, ...data.attendance].filter((item) => item.date <= todayOf(data)).map((item) => `${item.date} ${item.person}`));
  return [...keys].sort().reverse().map((key) => dayOf(data, key.slice(11), key.slice(0, 10))).filter(needsCheck);
}

/** 근무가 배정된 날만 휴가로 셉니다. */
export function leaveDates(data: Snapshot, { person, from: first, to }: Pick<Leave, "person" | "from" | "to">) {
  return datesOf(first, to).filter((date) => shiftOf(data, person, date));
}
const weight = (type: LeaveType) => (isHalf(type) ? 0.5 : 1);
/** 기간 안에서 쓴 휴가 일수입니다. 기간 밖으로 이어진 휴가는 기간에 든 날만 셉니다. */
export const leaveDays = (data: Snapshot, person: string, first: string, last: string, only: "annual" | "sick") =>
  data.leaves.filter((leave) => leave.person === person && (leave.type === "sick") === (only === "sick"))
    .reduce((sum, leave) => sum + leaveDates(data, leave).filter((date) => first <= date && date <= last).length * weight(leave.type), 0);
/** 그해의 남은 연차입니다. 예정된 휴가도 이미 쓴 것으로 셉니다. */
export const remaining = (data: Snapshot, person: string, year: string) =>
  personOf(data, person).allowance - leaveDays(data, person, `${year}-01-01`, `${year}-12-31`, "annual");

export function summaryOf(data: Snapshot, person: string, first: string, last: string) {
  const days = datesOf(first, last).map((date) => dayOf(data, person, date)).filter((item) => item.state !== "off");
  const total = (key: "worked" | "extra" | "night") => days.reduce((sum, item) => sum + item[key], 0);
  return {
    person: personOf(data, person), days,
    /** 퇴근까지 기록한 날입니다. */
    attended: days.filter((item) => item.state === "done").length,
    worked: total("worked"), extra: total("extra"), night: total("night"),
    late: days.filter((item) => item.late > 0).length,
    early: days.filter((item) => item.early > 0).length,
    open: days.filter(needsCheck).length,
    annual: leaveDays(data, person, first, last, "annual"),
    sick: leaveDays(data, person, first, last, "sick"),
    remaining: remaining(data, person, last.slice(0, 4)),
  };
}
export type Summary = ReturnType<typeof summaryOf>;

// 입력 검사는 화면과 예제 서버가 함께 씁니다. 반환한 이름의 입력 아래에 문구를 표시합니다.

/** 입력은 시각만 받습니다. 배정한 근무에 가까운 날짜를 골라 자정을 넘긴 출퇴근도 알맞은 날에 놓습니다. */
export type RecordInput = { person: string; start: string | null; end: string | null; rest: string | null; reason: string };
export function entryOf(data: Snapshot, date: string, input: RecordInput): Entry | null {
  if (!input.start) return null;
  const plan = planOf(data, input.person, date), start = minutesOf(input.start);
  // 자정 직전에 시작하는 근무에 늦으면 다음 날 출근하고, 자정에 시작하는 근무에는 전날 밤에 출근합니다.
  const near = plan && [start, start + day, start - day].find((value) => plan.start - 360 <= value && value < plan.end);
  const begin = near ?? start;
  let end = input.end === null ? null : minutesOf(input.end);
  // 퇴근은 출근한 뒤 처음 오는 그 시각입니다.
  while (end !== null && end <= begin) end += day;
  while (end !== null && end - begin > day) end -= day;
  return { start: begin, end, rest: Number(input.rest ?? 0) };
}
export function checkRecord(data: Snapshot, date: string, input: RecordInput): Issues {
  const entry = entryOf(data, date, input), issues: Issues = {};
  const { person } = input, passed = elapsed(data, date), leave = person ? leaveOf(data, person, date) : undefined;
  if (!person) issues.person = "직원을 골라주세요.";
  else if (leave && !isHalf(leave.type)) issues.person = `${leaveTypes[leave.type]}를 쓴 날입니다. 휴가를 먼저 취소하세요.`;
  if (!entry) issues.start = "출근 시각을 입력해주세요.";
  if (!input.reason.trim()) issues.reason = "사유를 입력해주세요.";
  if (!entry || !person) return issues;
  const plan = planOf(data, person, date);
  if (entry.start > passed) issues.start = "아직 오지 않은 시각입니다.";
  else if (plan && entry.start >= plan.end) issues.start = `배정한 근무가 끝나는 ${timeLabel(plan.end)}보다 늦습니다.`;
  if (entry.end === null) {
    if (passed > (plan?.end ?? entry.start + policy.longestWork) + policy.checkoutGrace) issues.end = "이미 끝난 근무입니다. 퇴근 시각을 입력해주세요.";
  } else if (entry.end > passed) issues.end = "아직 오지 않은 시각입니다.";
  else if (entry.end - entry.start > policy.longestWork) issues.end = `출근부터 ${durationLabel(entry.end - entry.start)}입니다. ${policy.longestWork / 60}시간 안의 시각을 입력해주세요.`;
  else if (entry.rest >= entry.end - entry.start) issues.rest = "휴게는 근무 시간보다 짧아야 합니다.";
  const overlapped = data.attendance.find((other) => {
    if (other.person !== person || other.date === date || Math.abs(daysBetween(date, other.date)) > 2) return false;
    const start = from(date, other.date, other.start), end = from(date, other.date, other.end ?? other.start);
    return entry.start < end && start < (entry.end ?? entry.start) || (entry.start === start);
  });
  if (overlapped) {
    const field = overlapped.date < date ? "start" : "end";
    issues[field] ??= `${shortDate(overlapped.date)} 근무 기록(${overlapped.end === null ? `${timeLabel(overlapped.start)} 출근` : spanLabel(overlapped.start, overlapped.end)})과 겹칩니다.`;
  }
  return issues;
}

export type ShiftInput = { preset: Preset | "custom" | "off"; start: string | null; end: string | null; rest: string | null; until: string | null };
export const longestAssignment = 14;
export function timesOf(input: ShiftInput): Pick<Shift, "start" | "end" | "rest"> | null {
  if (input.preset === "off") return null;
  if (input.preset !== "custom") return presets[input.preset];
  if (!input.start || !input.end) return null;
  const start = minutesOf(input.start), end = minutesOf(input.end);
  return { start, end: end > start ? end : end + day, rest: Number(input.rest ?? 0) };
}
/** date부터 until까지 하루라도 배정할 수 없으면 아무 날도 바꾸지 않습니다. */
export function checkShift(data: Snapshot, person: string, date: string, input: ShiftInput): Issues {
  const { preset, until } = input, times = timesOf(input), issues: Issues = {};
  if (preset === "custom") {
    if (!input.start) issues.start = "시작 시각을 입력해주세요.";
    if (!input.end) issues.end = "종료 시각을 입력해주세요.";
    if (times && times.end - times.start > policy.longestWork) issues.end = `근무가 ${durationLabel(times.end - times.start)}입니다. ${policy.longestWork / 60}시간 안으로 정해주세요.`;
    else if (times && times.rest >= times.end - times.start) issues.rest = "휴게는 근무 시간보다 짧아야 합니다.";
  }
  if (!until) issues.until = "마지막 날을 입력해주세요.";
  else if (until < date) issues.until = `마지막 날은 ${shortDate(date)}과 같거나 늦어야 합니다.`;
  else if (daysBetween(date, until) >= longestAssignment) issues.until = `한 번에 ${longestAssignment}일까지 배정할 수 있습니다.`;
  if (Object.keys(issues).length || !until) return issues;
  const dates = datesOf(date, until);
  const taken = dates.find((item) => leaveOf(data, person, item));
  if (taken) return { preset: `${dayLabel(taken)}은 휴가입니다. 휴가를 취소하거나 기간을 줄여주세요.` };
  if (!times) return {};
  const at = (item: string) => (dates.includes(item) ? times : shiftOf(data, person, item));
  for (const first of [addDays(date, -1), ...dates]) {
    const next = addDays(first, 1), before = at(first), after = at(next);
    if (!before || !after) continue;
    const rest = day + after.start - before.end;
    if (rest < 0) return { preset: `${shortDate(first)} 근무가 ${timeLabel(before.end)}에 끝나 ${shortDate(next)} 근무와 겹칩니다.` };
    if (rest < policy.minimumRest) return {
      preset: `${shortDate(first)} 근무가 끝나고 ${shortDate(next)} 근무까지 ${durationLabel(rest)}만 쉽니다. ${policy.minimumRest / 60}시간 이상 두세요.`,
    };
  }
  return {};
}
/** 한 주에 배정한 시간입니다. 하루를 통째로 쉬는 휴가와 반차 시간은 뺍니다. */
export const plannedMinutes = (data: Snapshot, person: string, dates: readonly string[]) =>
  dates.reduce((sum, date) => { const plan = planOf(data, person, date); return sum + (plan ? paid(plan) : 0); }, 0);

export type LeaveInput = { person: string; type: LeaveType; from: string | null; to: string | null; reason: string };
/** id는 고치고 있는 휴가입니다. 자신과 겹치거나 자신이 쓴 일수를 다시 세지 않습니다. */
export function checkLeave(source: Snapshot, id: string | null, input: LeaveInput): Issues {
  const { person, type } = input, first = input.from, last = isHalf(type) ? first : input.to, issues: Issues = {};
  const data = { ...source, leaves: source.leaves.filter((leave) => leave.id !== id) };
  if (!person) issues.person = "직원을 골라주세요.";
  if (!first) issues.from = isHalf(type) ? "날짜를 입력해주세요." : "시작일을 입력해주세요.";
  if (!last && !isHalf(type)) issues.to = "종료일을 입력해주세요.";
  if (first && last && last < first) issues.to = "종료일은 시작일과 같거나 늦어야 합니다.";
  else if (first && last && daysBetween(first, last) > 30) issues.to = "한 번에 31일까지 등록할 수 있습니다.";
  if (Object.keys(issues).length || !first || !last) return issues;
  const overlapped = data.leaves.find((leave) => leave.person === person && leave.from <= last && first <= leave.to);
  if (overlapped) return { from: `${rangeLabel(overlapped.from, overlapped.to)} ${leaveTypes[overlapped.type]}와 겹칩니다.` };
  const dates = leaveDates(data, { person, from: first, to: last });
  if (!dates.length) return { from: "배정된 근무가 없는 기간입니다. 근무표에서 먼저 배정하세요." };
  const recorded = !isHalf(type) && dates.find((date) => attendanceOf(data, person, date));
  if (recorded) return { from: `${shortDate(recorded)}에 출퇴근 기록이 있습니다. 반차를 고르거나 기록을 확인하세요.` };
  if (type !== "sick") for (const year of new Set(dates.map((date) => date.slice(0, 4)))) {
    const used = dates.filter((date) => date.startsWith(year)).length * weight(type), left = remaining(data, person, year);
    if (used > left) return { from: `${year}년 남은 연차는 ${left}일인데 ${used}일을 쓰려고 합니다.` };
  }
  return {};
}

export const recordInput = (record: Attendance | undefined, person: string, rest: number): RecordInput => ({
  person, start: record ? clockOf(record.start) : null, end: record && record.end !== null ? clockOf(record.end) : null, rest: String(record?.rest ?? rest), reason: "",
});
