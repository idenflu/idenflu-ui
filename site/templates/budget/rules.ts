import { won } from "../shared/format";
import type { Change, Expense, Unit } from "./data";

export type Budget = { units: Unit[]; expenses: Expense[]; changes: Change[] };

/** 표의 한 행입니다. children은 표시할 하위 조직이고, 금액은 표시하지 않는 하위 조직까지 더한 값입니다. */
export type Row = {
  id: string;
  name: string;
  budget: number;
  spent: number;
  left: number;
  /** 예산이 0원이면 나눌 수 없으므로 null입니다. */
  rate: number | null;
  /** 하위 조직에 나눠 주고 남은 금액입니다. 하위 조직이 없으면 null입니다. */
  free: number | null;
  children: Row[];
};
export type Filter = "all" | "near" | "none";
/** 집행률이 이 값 이상이면 한도에 가까운 조직으로 표시합니다. */
export const nearRate = 85;

const sum = (items: readonly number[]) => items.reduce((total, value) => total + value, 0);
export const childrenOf = (units: readonly Unit[], id: string | null) => units.filter((unit) => unit.parent === id);
export const unitOf = (units: readonly Unit[], id: string) => units.find((unit) => unit.id === id)!;

/** 최상위부터 이 조직까지의 이름입니다. */
export function pathOf(units: readonly Unit[], id: string): string[] {
  const { name, parent } = unitOf(units, id);
  return parent === null ? [name] : [...pathOf(units, parent), name];
}

/** 집행 한 건은 등록한 팀에서 한 번만 세고, 상위 조직은 하위 조직의 합계를 더합니다. */
export function rowOf({ units, expenses }: Pick<Budget, "units" | "expenses">, id: string): Row {
  const { name, budget } = unitOf(units, id);
  const children = childrenOf(units, id).map((unit) => rowOf({ units, expenses }, unit.id));
  const spent = sum(expenses.filter((expense) => expense.unit === id).map(({ amount }) => amount)) + sum(children.map((row) => row.spent));
  return {
    id, name, budget, spent, left: budget - spent, rate: budget === 0 ? null : (spent / budget) * 100,
    free: children.length ? budget - sum(children.map((row) => row.budget)) : null, children,
  };
}

const matches = (row: Row, filter: Filter) => filter === "all" || (filter === "none" ? row.budget === 0 : row.rate !== null && row.rate >= nearRate);
/** 조건에 맞는 팀과 그 상위 조직만 남깁니다. 합계는 rowOf가 이미 구했으므로 숨긴 팀이 있어도 바뀌지 않습니다. */
export function filterRows(rows: readonly Row[], filter: Filter): Row[] {
  if (filter === "all") return [...rows];
  return rows.flatMap((row) => {
    const children = filterRows(row.children, filter);
    return children.length || (!row.children.length && matches(row, filter)) ? [{ ...row, children }] : [];
  });
}
export const teamsOf = (row: Row): Row[] => (row.children.length ? row.children.flatMap(teamsOf) : [row]);
export const parentsOf = (rows: readonly Row[]): string[] => rows.flatMap((row) => (row.children.length ? [row.id, ...parentsOf(row.children)] : []));

export const rateText = (row: Pick<Row, "rate" | "spent">) => (row.rate === null ? (row.spent ? "예산 없이 집행" : "예산 없음") : `${row.rate.toFixed(1)}%`);
export const leftText = (left: number) => (left < 0 ? `${won(-left)} 초과` : won(left));

/**
 * 하위 조직에 나눈 금액을 검사합니다. 이 예제의 기준은 두 가지입니다.
 * - 하위 조직의 합계가 상위 한도를 넘으면 저장하지 않습니다. 금액을 늘린 조직마다 얼마까지 줄이면 되는지 알립니다.
 * - 이미 집행했거나 더 아래에 나눠 준 금액보다 적게 줄일 수 없습니다.
 */
export function checkAllocation(budget: Budget, parent: string, values: Record<string, number | null>) {
  const limit = unitOf(budget.units, parent).budget;
  const rows = childrenOf(budget.units, parent).map((unit) => rowOf(budget, unit.id));
  const total = sum(rows.map((row) => values[row.id] ?? 0));
  const over = Math.max(0, total - limit);
  const issues: Record<string, string> = {};
  for (const row of rows) {
    const value = values[row.id];
    const used = row.free === null ? row.spent : row.budget - row.free;
    if (value === null || value === undefined) issues[row.id] = "금액을 입력해주세요. 배정하지 않으려면 0원을 입력합니다.";
    else if (value < used) issues[row.id] = `${row.free === null ? "이미 집행한" : "하위 팀에 나눠 준"} ${won(used)}보다 적게 배정할 수 없습니다.`;
    else if (over && value > row.budget) {
      const most = value - over;
      issues[row.id] = most >= Math.max(used, 0) ? `다른 조직을 그대로 두면 ${won(most)}까지 배정할 수 있습니다.` : "이 조직만 줄여서는 한도를 맞출 수 없습니다. 다른 조직도 줄여주세요.";
    }
  }
  return { limit, total, over, left: limit - total, issues };
}
