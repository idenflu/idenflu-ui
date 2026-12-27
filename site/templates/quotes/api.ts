import { dateOf, now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { customers as sampleCustomers, quotes as sampleQuotes, type CustomerValues, type Quote, type QuoteValues, type Workspace } from "./data";
import { check, checkCustomer, maxItems, toBusinessNumber } from "./rules";

/** 화면이 사용하는 요청 목록입니다. 저장한 뒤에는 최신 견적과 거래처를 함께 반환합니다. */
export function createQuotesApi(empty: boolean) {
  let { quotes, customers }: Workspace = empty ? { quotes: [], customers: [] } : structuredClone({ quotes: sampleQuotes, customers: sampleCustomers });
  let quoteNumber = 1042, customerNumber = 3;

  const workspace = (): Workspace => ({ quotes, customers });
  const write = (id: string | null, values: QuoteValues, issued: Partial<Quote> = {}) => {
    const current = quotes.find((item) => item.id === id);
    if (id && !current) throw new Rejection("삭제된 견적입니다. 목록에서 다시 확인해주세요.");
    // 보낸 견적서와 내용이 달라지지 않도록 발행한 뒤에는 고치지 않습니다.
    if (current?.status === "issued") throw new Rejection("이미 발행한 견적서는 고칠 수 없습니다.");
    const saved: Quote = { ...structuredClone(values), id: current?.id ?? `Q-${(quoteNumber += 1)}`, status: "draft", updatedAt: now(), ...issued };
    quotes = [saved, ...quotes.filter((item) => item.id !== saved.id)];
    return { workspace: workspace(), id: saved.id };
  };

  return {
    load: (signal: AbortSignal) => respond("read", workspace, signal),

    /** 작성 중인 견적은 빠진 값이 있어도 저장합니다. */
    saveDraft: (id: string | null, values: QuoteValues) => respond("write", () => write(id, values)),

    /** 화면의 검사를 지나쳐도 서버가 다시 확인합니다. 유효기한은 사용자 기기가 아니라 서버의 날짜로 판단합니다. */
    issue: (id: string | null, values: QuoteValues) => respond("write", () => {
      const [issue] = check(values);
      if (issue) throw new Rejection(issue.message, issue.field);
      if (values.items.length > maxItems) throw new Rejection(`품목은 ${maxItems}개까지 넣을 수 있습니다.`);
      if (values.validUntil! < dateOf(new Date())) throw new Rejection("유효기한이 이미 지났습니다. 오늘이나 이후 날짜로 바꿔주세요.", "validUntil");
      const recipient = customers.find((customer) => customer.id === values.customerId);
      if (!recipient) throw new Rejection("등록되지 않은 거래처입니다. 다시 골라주세요.", "customerId");
      return write(id, values, { status: "issued", recipient });
    }),

    removeDraft: (id: string) => respond("write", () => {
      quotes = quotes.filter((item) => item.id !== id || item.status !== "draft");
      return workspace();
    }),

    saveCustomer: (id: string | null, values: CustomerValues) => respond("write", () => {
      const [[field, message] = []] = Object.entries(checkCustomer(values));
      if (message) throw new Rejection(message, field);
      const businessNumber = toBusinessNumber(values.businessNumber);
      const same = customers.find((customer) => customer.businessNumber === businessNumber && customer.id !== id);
      if (same) throw new Rejection(`${same.name}에서 이미 쓰는 사업자등록번호입니다.`, "businessNumber");
      const saved = { ...values, businessNumber, id: id ?? `P-0${(customerNumber += 1)}` };
      customers = id ? customers.map((customer) => (customer.id === id ? saved : customer)) : [...customers, saved];
      return { workspace: workspace(), id: saved.id };
    }),
  };
}

export type QuotesApi = ReturnType<typeof createQuotesApi>;
