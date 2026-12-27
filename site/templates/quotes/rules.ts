import type { CustomerValues, Item, QuoteValues } from "./data";

/*
 * 금액은 bigint로 계산합니다. 소수점이 있는 수량과 할인율은 100배 한 정수로 바꿔 곱하고 마지막에 나눕니다.
 * 나누어떨어지지 않는 할인액과 세액은 원 미만을 버립니다.
 */
const hundredths = (value: string | null) => {
  const [whole, fraction = ""] = (value ?? "0").split(".");
  return BigInt(whole || "0") * 100n + BigInt(fraction.padEnd(2, "0"));
};

export function lineOf({ quantity, price, discountRate }: Item) {
  const gross = (hundredths(quantity) * BigInt(price ?? 0)) / 100n;
  const discount = (gross * hundredths(discountRate)) / 10000n;
  return { gross, discount, amount: gross - discount };
}

export function totalsOf({ items, discount, tax }: Pick<QuoteValues, "items" | "discount" | "tax">) {
  const lines = items.map(lineOf);
  const gross = lines.reduce((sum, line) => sum + line.gross, 0n);
  const lineDiscount = lines.reduce((sum, line) => sum + line.discount, 0n);
  const extraDiscount = BigInt(discount ?? 0);
  const net = gross - lineDiscount;
  const base = net > extraDiscount ? net - extraDiscount : 0n;
  // 부가세 포함 금액은 11로 나눈 몫이 세액이고 나머지가 공급가액입니다. 둘을 더하면 항상 합계와 같습니다.
  const vat = tax === "excluded" ? base / 10n : tax === "included" ? base / 11n : 0n;
  const supply = tax === "included" ? base - vat : base;
  return { gross, lineDiscount, extraDiscount, net, supply, vat, total: supply + vat };
}
export type Totals = ReturnType<typeof totalsOf>;

export const money = (value: bigint) => `${value.toLocaleString("ko-KR")}원`;

/** 고쳐 적기 어렵도록 금액을 한글로도 적습니다. 1250000 → 일백이십오만 */
export function koreanAmount(value: bigint) {
  const digits = "영일이삼사오육칠팔구", places = ["", "십", "백", "천"], groups = ["", "만", "억", "조", "경"];
  let text = "";
  for (let rest = value, group = 0; rest > 0n; rest /= 10000n, group += 1) {
    const part = [...String(rest % 10000n)].reverse().map((digit, place) => (digit === "0" ? "" : digits[Number(digit)] + places[place])).reverse().join("");
    if (part) text = part + groups[group] + text;
  }
  return text || "영";
}

export type Issue = { field: string; message: string };
export const maxItems = 50;
export const itemField = (item: Item, name: "name" | "quantity" | "price" | "discountRate") => `${item.key}-${name}`;

/** 발행에 필요한 조건입니다. field는 포커스를 옮길 입력의 이름이며 화면 순서대로 확인합니다. */
export function check(values: QuoteValues): Issue[] {
  const issues: Issue[] = [];
  const need = (field: string, valid: unknown, message: string) => {
    if (!valid) issues.push({ field, message });
  };
  const { quotedOn, validUntil, items } = values;
  need("title", values.title.trim(), "견적 이름을 입력해주세요.");
  need("customerId", values.customerId, "거래처를 골라주세요.");
  need("contact", values.contact.trim(), "받는 사람을 입력해주세요.");
  need("quotedOn", quotedOn, "견적일을 입력해주세요.");
  need("validUntil", validUntil, "유효기한을 입력해주세요.");
  if (quotedOn && validUntil) need("validUntil", validUntil >= quotedOn, "유효기한은 견적일과 같거나 늦어야 합니다.");
  for (const item of items) {
    need(itemField(item, "name"), item.name.trim(), "품목을 입력해주세요.");
    need(itemField(item, "quantity"), hundredths(item.quantity) > 0n, "수량을 0보다 크게 입력해주세요.");
    need(itemField(item, "price"), item.price, "단가를 입력해주세요.");
    need(itemField(item, "discountRate"), hundredths(item.discountRate) <= 10000n, "100% 이하로 입력해주세요.");
  }
  const { net, extraDiscount, total } = totalsOf(values);
  if (issues.length) return issues;
  need("discount", extraDiscount <= net, `할인할 수 있는 금액은 ${money(net)}까지입니다.`);
  if (extraDiscount <= net) need(extraDiscount > 0n ? "discount" : itemField(items[0], "price"), total > 0n, "합계가 0원입니다. 단가와 할인을 확인해주세요.");
  return issues;
}

export type CustomerIssues = Partial<Record<keyof CustomerValues, string>>;
export function checkCustomer(values: CustomerValues): CustomerIssues {
  return {
    ...(!values.name.trim() && { name: "거래처 이름을 입력해주세요." }),
    ...(!/^\d{3}-?\d{2}-?\d{5}$/.test(values.businessNumber.trim()) && { businessNumber: "숫자 10자리를 000-00-00000 형식으로 입력해주세요." }),
    ...(!values.contact.trim() && { contact: "담당자를 입력해주세요." }),
    ...(values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) && { email: "name@company.com 형식으로 입력해주세요." }),
  };
}
export const toBusinessNumber = (text: string) => text.replace(/\D/g, "").replace(/^(\d{3})(\d{2})(\d{5})$/, "$1-$2-$3");

export const titleOf = ({ title }: QuoteValues) => title.trim() || "이름 없는 견적";
