import { number } from "../shared/format";
import { assignees, statuses, topics } from "./data";

type Option = { value: string; label: string };
type Field = { label: string } & (
  | { type: "text" | "date" }
  | { type: "choice"; options: readonly Option[] }
  | { type: "number"; unit: string }
);
export type FieldId = "status" | "topic" | "assignee" | "receivedOn" | "amount" | "reopened" | "title" | "customer";
export type OperatorId = "contains" | "excludes" | "equals" | "in" | "notIn" | "gte" | "lte" | "eq" | "between" | "on" | "from" | "until" | "recent";

/** 검색할 항목입니다. 여기에 더하면 화면의 선택 목록, 입력과 문구에 함께 나타납니다. */
export const fields: Record<FieldId, Field> = {
  status: { label: "상태", type: "choice", options: statuses },
  topic: { label: "분류", type: "choice", options: topics },
  assignee: { label: "담당자", type: "choice", options: assignees },
  receivedOn: { label: "접수일", type: "date" },
  amount: { label: "주문 금액", type: "number", unit: "원" },
  reopened: { label: "재문의", type: "number", unit: "회" },
  title: { label: "제목", type: "text" },
  customer: { label: "고객", type: "text" },
};
export const fieldIds = Object.keys(fields) as FieldId[];

const operators: Record<Field["type"], { value: OperatorId; label: string }[]> = {
  text: [{ value: "contains", label: "포함" }, { value: "excludes", label: "제외" }, { value: "equals", label: "일치" }],
  choice: [{ value: "in", label: "해당" }, { value: "notIn", label: "제외" }],
  number: [{ value: "gte", label: "이상" }, { value: "lte", label: "이하" }, { value: "eq", label: "같음" }, { value: "between", label: "범위" }],
  date: [{ value: "from", label: "부터" }, { value: "until", label: "까지" }, { value: "on", label: "당일" }, { value: "between", label: "기간" }, { value: "recent", label: "최근" }],
};
export const operatorsOf = (field: FieldId) => operators[fields[field].type];

/**
 * 값은 모두 문자열로 보관해 그대로 저장하거나 서버에 보냅니다. 범위와 기간은 [시작, 끝],
 * 목록에서 고른 값은 고른 순서대로, 나머지는 첫 칸만 사용합니다.
 */
export type Condition = { key: string; field: FieldId; operator: OperatorId; values: string[] };
export type Match = "all" | "any";
export type Group = { key: string; match: Match; conditions: Condition[] };
/** 그룹 안의 조건과 그룹끼리 각각 AND나 OR로 묶습니다. 빈 그룹은 두지 않습니다. */
export type Query = { match: Match; groups: Group[] };
export const matches: Record<Match, string> = { all: "모두 (AND)", any: "하나라도 (OR)" };
export const joiners: Record<Match, string> = { all: "그리고", any: "또는" };
export const noConditions: Query = { match: "any", groups: [] };
export const conditionsOf = (query: Query) => query.groups.flatMap((group) => group.conditions);

let sequence = 0;
const createKey = () => `${Date.now().toString(36)}-${(sequence += 1)}`;

/** 그룹의 조건을 바꿉니다. 조건이 모두 없어진 그룹은 함께 없앱니다. */
export const withConditions = (query: Query, groupKey: string, change: (conditions: Condition[]) => Condition[]): Query => ({
  ...query,
  groups: query.groups.map((group) => (group.key === groupKey ? { ...group, conditions: change(group.conditions) } : group)).filter((group) => group.conditions.length),
});
const mapConditions = (query: Query, change: (condition: Condition) => Condition): Query =>
  ({ ...query, groups: query.groups.map((group) => ({ ...group, conditions: group.conditions.map(change) })) });

export const createGroup = (condition: Condition): Group => ({ key: createKey(), match: "all", conditions: [condition] });
/** 아직 쓰지 않은 항목을 먼저 골라 둡니다. */
export function createCondition(used: readonly Condition[]): Condition {
  const field = fieldIds.find((id) => used.every((condition) => condition.field !== id)) ?? "title";
  return { key: createKey(), field, operator: operatorsOf(field)[0].value, values: [] };
}

/** 저장한 조건을 불러올 때 새 입력으로 그려, 앞서 잘못 입력한 글자가 남지 않게 합니다. */
export const copyOf = (query: Query): Query => mapConditions(query, (condition) => ({ ...condition, key: createKey() }));

export function withField(condition: Condition, field: FieldId): Condition {
  // 제목과 고객처럼 둘 다 글자를 찾는 항목이면 입력한 값을 이어서 씁니다.
  if (fields[condition.field].type === "text" && fields[field].type === "text") return { ...condition, field };
  return { ...condition, field, operator: operatorsOf(field)[0].value, values: [] };
}

export function withOperator(condition: Condition, operator: OperatorId): Condition {
  // '최근'은 일수를, 다른 비교는 날짜를 받으므로 값을 옮기지 않습니다.
  if (operator === "recent" || condition.operator === "recent") return { ...condition, operator, values: [] };
  const single = condition.operator === "between" && operator !== "between";
  return { ...condition, operator, values: single ? condition.values.slice(0, 1) : condition.values };
}

const trimmed = (condition: Condition): Condition => ({ ...condition, values: condition.values.map((value) => value.trim()) });
export const trimQuery = (query: Query): Query => mapConditions(query, trimmed);

/** 입력마다 필요한 오류 문구입니다. 범위는 두 칸을 따로 확인합니다. 문제가 없으면 null입니다. */
export type Issue = { first?: string; second?: string };
export function issueOf(condition: Condition): Issue | null {
  const { type } = fields[condition.field];
  const [first = "", second = ""] = trimmed(condition).values;
  if (type === "choice") return condition.values.length ? null : { first: "값을 하나 이상 골라주세요." };
  if (type === "text") return first ? null : { first: "찾을 말을 입력해주세요." };
  if (condition.operator !== "between") {
    if (first) return null;
    return { first: condition.operator === "recent" ? "일수를 입력해주세요." : type === "date" ? "날짜를 입력해주세요." : "숫자를 입력해주세요." };
  }
  if (type === "date") {
    if (!first || !second) return { first: "시작일과 종료일을 모두 입력해주세요." };
    return first <= second ? null : { first: "종료일은 시작일과 같거나 늦어야 합니다." };
  }
  if (!first || !second) return { first: first ? undefined : "최솟값을 입력해주세요.", second: second ? undefined : "최댓값을 입력해주세요." };
  return Number(first) <= Number(second) ? null : { second: "최솟값보다 크거나 같아야 합니다." };
}

/** 적용한 조건과 저장한 조건을 글로 풀어 씁니다. */
export function describe(condition: Condition): string {
  const field = fields[condition.field];
  const { operator, values } = condition;
  const [first = "", second = ""] = values;
  const text = () => {
    if (field.type === "choice") {
      const labels = values.map((value) => field.options.find((option) => option.value === value)?.label ?? value).join(", ");
      return operator === "notIn" ? `${labels} 제외` : labels;
    }
    if (field.type === "text") return `‘${first}’${operator === "contains" ? " 포함" : operator === "excludes" ? " 제외" : " 일치"}`;
    if (operator === "recent") return `최근 ${first}일`;
    const amount = (value: string) => (field.type === "number" ? `${number(Number(value))}${field.unit}` : value);
    if (operator === "between") return `${amount(first)} ~ ${amount(second)}`;
    const suffix = { gte: " 이상", lte: " 이하", from: "부터", until: "까지" }[operator as string] ?? "";
    return `${amount(first)}${suffix}`;
  };
  return `${field.label}: ${text()}`;
}
export const describeQuery = ({ match, groups }: Query) => groups.map((group) => {
  const text = group.conditions.map(describe).join(` ${joiners[group.match]} `);
  return groups.length > 1 && group.conditions.length > 1 ? `(${text})` : text;
}).join(` ${joiners[match]} `);

// 하나뿐인 조건이나 그룹의 AND와 OR는 결과를 바꾸지 않으므로 비교하지 않습니다.
const contentOf = ({ match, groups }: Query) => JSON.stringify([groups.length > 1 && match, groups.map(({ match: inner, conditions }) =>
  [conditions.length > 1 && inner, conditions.map(({ field, operator, values }) => [field, operator, values])])]);
export const sameQuery = (a: Query, b: Query) => contentOf(a) === contentOf(b);

function isCondition(value: unknown): value is Condition {
  const { key, field, operator, values } = (value ?? {}) as Partial<Condition>;
  if (typeof key !== "string" || !fieldIds.includes(field!) || !Array.isArray(values) || !values.every((item) => typeof item === "string")) return false;
  const definition = fields[field!];
  return operatorsOf(field!).some((item) => item.value === operator)
    && (definition.type !== "choice" || values.every((item) => definition.options.some((option) => option.value === item)));
}

const isMatch = (value: unknown): value is Match => value === "all" || value === "any";

/**
 * 브라우저에 저장해 둔 값이 지금 화면에서 쓸 수 있는 조건인지 확인합니다. 읽지 못하는 조건만 빼면 결과가
 * 넓어지므로, 하나라도 맞지 않으면 전체를 쓰지 않습니다.
 */
export function isQuery(value: unknown): value is Query {
  const { match, groups } = (value ?? {}) as Partial<Query>;
  return isMatch(match) && Array.isArray(groups) && groups.every((group: Partial<Group> | null) =>
    typeof group?.key === "string" && isMatch(group.match) && Array.isArray(group.conditions) && group.conditions.length > 0 && group.conditions.every(isCondition));
}
/** 빠진 값 없이 바로 조회할 수 있는 조건입니다. */
export const isReady = (query: Query) => conditionsOf(query).every((condition) => !issueOf(condition));
