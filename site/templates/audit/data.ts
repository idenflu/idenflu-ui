export const actions = { create: "등록", update: "수정", delete: "삭제" } as const;
export type ActionId = keyof typeof actions;
export const targetTypes = { partner: "거래처", product: "상품", member: "구성원", setting: "운영 설정" } as const;
export type TargetType = keyof typeof targetTypes;
export const actors = ["전서윤", "한지민", "오태윤", "자동 작업"] as const;
export type Actor = (typeof actors)[number];

/** before가 null이면 이때 새로 생긴 값, after가 null이면 이때 지운 값입니다. */
export type Change = { field: string; label: string; before: string | null; after: string | null };
export type AuditLog = {
  id: string;
  at: string;
  actor: Actor;
  action: ActionId;
  target: { type: TargetType; id: string; name: string };
  /** 한 번의 요청으로 함께 바뀐 기록은 번호가 같습니다. */
  request: string;
  source: "관리자 화면" | "API" | "예약 작업";
  reason: string;
  changes: Change[];
};

type Values = Record<string, string | null>;
/** values가 null이면 대상을 삭제한 기록입니다. */
type Step = readonly [at: string, actor: Actor, request: string, values: Values | null, reason?: string];

const labels: Record<TargetType, Record<string, string>> = {
  partner: { name: "거래처 이름", grade: "등급", limit: "외상 한도", contact: "담당자", note: "메모" },
  product: { name: "상품 이름", price: "판매가", stock: "안전 재고", state: "판매 상태" },
  member: { name: "이름", role: "권한", team: "소속", state: "이용 상태" },
  setting: { limit: "우수 등급 외상 한도", approver: "승인자", notice: "알림 받을 곳" },
};

const history: readonly (readonly [type: TargetType, id: string, name: string, steps: readonly Step[]])[] = [
  ["partner", "P-102", "한빛유통", [
    ["2026-11-20 10:05", "한지민", "R-5102", { name: "한빛유통", grade: "일반", limit: "5,000,000원", contact: "이도현" }],
    ["2026-12-03 14:20", "오태윤", "R-5231", { grade: "우수", limit: "10,000,000원" }, "분기 거래액 기준 충족"],
    ["2026-12-10 09:12", "전서윤", "R-5290", { limit: "8,000,000원", note: "분기마다 한도 재검토" }, "연체 확인"],
    ["2026-12-18 16:40", "한지민", "R-5377", { contact: "서민재", note: null }, "담당자 변경"],
    ["2026-12-22 11:02", "오태윤", "R-5412", { limit: "12,000,000원" }, "우수 등급 한도 변경"],
  ]],
  ["partner", "P-117", "모아상사", [
    ["2026-11-24 13:30", "한지민", "R-5124", { name: "모아상사", grade: "우수", limit: "10,000,000원", contact: "정하늘" }],
    ["2026-12-22 11:02", "오태윤", "R-5412", { limit: "12,000,000원" }, "우수 등급 한도 변경"],
  ]],
  ["partner", "P-088", "새봄물산", [
    ["2026-11-12 09:40", "한지민", "R-5031", { name: "새봄물산", grade: "일반", limit: "3,000,000원", contact: "문가온", note: "세금계산서 별도 발송" }],
    ["2026-12-15 17:25", "전서윤", "R-5341", null, "거래 종료"],
  ]],
  ["setting", "S-01", "거래 한도 정책", [
    ["2026-11-10 11:00", "전서윤", "R-5012", { limit: "10,000,000원", approver: "전서윤" }],
    ["2026-12-22 11:02", "오태윤", "R-5412", { limit: "12,000,000원", notice: "영업지원팀" }, "우수 등급 한도 변경"],
  ]],
  ["member", "M-07", "박하은", [
    ["2026-11-16 09:00", "전서윤", "R-5060", { name: "박하은", role: "조회", team: "영업지원팀", state: "이용 중" }],
    ["2026-12-04 10:18", "전서윤", "R-5240", { role: "운영" }, "주문 처리 담당"],
    ["2026-12-21 18:05", "전서윤", "R-5405", { role: "조회", team: "고객지원팀" }, "부서 이동"],
  ]],
  ["member", "M-11", "최준서", [
    ["2026-11-18 14:12", "전서윤", "R-5081", { name: "최준서", role: "운영", team: "물류팀", state: "이용 중" }],
    ["2026-12-16 08:50", "전서윤", "R-5350", { state: "이용 중지" }, "휴직"],
  ]],
  ["product", "G-31", "보온 텀블러", [
    ["2026-11-13 15:20", "한지민", "R-5040", { name: "보온 텀블러", price: "24,000원", stock: "50개", state: "판매 중" }],
    ["2026-12-01 00:00", "자동 작업", "R-5200", { price: "19,900원" }, "12월 행사가 적용"],
    ["2026-12-14 00:00", "자동 작업", "R-5325", { price: "24,000원" }, "행사 종료"],
    ["2026-12-23 13:44", "한지민", "R-5420", { stock: "80개" }, "명절 수요 대비"],
  ]],
];

const products = ["면 행주", "유리 밀폐용기", "원목 도마", "주방 가위", "스테인리스 볼", "실리콘 뒤집개", "양념통 세트", "수저받침", "냄비 받침", "물병", "식기 건조대", "앞치마"];
/** 새로 등록한 상품과, 매주 예약 작업이 바꾼 안전 재고입니다. */
const stock: typeof history = products.map((name, index) => {
  const day = (value: number) => String(value).padStart(2, "0");
  return ["product", `G-${50 + index}`, name, [
    [`2026-11-${day(17 + (index % 10))} 1${index % 8}:30`, "한지민", `R-51${day(40 + index)}`, { name, price: `${(6 + index) * 1000}원`.replace(/(\d+)000원/, "$1,000원"), stock: "20개", state: "판매 중" }],
    [`2026-12-${day(7 + (index % 3) * 7)} 03:00`, "자동 작업", `R-52${day(60 + (index % 3))}`, { stock: `${30 + index * 2}개` }, "최근 4주 판매량 반영"],
  ]];
});

/** 단계마다 앞선 값과 비교해 바뀐 항목만 남깁니다. */
export const logs: AuditLog[] = [...history, ...stock].flatMap(([type, id, name, steps]) => {
  let values: Values = {};
  return steps.map(([at, actor, request, patch, reason = ""], index) => {
    const next = patch ? { ...values, ...patch } : Object.fromEntries(Object.keys(values).map((field) => [field, null]));
    const changes = Object.keys(labels[type]).filter((field) => (values[field] ?? null) !== (next[field] ?? null))
      .map((field) => ({ field, label: labels[type][field], before: values[field] ?? null, after: next[field] ?? null }));
    values = next;
    return {
      id: "", at, actor, action: patch ? (index ? "update" as const : "create" as const) : "delete" as const, target: { type, id, name }, request,
      source: actor === "자동 작업" ? "예약 작업" as const : request === "R-5412" ? "API" as const : "관리자 화면" as const, reason, changes,
    };
  });
}).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)).map((log, index) => ({ ...log, id: `AL-${String(index + 1).padStart(3, "0")}` }));
