export type ContractType = "service" | "supply" | "lease";
export type Item = { key: string; name: string; quantity: string | null; price: string | null };
export type Attachment = { name: string; size: number };
/** 화면에서 입력하는 값입니다. 아직 고르지 않은 날짜와 숫자는 null입니다. */
export type ContractValues = {
  type: ContractType;
  title: string;
  partner: string;
  startsOn: string | null;
  endsOn: string | null;
  /** 용역 계약에만 있습니다. */
  acceptance: string;
  /** 물품 공급 계약에만 있습니다. */
  deliveryOn: string | null;
  deliveryPlace: string;
  /** 임대차 계약에만 있습니다. */
  deposit: string | null;
  items: Item[];
  taxable: boolean;
  attachments: Attachment[];
  manager: string;
  approver: string;
  memo: string;
};
export type Contract = ContractValues & {
  id: string;
  status: "draft" | "registered";
  updatedAt: string;
  updatedBy: string;
  /** 저장할 때마다 1씩 늘어납니다. 내가 받은 버전과 다르면 그 사이 다른 사람이 저장한 것입니다. */
  version: number;
};
/** 로그인한 사용자입니다. 실제 앱에서는 서버가 세션으로 확인합니다. */
export const currentUser = "김서연";

export const contractTypes: Record<ContractType, string> = { service: "용역", supply: "물품 공급", lease: "임대차" };
export const partners = [
  { value: "P-01", label: "늘봄디자인", description: "서비스 디자인 · 김나래 대표" },
  { value: "P-02", label: "바른오피스", description: "사무용 가구 · 정우석 대표" },
  { value: "P-03", label: "새벽빌딩관리", description: "부동산 임대 · 한지민 대표" },
  { value: "P-04", label: "클린웨이브", description: "시설 관리 · 최민석 대표" },
  { value: "P-05", label: "온누리네트웍스", description: "통신 장비 · 박선영 대표" },
];
export const staff = [
  { value: "U-01", label: "김서연", description: "경영지원실" },
  { value: "U-02", label: "이도현", description: "플랫폼팀" },
  { value: "U-03", label: "박하은", description: "총무팀" },
  { value: "U-04", label: "윤지호", description: "재무팀" },
];

let sequence = 0;
export const createItem = (): Item => ({ key: `item-${(sequence += 1)}`, name: "", quantity: "1", price: null });
export const createValues = (): ContractValues => ({
  type: "service", title: "", partner: "", startsOn: null, endsOn: null, acceptance: "", deliveryOn: null, deliveryPlace: "", deposit: null,
  items: [createItem()], taxable: true, attachments: [], manager: "", approver: "", memo: "",
});

export const contracts: Contract[] = [
  {
    ...createValues(), id: "C-2026-018", status: "registered", updatedAt: "2026-12-22 14:10", updatedBy: currentUser, version: 1, type: "service", title: "브랜드 웹사이트 개편", partner: "P-01",
    startsOn: "2027-01-04", endsOn: "2027-03-31", acceptance: "화면 설계와 최종 산출물을 검토한 뒤 승인", manager: "U-02", approver: "U-01",
    items: [{ key: "a1", name: "화면 디자인", quantity: "1", price: "18000000" }, { key: "a2", name: "디자인 가이드 제작", quantity: "1", price: "6500000" }],
    attachments: [{ name: "용역계약서.pdf", size: 482133 }, { name: "견적서.xlsx", size: 38912 }], memo: "중간 보고는 격주 화요일에 진행합니다.",
  },
  {
    ...createValues(), id: "C-2026-017", status: "registered", updatedAt: "2026-12-16 10:32", updatedBy: currentUser, version: 1, type: "supply", title: "3층 업무용 의자 교체", partner: "P-02",
    startsOn: "2026-12-16", endsOn: "2027-01-31", deliveryOn: "2027-01-15", deliveryPlace: "서울 마포구 월드컵로 21, 3층", manager: "U-03", approver: "U-04",
    items: [{ key: "b1", name: "메시 의자", quantity: "24", price: "285000" }, { key: "b2", name: "기존 의자 폐기", quantity: "24", price: "8000" }],
    attachments: [{ name: "공급계약서.pdf", size: 312044 }],
  },
  {
    ...createValues(), id: "C-2026-015", status: "registered", updatedAt: "2026-12-01 16:05", updatedBy: currentUser, version: 1, type: "lease", title: "판교 사무실 임대", partner: "P-03",
    startsOn: "2027-01-01", endsOn: "2028-12-31", deposit: "80000000", manager: "U-03", approver: "U-01",
    items: [{ key: "c1", name: "월 임대료", quantity: "24", price: "5200000" }, { key: "c2", name: "월 관리비", quantity: "24", price: "740000" }],
  },
  {
    ...createValues(), id: "C-2026-019", status: "draft", updatedAt: "2026-12-24 17:48", updatedBy: currentUser, version: 1, type: "service", title: "사옥 정기 청소", partner: "P-04",
    startsOn: "2027-01-01", items: [{ key: "d1", name: "주 3회 청소", quantity: "12", price: null }], manager: "U-03",
  },
];
