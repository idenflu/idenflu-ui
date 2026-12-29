export type Customer = { id: string; name: string; manager: string; email: string };
export type JobKind = "statement" | "payment" | "holiday";
/** 작업 하나가 거래처마다 남기는 결과입니다. */
export type ItemState = "waiting" | "done" | "failed" | "cancelled";
export type Reason = "address" | "server";
export type JobItem = {
  customer: string;
  state: ItemState;
  attempts: number;
  /** 마지막으로 보낸 주소와 시각입니다. */
  email?: string;
  at?: string;
  reason?: Reason;
};
/** requestId는 시작 요청을 식별하는 번호입니다. 응답을 받지 못했을 때 이 번호로 접수 여부를 확인합니다. */
export type JobRecord = { id: string; requestId?: string; kind: JobKind; requestedAt: string; finishedAt?: string; items: JobItem[] };

export const jobKinds: Record<JobKind, string> = { statement: "거래명세서 발송", payment: "결제일 안내 발송", holiday: "휴무 안내 발송" };
export const itemStates: Record<ItemState, string> = { waiting: "대기", done: "완료", failed: "실패", cancelled: "보내지 않음" };

const names = [
  "가온식품", "나래유통", "다솜상사", "라온푸드", "마루커피", "바른농산", "사계절마켓", "아람제과", "자연담은", "차오름식자재", "큰들농원", "타래제면",
  "푸른바다수산", "하늘정육", "한결베이커리", "해솔식품", "참좋은상회", "우리들녘", "온누리푸드", "새봄유업", "보름달떡집", "늘봄청과", "미소주방", "솔빛다원",
  "여울수산", "이음마켓", "정든식당", "초록텃밭", "통나무그릴", "포근한부엌", "행복한식탁", "고운두부", "누리상회", "두레푸드", "맑은샘물", "별내음카페",
];
const managers = ["김도현", "이수아", "박정민", "최은서", "정하준", "강지우", "조예나", "윤태오"];
// .exmaple은 .example을 잘못 적은 주소입니다. 여기로 보내면 받는 사람을 찾지 못합니다.
const typos = [4, 16, 29];

export const customers: Customer[] = names.map((name, index) => ({
  id: `C-${101 + index}`,
  name,
  manager: managers[index % managers.length],
  email: `billing${101 + index}@partner.${typos.includes(index) ? "exmaple" : "example"}`,
}));

const items = (from: number, count: number, result: (index: number) => Partial<JobItem>): JobItem[] =>
  customers.slice(from, from + count).map(({ id, email }, index) => {
    const next: JobItem = { customer: id, state: "waiting", attempts: 0, ...result(from + index) };
    return next.state === "done" || next.state === "failed" ? { ...next, attempts: 1, email } : next;
  });

/** 최근에 요청한 작업이 앞에 있습니다. 아직 끝나지 않은 작업은 요청한 순서대로 하나씩 처리합니다. */
export const jobs: JobRecord[] = [
  { id: "J-2405", kind: "holiday", requestedAt: "2026-12-27 09:12", items: items(0, 10, () => ({})) },
  { id: "J-2404", kind: "statement", requestedAt: "2026-12-27 09:10", items: items(6, 30, (index) => (index < 14 ? { state: "done", at: "2026-12-27 09:10" } : {})) },
  {
    id: "J-2403", kind: "payment", requestedAt: "2026-12-26 16:30", finishedAt: "2026-12-26 16:31",
    items: items(0, 24, (index) => ({
      state: typos.includes(index) || index === 9 ? "failed" : "done", at: "2026-12-26 16:30",
      ...(typos.includes(index) ? { reason: "address" } : index === 9 && { reason: "server" }),
    })),
  },
  {
    id: "J-2402", kind: "holiday", requestedAt: "2026-12-24 11:02", finishedAt: "2026-12-24 11:02",
    items: items(20, 9, (index) => (index < 25 ? { state: "done", at: "2026-12-24 11:02" } : { state: "cancelled" })),
  },
  { id: "J-2401", kind: "statement", requestedAt: "2026-11-30 10:05", finishedAt: "2026-11-30 10:05", items: items(0, 4, () => ({ state: "done", at: "2026-11-30 10:05" })) },
];
