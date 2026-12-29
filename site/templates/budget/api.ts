import { now, won } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import * as sample from "./data";
import { currentUser, year } from "./data";
import { checkAllocation, childrenOf, rowOf, type Budget } from "./rules";

/** request는 입력을 시작할 때 정한 번호입니다. 응답을 받지 못해 다시 보내도 서버가 한 번만 반영합니다. */
export type ExpenseInput = { request: string; unit: string; amount: number; note: string; date: string };

export function createBudgetApi(empty: boolean) {
  let budget: Budget = empty ? { units: [], expenses: [], changes: [] } : structuredClone({ units: sample.units, expenses: sample.expenses, changes: sample.changes });
  const handled = new Set<string>();
  let sequence = budget.changes.length;
  const nextId = (prefix: string) => `${prefix}-${(sequence += 1)}`;

  return {
    load: (signal: AbortSignal) => respond("read", () => budget, signal),

    /** 하위 조직의 금액을 한꺼번에 바꿉니다. 하나라도 기준에 맞지 않으면 아무것도 바꾸지 않습니다. */
    allocate: (parent: string, values: Record<string, number>, note: string) => respond("write", () => {
      const { over, issues } = checkAllocation(budget, parent, values);
      if (over) throw new Rejection(`상위 한도를 ${won(over)} 넘었습니다.`);
      if (Object.keys(issues).length) throw new Rejection("배정할 수 없는 금액이 있습니다. 최신 집행액을 확인하세요.");
      const changed = childrenOf(budget.units, parent).filter((unit) => values[unit.id] !== unit.budget);
      const at = now();
      budget = {
        ...budget,
        units: budget.units.map((unit) => (changed.includes(unit) ? { ...unit, budget: values[unit.id] } : unit)),
        changes: [...changed.map((unit) => ({ id: nextId("H"), kind: "allocate" as const, unit: unit.id, before: unit.budget, after: values[unit.id], note: note.trim(), by: currentUser, at })), ...budget.changes],
      };
      return budget;
    }),

    spend: ({ request, unit, amount, note, date }: ExpenseInput) => respond("write", () => {
      if (handled.has(request)) return budget;
      if (childrenOf(budget.units, unit).length) throw new Rejection("집행은 팀에만 등록할 수 있습니다.");
      const { left } = rowOf(budget, unit);
      if (!Number.isInteger(amount) || amount <= 0) throw new Rejection("집행 금액을 1원 이상 입력해주세요.", "amount");
      if (amount > left) throw new Rejection(`남은 예산 ${won(left)}보다 많이 집행할 수 없습니다.`, "amount");
      if (!date.startsWith(year)) throw new Rejection(`${year}년 날짜를 골라주세요.`, "date");
      if (!note.trim()) throw new Rejection("집행 내용을 입력해주세요.", "note");
      handled.add(request);
      budget = {
        ...budget,
        expenses: [{ id: nextId("E"), unit, amount, note: note.trim(), date }, ...budget.expenses],
        changes: [{ id: nextId("H"), kind: "spend", unit, amount, note: note.trim(), by: currentUser, at: now() }, ...budget.changes],
      };
      return budget;
    }),
  };
}

export type BudgetApi = ReturnType<typeof createBudgetApi>;
