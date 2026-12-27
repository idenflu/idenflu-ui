import { dateOf } from "../shared/format";

/** 부가세를 단가에 더할지, 단가에 이미 들어 있는지, 받지 않는지 정합니다. */
export type TaxMode = "excluded" | "included" | "exempt";
/** 숫자는 입력한 10진 문자열 그대로 보관합니다. 소수로 바꾸지 않아 계산에서 1원도 어긋나지 않습니다. */
export type Item = { key: string; name: string; unit: string; quantity: string | null; price: string | null; discountRate: string | null };
export type CustomerValues = { name: string; businessNumber: string; contact: string; email: string; address: string };
export type Customer = CustomerValues & { id: string };
/** 화면에서 입력하는 값입니다. 아직 고르지 않은 날짜와 숫자는 null입니다. */
export type QuoteValues = {
  title: string;
  customerId: string;
  /** 견적을 받을 사람입니다. 거래처를 고르면 채워지고 이 견적에서만 바꿀 수 있습니다. */
  contact: string;
  quotedOn: string | null;
  validUntil: string | null;
  items: Item[];
  tax: TaxMode;
  /** 품목 할인을 뺀 금액에서 한 번 더 빼는 금액입니다. */
  discount: string | null;
  note: string;
};
export type Quote = QuoteValues & {
  id: string;
  status: "draft" | "issued";
  updatedAt: string;
  /** 발행할 때의 거래처 정보입니다. 나중에 거래처를 고쳐도 보낸 견적서는 그대로입니다. */
  recipient?: Customer;
};
export type Workspace = { quotes: Quote[]; customers: Customer[] };

export const taxModes: Record<TaxMode, string> = { excluded: "부가세 별도", included: "부가세 포함", exempt: "면세" };
/** 견적서에 적는 우리 회사 정보입니다. */
export const supplier = {
  name: "다온시스템", owner: "한지민", businessNumber: "000-00-00001", address: "서울 마포구 월드컵로 21, 5층", phone: "02-0000-0100",
};

const after = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return dateOf(date);
};
let sequence = 0;
export const createItem = (): Item => ({ key: `item-${(sequence += 1)}`, name: "", unit: "개", quantity: "1", price: null, discountRate: null });
/** 새 견적의 기본값입니다. 오늘 작성하고 30일 동안 유효합니다. */
export const createDates = () => ({ quotedOn: after(0), validUntil: after(30) });
export const createValues = (): QuoteValues => ({
  title: "", customerId: "", contact: "", ...createDates(), items: [createItem()], tax: "excluded", discount: null, note: "",
});

export const customers: Customer[] = [
  { id: "P-01", name: "바른오피스", businessNumber: "000-00-00012", contact: "정우석 과장", email: "order@barun.example", address: "서울 성동구 왕십리로 50, 7층" },
  { id: "P-02", name: "늘봄디자인", businessNumber: "000-00-00023", contact: "김나래 실장", email: "hello@neulbom.example", address: "경기 성남시 분당구 판교로 120" },
  { id: "P-03", name: "온누리물류", businessNumber: "000-00-00034", contact: "박선영 대리", email: "it@onnuri.example", address: "인천 연수구 송도과학로 32" },
];

const line = (key: string, name: string, unit: string, quantity: string, price: string | null, discountRate: string | null = null): Item =>
  ({ key, name, unit, quantity, price, discountRate });
export const quotes: Quote[] = [
  {
    id: "Q-1042", status: "draft", updatedAt: `${after(-1)} 17:20`, title: "창고 무선망 증설", customerId: "P-03", contact: "박선영 대리",
    quotedOn: after(-1), validUntil: after(29), tax: "excluded", discount: null, note: "",
    items: [line("a1", "무선 공유기", "대", "12", "248000", "5"), line("a2", "설치와 시험", "시간", "7.5", null)],
  },
  {
    id: "Q-1041", status: "issued", updatedAt: `${after(-4)} 10:05`, title: "회의실 화상 장비", customerId: "P-01", contact: "정우석 과장", recipient: customers[0],
    quotedOn: after(-4), validUntil: after(26), tax: "excluded", discount: "33400", note: "납품은 발주 후 10일 안에 완료합니다.\n설치 장소의 전원과 네트워크는 거래처에서 준비합니다.",
    items: [line("b1", "회의용 카메라", "대", "3", "890000", "10"), line("b2", "탁상 마이크", "개", "6", "165000"), line("b3", "설치와 사용자 교육", "식", "1", "450000")],
  },
  {
    id: "Q-1038", status: "issued", updatedAt: `${after(-12)} 15:42`, title: "디자인 장비 연간 점검", customerId: "P-02", contact: "김나래 실장", recipient: customers[1],
    quotedOn: after(-12), validUntil: after(18), tax: "included", discount: null, note: "점검 일정은 분기마다 협의합니다.",
    items: [line("c1", "정기 점검", "회", "4", "275000"), line("c2", "소모품 교체", "식", "1", "180000")],
  },
];
