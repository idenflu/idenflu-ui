import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { branches, createDays, popularItems, tasks as sampleTasks, type Day, type Task } from "./data";

export type Totals = { amount: number; orders: number; canceled: number };
export type Point = { key: string; label: string; detail: string; amount: number; previous: number };
export type BranchResult = Totals & { id: string; name: string; previousAmount: number; target: number };
export type Summary = {
  total: Totals;
  previous: Totals;
  points: Point[];
  branches: BranchResult[];
};
export type BranchDetail = {
  name: string;
  manager: string;
  phone: string;
  weekdays: { day: string; orders: number }[];
  popular: { name: string; count: number }[];
};

const sum = (days: readonly Day[]): Totals => days.reduce((total, day) => ({
  amount: total.amount + day.amount, orders: total.orders + day.orders, canceled: total.canceled + day.canceled,
}), { amount: 0, orders: 0, canceled: 0 });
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
  let tasks: Task[] = empty ? [] : structuredClone(sampleTasks);

  return {
    /** branch가 "all"이면 모든 매장을 합칩니다. */
    summary: (length: number, branch: string, signal: AbortSignal) => respond("read", (): Summary => {
      const current = dates.slice(-length), before = dates.slice(-length * 2, -length);
      const pick = (range: readonly string[], id = branch) =>
        days.filter((day) => range.includes(day.date) && (id === "all" || day.branch === id));
      // 12주는 하루가 아니라 한 주를 점 하나로 표시합니다.
      const step = length > 28 ? 7 : 1;
      const points: Point[] = [];
      for (let index = 0; index < current.length; index += step) {
        const range = current.slice(index, index + step);
        const label = short(range[0]);
        points.push({
          key: range[0], label, detail: step === 1 ? `${weekdays[weekdayOf(range[0])]}요일` : `${label}–${short(range[range.length - 1])}`,
          amount: sum(pick(range)).amount, previous: sum(pick(before.slice(index, index + step))).amount,
        });
      }
      return {
        total: sum(pick(current)),
        previous: sum(pick(before)),
        points: pick(current).length ? points : [],
        branches: branches.filter((item) => item.opened && !empty && (branch === "all" || item.id === branch)).map((item) => ({
          id: item.id, name: item.name, target: item.dailyTarget * length,
          previousAmount: sum(pick(before, item.id)).amount, ...sum(pick(current, item.id)),
        })),
      };
    }, signal),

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
