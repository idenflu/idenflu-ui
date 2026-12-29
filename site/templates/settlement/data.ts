import { dateOf } from "../shared/format";

export type PartnerId = "ondam" | "baro" | "hanbit" | "moa";
export const partners: Record<PartnerId, string> = { ondam: "온담페이", baro: "바로결제", hanbit: "한빛몰", moa: "모아마켓" };

/** 한 달 단위로 대사하고 마감합니다. */
export type Period = { id: string; label: string };
export const periods: readonly Period[] = [
  { id: "2026-11", label: "2026년 11월" }, { id: "2026-10", label: "2026년 10월" }, { id: "2026-09", label: "2026년 9월" },
];

/** 우리 장부에 적힌 정산 예정 금액입니다. reference는 거래처가 입금할 때도 적는 거래번호입니다. */
export type LedgerEntry = { id: string; period: string; reference: string; partner: PartnerId; date: string; amount: number; note: string };
/** 은행에서 받은 입금 내역입니다. 한 거래가 여러 번에 나눠 들어올 수 있습니다. */
export type Deposit = { id: string; period: string; reference: string; partner: PartnerId; date: string; amount: number; note: string };

export const reasons = {
  fee: "결제 수수료", refund: "환불·취소", carry: "다음 달 입금", duplicate: "중복 입금 반환", unrecorded: "원장 등록 누락", etc: "기타",
} as const;
export type ReasonId = keyof typeof reasons;

/** 원본은 고치지 않고 차액을 설명하는 기록을 더합니다. 입금이 모자라면 양수, 더 들어왔으면 음수입니다. */
export type Adjustment = {
  id: string;
  reference: string;
  amount: number;
  reason: ReasonId;
  note: string;
  by: string;
  at: string;
  /** 취소한 조정도 기록에서 지우지 않습니다. */
  canceled?: { by: string; at: string };
};
export type Closing = { by: string; at: string };

export const currentUser = "윤지호";

type Paid = readonly [day: number, amount: number, note?: string];
/** 원장 금액이 null이면 입금만 있는 거래입니다. paid를 생략하면 이틀 뒤 같은 금액이 들어온 거래입니다. */
type Row = readonly [day: number, partner: PartnerId, amount: number | null, note: string, paid?: readonly Paid[]];

const rows: Record<string, readonly Row[]> = {
  "2026-11": [
    [2, "ondam", 100000, "카드 결제 정산", [[4, 90000]]],
    [2, "hanbit", 1840000, "온라인 판매 정산"],
    [3, "moa", 760000, "온라인 판매 정산"],
    [4, "baro", 328000, "간편결제 정산"],
    [5, "ondam", 412000, "카드 결제 정산"],
    [6, "hanbit", 1240000, "온라인 판매 정산", [[8, 1203000]]],
    [6, "moa", 1000000, "기획전 판매 정산", [[8, 600000, "1차 입금"], [9, 400000, "2차 입금"]]],
    [9, "baro", 291000, "간편결제 정산"],
    [10, "ondam", 450000, "카드 결제 정산", [[12, 450000], [12, 450000, "재전송 입금"]]],
    [11, "hanbit", 1520000, "온라인 판매 정산"],
    [12, "ondam", 520000, "카드 결제 정산", [[14, 500000]]],
    [12, "moa", 688000, "온라인 판매 정산"],
    [13, "baro", 380000, "간편결제 정산", [[15, 383000]]],
    [16, "ondam", 377000, "카드 결제 정산"],
    [16, "hanbit", 640000, "온라인 판매 정산", []],
    [17, "moa", 905000, "온라인 판매 정산"],
    [18, "baro", null, "", [[18, 72000, "거래처 직접 입금"]]],
    [19, "ondam", 398000, "카드 결제 정산"],
    [20, "hanbit", 1775000, "온라인 판매 정산"],
    [23, "baro", 344000, "간편결제 정산"],
    [24, "moa", 815000, "온라인 판매 정산"],
    [25, "ondam", 431000, "카드 결제 정산"],
    [26, "hanbit", 1690000, "온라인 판매 정산"],
    [27, "moa", 215000, "온라인 판매 정산", []],
    [27, "baro", 366000, "간편결제 정산"],
  ],
  "2026-10": [
    [5, "ondam", 100000, "카드 결제 정산", [[7, 90000]]],
    [6, "hanbit", 1610000, "온라인 판매 정산"],
    [8, "moa", 742000, "온라인 판매 정산"],
    [12, "baro", 305000, "간편결제 정산"],
    [14, "ondam", 389000, "카드 결제 정산"],
    [19, "hanbit", 1455000, "온라인 판매 정산"],
    [21, "moa", 690000, "온라인 판매 정산"],
    [26, "baro", 318000, "간편결제 정산"],
  ],
  "2026-09": [
    [3, "ondam", 402000, "카드 결제 정산"],
    [8, "hanbit", 1580000, "온라인 판매 정산", [[10, 1532600]]],
    [14, "moa", 705000, "온라인 판매 정산"],
    [18, "baro", 287000, "간편결제 정산"],
    [22, "ondam", 376000, "카드 결제 정산"],
    [25, "hanbit", 1490000, "온라인 판매 정산"],
  ],
};

export const ledger: LedgerEntry[] = [];
export const deposits: Deposit[] = [];
for (const [period, list] of Object.entries(rows)) {
  const on = (day: number) => dateOf(new Date(Number(period.slice(0, 4)), Number(period.slice(5)) - 1, day));
  list.forEach(([day, partner, amount, note, paid], index) => {
    const number = `${period.slice(2).replace("-", "")}-${String(index + 1).padStart(3, "0")}`;
    const common = { period, reference: `S-${number}`, partner };
    if (amount !== null) ledger.push({ ...common, id: `L-${number}`, date: on(day), amount, note });
    (paid ?? [[day + 2, amount ?? 0] as Paid]).forEach(([paidDay, paidAmount, paidNote], order) => deposits.push({
      ...common, id: `D-${number}-${order + 1}`, date: on(paidDay), amount: paidAmount, note: paidNote ?? `${partners[partner]} 정산 입금`,
    }));
  });
}

export const adjustments: Adjustment[] = [
  { id: "A-2", reference: "S-2611-011", amount: 20000, reason: "fee", note: "11월 프로모션 수수료", by: "박하은", at: "2026-12-02 10:20" },
  { id: "A-1", reference: "S-2609-002", amount: 47400, reason: "fee", note: "판매 수수료 3%", by: currentUser, at: "2026-10-05 14:10" },
];
export const closings: Record<string, Closing> = { "2026-09": { by: currentUser, at: "2026-10-06 09:30" } };
