import { actions, type ActionId, type Actor, type AuditLog, type Change, type TargetType } from "./data";

/** 날짜가 비어 있으면 그쪽 끝을 제한하지 않습니다. */
export type Conditions = { from: string; to: string; actor: Actor | "all"; action: ActionId | "all"; type: TargetType | "all" };
export const rangeError = ({ from, to }: Conditions) => (from && to && from > to ? "종료일은 시작일과 같거나 그 뒤여야 합니다." : "");
export const matches = (log: AuditLog, { from, to, actor, action, type }: Conditions) =>
  (!from || log.at.slice(0, 10) >= from) && (!to || log.at.slice(0, 10) <= to)
  && (actor === "all" || log.actor === actor) && (action === "all" || log.action === action) && (type === "all" || log.target.type === type);

export const kindOf = ({ before, after }: Change) => (before === null ? "새로 생김" : after === null ? "지움" : "바뀜");
/** 비어 있는 값도 빈칸으로 두지 않고 글로 적습니다. */
export const valueText = (value: string | null) => value ?? "값 없음";

export function summaryOf({ action, changes }: AuditLog) {
  if (action !== "update") return `${changes.length}개 항목 ${actions[action]}`;
  const [first] = changes;
  return `${first.label} ${valueText(first.before)} → ${valueText(first.after)}${changes.length > 1 ? ` 외 ${changes.length - 1}개` : ""}`;
}

/** 처음 기록부터 id까지 차례로 적용해 그 시점의 값을 구합니다. history는 오래된 순서입니다. */
function valuesAt(history: readonly AuditLog[], id: string) {
  const values = new Map<string, { label: string; value: string | null }>();
  for (const log of history) {
    for (const { field, label, after } of log.changes) values.set(field, { label, value: after });
    if (log.id === id) break;
  }
  return values;
}

/** 두 시점에서 값이 다른 항목입니다. 사이에 바뀌었다가 되돌아온 값은 나오지 않습니다. */
export function differencesBetween(history: readonly AuditLog[], earlier: string, later: string): Change[] {
  const before = valuesAt(history, earlier), after = valuesAt(history, later);
  return [...new Map([...before, ...after])].map(([field, { label }]) => ({ field, label, before: before.get(field)?.value ?? null, after: after.get(field)?.value ?? null }))
    .filter((change) => change.before !== change.after);
}
