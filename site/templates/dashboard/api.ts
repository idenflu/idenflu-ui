import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { branches, createDays, popularItems, tasks as sampleTasks, type Day, type Task } from "./data";
import { sum, type Totals } from "./rules";

export type Point = { key: string; label: string; detail: string; amount: number; previous: number };
export type BranchResult = Totals & { id: string; name: string; previous: Totals; target: number };
export type Summary = {
  total: Totals;
  previous: Totals;
  points: Point[];
  branches: BranchResult[];
};
/** 지표를 계산한 일별 내역입니다. 내역이 없어도 조회한 기간은 알려 줍니다. */
export type Records = Record<"current" | "previous", { from: string; to: string; rows: Day[] }>;
export type BranchDetail = {
  name: string;
  manager: string;
  phone: string;
  weekdays: { day: string; orders: number }[];
  popular: { name: string; count: number }[];
};

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
const short = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`;

/**
 * 화면이 사용하는 요청 목록입니다. 실제 앱에서는 함수마다 respond 대신 fetch를 호출하고 같은 형태의
 * 값을 반환하세요. 기간 합계와 이전 기간 비교는 보통 서버가 계산합니다.
 */
export function createDashboardApi(empty: boolean) {
  const days = empty ? [] : createDays();
  const dates = [...new Set(days.map((day) => day.date))].sort();
  const pick = (range: readonly string[], branch: string) =>
    days.filter((day) => range.includes(day.date) && (branch === "all" || day.branch === branch));
  let recordsFail = false;
  let tasks: Task[] = empty ? [] : structuredClone(sampleTasks);

  return {
    /** branch가 "all"이면 모든 매장을 합칩니다. */
    summary: (length: number, branch: string, signal: AbortSignal) => respond("read", (): Summary => {
      const current = dates.slice(-length), before = dates.slice(-length * 2, -length);
      // 12주는 하루가 아니라 한 주를 점 하나로 표시합니다.
      const step = length > 28 ? 7 : 1;
      const points: Point[] = [];
      for (let index = 0; index < current.length; index += step) {
        const range = current.slice(index, index + step);
        const label = short(range[0]);
        points.push({
          key: range[0], label, detail: step === 1 ? `${weekdays[weekdayOf(range[0])]}요일` : `${label}–${short(range[range.length - 1])}`,
          amount: sum(pick(range, branch)).amount, previous: sum(pick(before.slice(index, index + step), branch)).amount,
        });
      }
      return {
        total: sum(pick(current, branch)),
        previous: sum(pick(before, branch)),
        points: pick(current, branch).length ? points : [],
        branches: branches.filter((item) => item.opened && !empty && (branch === "all" || item.id === branch)).map((item) => {
          const totals = sum(pick(current, item.id));
          // 새로 연 매장은 집계한 날의 목표만 더합니다.
          return { ...totals, id: item.id, name: item.name, target: item.dailyTarget * totals.records, previous: sum(pick(before, item.id)) };
        }),
      };
    }, signal),

    /** 지표를 만든 원본 내역입니다. summary와 같은 기간과 매장으로 조회합니다. */
    records: (length: number, branch: string, signal: AbortSignal) => respond("read", (): Records => {
      if (recordsFail) {
        recordsFail = false;
        throw new Error("연결 실패");
      }
      const of = (range: readonly string[]) => ({ from: range[0], to: range[range.length - 1], rows: pick(range, branch) });
      return { current: of(dates.slice(-length)), previous: of(dates.slice(-length * 2, -length)) };
    }, signal),

    /** 지표 상세의 다음 조회 한 번을 실패로 만듭니다. ‘예제 상황’에서만 쓰므로 실제 앱에서는 지웁니다. */
    failRecords: () => { recordsFail = true; },

    branch: (id: string, length: number, signal: AbortSignal) => respond("read", (): BranchDetail => {
      const branch = branches.find((item) => item.id === id);
      if (!branch) throw new Rejection("매장을 찾을 수 없습니다.");
      const range = dates.slice(-length);
      const found = days.filter((day) => day.branch === id && range.includes(day.date));
      return {
        name: branch.name, manager: branch.manager, phone: branch.phone, popular: popularItems[id] ?? [],
        weekdays: [1, 2, 3, 4, 5, 6, 0].map((index) => {
          const same = found.filter((item) => weekdayOf(item.date) === index);
          return { day: weekdays[index], orders: same.length ? Math.round(sum(same).orders / same.length) : 0 };
        }),
      };
    }, signal),

    tasks: (signal: AbortSignal) => respond("read", () => tasks, signal),

    /** 처리한 뒤의 전체 목록을 반환합니다. */
    decide: (id: string, state: "approved" | "rejected", reason?: string) => respond("write", () => {
      const task = tasks.find((item) => item.id === id);
      if (!task || task.state !== "waiting") throw new Rejection("이미 처리된 요청입니다. 목록을 새로고침하세요.");
      tasks = tasks.map((item) => (item.id === id ? { ...item, state, reason, decidedAt: now() } : item));
      return tasks;
    }),
  };
}

export type DashboardApi = ReturnType<typeof createDashboardApi>;
