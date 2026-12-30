export type Branch = {
  id: string;
  name: string;
  manager: string;
  phone: string;
  /** 하루 매출 목표입니다. */
  dailyTarget: number;
  /** 아직 영업을 시작하지 않은 매장은 실적이 없습니다. */
  opened: boolean;
  /** 이 날부터 실적이 있습니다. 생략하면 처음부터 있습니다. */
  openedOn?: string;
  /** 문을 닫은 기간입니다. 마감은 하므로 내역은 남고 값만 0입니다. */
  paused?: readonly [from: string, to: string];
};

export type Day = { date: string; branch: string; amount: number; orders: number; canceled: number };

export type Task = {
  id: string;
  kind: "refund" | "discount" | "schedule";
  title: string;
  branch: string;
  requester: string;
  requestedAt: string;
  detail: string;
  state: "waiting" | "approved" | "rejected";
  reason?: string;
  decidedAt?: string;
};

/** 집계가 끝난 마지막 날입니다. 실제 앱에서는 서버가 알려 준 날짜를 사용합니다. */
export const closedOn = "2026-12-25";

export const branches: Branch[] = [
  { id: "gangnam", name: "강남점", manager: "한지우", phone: "02-555-0142", dailyTarget: 4600000, opened: true },
  { id: "hongdae", name: "홍대점", manager: "오민재", phone: "02-333-0178", dailyTarget: 3500000, opened: true },
  { id: "pangyo", name: "판교점", manager: "서예린", phone: "031-701-0123", dailyTarget: 3900000, opened: true },
  { id: "seomyeon", name: "부산 서면점", manager: "강도윤", phone: "051-808-0156", dailyTarget: 2900000, opened: true },
  { id: "dongseong", name: "대구 동성로점", manager: "윤서아", phone: "053-424-0119", dailyTarget: 2600000, opened: true },
  { id: "songdo", name: "인천 송도점", manager: "백유나", phone: "032-831-0164", dailyTarget: 2400000, opened: true, paused: ["2026-12-12", "2026-12-18"] },
  { id: "hyeopjae", name: "제주 협재점", manager: "남도윤", phone: "064-796-0127", dailyTarget: 2100000, opened: true, openedOn: "2026-12-19" },
  { id: "sejong", name: "세종점", manager: "임하준", phone: "044-868-0135", dailyTarget: 2200000, opened: false },
];

export const popularItems: Record<string, { name: string; count: number }[]> = {
  gangnam: [{ name: "오트 라테", count: 412 }, { name: "콜드브루", count: 377 }, { name: "바질 치킨 샌드위치", count: 205 }],
  hongdae: [{ name: "딸기 크림 라테", count: 398 }, { name: "아메리카노", count: 351 }, { name: "바스크 치즈케이크", count: 226 }],
  pangyo: [{ name: "아메리카노", count: 520 }, { name: "오트 라테", count: 298 }, { name: "에그 샐러드 샌드위치", count: 241 }],
  seomyeon: [{ name: "아메리카노", count: 316 }, { name: "흑임자 라테", count: 187 }, { name: "앙버터", count: 164 }],
  dongseong: [{ name: "콜드브루", count: 288 }, { name: "아메리카노", count: 262 }, { name: "크로플", count: 175 }],
  songdo: [{ name: "아메리카노", count: 241 }, { name: "콜드브루", count: 196 }, { name: "에그 샐러드 샌드위치", count: 133 }],
  hyeopjae: [{ name: "한라봉 에이드", count: 214 }, { name: "아메리카노", count: 188 }, { name: "당근 케이크", count: 121 }],
};

const dayTime = 24 * 60 * 60 * 1000;
const orderBase: Record<string, number> = { gangnam: 372, hongdae: 305, pangyo: 318, seomyeon: 236, dongseong: 219, songdo: 204, hyeopjae: 187 };
const averagePrice: Record<string, number> = { gangnam: 12600, hongdae: 11200, pangyo: 12100, seomyeon: 11900, dongseong: 11500, songdo: 11700, hyeopjae: 12300 };
// 일요일부터 토요일까지의 비율입니다. 판교점은 평일에, 나머지는 주말에 손님이 많습니다.
const weekend = [1.16, 0.86, 0.88, 0.92, 0.96, 1.08, 1.24];
const weekday = [0.62, 1.1, 1.14, 1.12, 1.08, 1.04, 0.7];

/** 최근 24주의 일별 실적입니다. 늘 같은 값이 나오도록 날짜만으로 계산합니다. */
export function createDays(): Day[] {
  const last = Date.parse(`${closedOn}T00:00:00Z`);
  return branches.filter((branch) => branch.opened).flatMap((branch, index) =>
    Array.from({ length: 168 }, (_, offset) => {
      const date = new Date(last - offset * dayTime);
      const wave = 1 + 0.05 * Math.sin((offset + index * 5) / 3.1) + 0.04 * Math.cos((offset * (index + 2)) / 7);
      const growth = 1 - offset * (index === 3 ? -0.0006 : 0.0009);
      const day = date.toISOString().slice(0, 10);
      const closed = !!branch.paused && day >= branch.paused[0] && day <= branch.paused[1];
      const orders = closed ? 0 : Math.round(orderBase[branch.id] * (branch.id === "pangyo" ? weekday : weekend)[date.getUTCDay()] * wave * growth);
      return {
        date: day,
        branch: branch.id,
        orders,
        amount: Math.round((orders * averagePrice[branch.id] * (1 + 0.03 * Math.sin(offset / 5))) / 100) * 100,
        canceled: Math.round(orders * (0.018 + 0.008 * Math.abs(Math.sin(offset / 4 + index)))),
      };
    }).filter((day) => !branch.openedOn || day.date >= branch.openedOn),
  );
}

export const tasks: Task[] = [
  { id: "REQ-1042", kind: "refund", title: "단체 주문 환불", branch: "gangnam", requester: "한지우", requestedAt: "2026-12-26 09:12", detail: "행사 취소로 도시락 28개, 336,000원 환불을 요청했습니다.", state: "waiting" },
  { id: "REQ-1041", kind: "schedule", title: "영업시간 변경", branch: "hongdae", requester: "오민재", requestedAt: "2026-12-26 08:40", detail: "12월 31일 영업 종료를 22시에서 다음 날 1시로 바꿉니다.", state: "waiting" },
  { id: "REQ-1039", kind: "discount", title: "임직원 할인 적용", branch: "pangyo", requester: "서예린", requestedAt: "2026-12-25 17:25", detail: "입주사 임직원에게 1월 한 달 동안 10% 할인을 적용합니다.", state: "waiting" },
  { id: "REQ-1037", kind: "refund", title: "중복 결제 환불", branch: "seomyeon", requester: "강도윤", requestedAt: "2026-12-25 14:03", detail: "같은 주문이 두 번 결제되어 18,400원을 환불합니다.", state: "waiting" },
  { id: "REQ-1035", kind: "schedule", title: "임시 휴무", branch: "dongseong", requester: "윤서아", requestedAt: "2026-12-24 11:30", detail: "배관 공사로 1월 5일 하루 문을 닫습니다.", state: "approved", decidedAt: "2026-12-24 13:10" },
  { id: "REQ-1031", kind: "discount", title: "재고 할인 판매", branch: "hongdae", requester: "오민재", requestedAt: "2026-12-23 16:48", detail: "시즌 머그 40개를 30% 할인해 판매합니다.", state: "rejected", reason: "본사 행사 일정과 겹칩니다. 1월 둘째 주에 다시 요청해주세요.", decidedAt: "2026-12-23 18:02" },
];
