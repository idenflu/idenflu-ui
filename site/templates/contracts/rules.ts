import type { Contract, ContractValues, Item } from "./data";

export type Issue = { step: number; field: string; message: string };
export const steps = ["기본 정보", "품목과 금액", "첨부와 담당자", "검토"] as const;

export const amountOf = (item: Item) => Number(item.quantity ?? 0) * Number(item.price ?? 0);
export function totalsOf(values: ContractValues) {
  const supply = values.items.reduce((sum, item) => sum + amountOf(item), 0);
  const tax = values.taxable ? Math.floor(supply / 10) : 0;
  return { supply, tax, total: supply + tax };
}

/** 등록에 필요한 조건입니다. field는 오류 요약에서 이동할 입력의 ID이며 유형에 맞는 입력만 확인합니다. */
export function check(values: ContractValues): Issue[] {
  const issues: Issue[] = [];
  const need = (step: number, field: string, valid: unknown, message: string) => {
    if (!valid) issues.push({ step, field, message });
  };
  const { startsOn, endsOn, deliveryOn } = values;
  need(0, "title", values.title.trim(), "계약 이름을 입력해주세요.");
  need(0, "partner", values.partner, "거래처를 골라주세요.");
  need(0, "startsOn", startsOn, "시작일을 입력해주세요.");
  need(0, "endsOn", endsOn, "종료일을 입력해주세요.");
  if (startsOn && endsOn) need(0, "endsOn", endsOn >= startsOn, "종료일은 시작일과 같거나 늦어야 합니다.");
  if (values.type === "service") need(0, "acceptance", values.acceptance.trim(), "검수 기준을 입력해주세요.");
  if (values.type === "lease") need(0, "deposit", values.deposit, "보증금을 입력해주세요. 없으면 0을 입력합니다.");
  if (values.type === "supply") {
    need(0, "deliveryOn", deliveryOn, "납품일을 입력해주세요.");
    if (deliveryOn && startsOn && endsOn) need(0, "deliveryOn", deliveryOn >= startsOn && deliveryOn <= endsOn, "납품일은 계약 기간 안에 있어야 합니다.");
    need(0, "deliveryPlace", values.deliveryPlace.trim(), "납품 장소를 입력해주세요.");
  }
  values.items.forEach((item, index) => {
    const name = `${index + 1}번째 품목`;
    need(1, `${item.key}-name`, item.name.trim(), `${name}의 이름을 입력해주세요.`);
    need(1, `${item.key}-quantity`, Number(item.quantity) >= 1, `${name}의 수량을 1 이상 입력해주세요.`);
    need(1, `${item.key}-price`, Number(item.price) >= 1, `${name}의 단가를 입력해주세요.`);
  });
  need(2, "manager", values.manager, "담당자를 골라주세요.");
  need(2, "approver", values.approver, "승인자를 골라주세요.");
  if (values.manager && values.approver) need(2, "approver", values.manager !== values.approver, "승인자는 담당자와 다른 사람이어야 합니다.");
  return issues;
}

export const valuesOf = ({ id: _id, status: _status, updatedAt: _updatedAt, updatedBy: _updatedBy, version: _version, ...values }: Contract): ContractValues => values;
export const sameValues = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

export type Field = keyof ContractValues;
export type Conflict = {
  field: Field;
  /** 편집을 시작한 뒤 바꾼 쪽입니다. 양쪽이 모두 바꿨으면 사용자가 골라야 합니다. */
  changedBy: "me" | "other" | "both";
};
/** 내 입력과 최신 값이 다른 항목입니다. 시작 값과 비교해 누가 바꿨는지 구분합니다. */
export function conflictsOf(base: ContractValues, mine: ContractValues, latest: ContractValues): Conflict[] {
  return (Object.keys(mine) as Field[]).flatMap((field): Conflict[] => {
    if (sameValues(mine[field], latest[field])) return [];
    if (sameValues(base[field], latest[field])) return [{ field, changedBy: "me" }];
    return [{ field, changedBy: sameValues(base[field], mine[field]) ? "other" : "both" }];
  });
}
