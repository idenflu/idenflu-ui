/** budget은 바로 위 조직이 나눠 준 한도입니다. 최상위 조직의 budget은 한 해 전체 예산입니다. */
export type Unit = { id: string; name: string; parent: string | null; budget: number };
/** 집행은 팀에만 등록합니다. 상위 조직의 집행액은 저장하지 않고 하위 팀의 집행을 더해 구합니다. */
export type Expense = { id: string; unit: string; amount: number; note: string; date: string };
export type Change =
  | { id: string; kind: "allocate"; unit: string; before: number; after: number; note: string; by: string; at: string }
  | { id: string; kind: "spend"; unit: string; amount: number; note: string; by: string; at: string };

export const year = "2026";
export const currentUser = "정유진";

export const units: Unit[] = [
  { id: "all", name: "전사", parent: null, budget: 120000000 },
  { id: "product", name: "제품본부", parent: "all", budget: 60000000 },
  { id: "dev", name: "개발팀", parent: "product", budget: 30000000 },
  { id: "design", name: "디자인팀", parent: "product", budget: 12000000 },
  { id: "qa", name: "품질팀", parent: "product", budget: 10000000 },
  { id: "lab", name: "신사업팀", parent: "product", budget: 0 },
  { id: "marketing", name: "마케팅본부", parent: "all", budget: 10000000 },
  { id: "brand", name: "브랜드팀", parent: "marketing", budget: 4000000 },
  { id: "performance", name: "퍼포먼스팀", parent: "marketing", budget: 4000000 },
  { id: "support", name: "경영지원본부", parent: "all", budget: 30000000 },
  { id: "people", name: "인사팀", parent: "support", budget: 12000000 },
  { id: "finance", name: "재무팀", parent: "support", budget: 8000000 },
  { id: "facility", name: "총무팀", parent: "support", budget: 10000000 },
];

const spent: readonly (readonly [unit: string, date: string, amount: number, note: string])[] = [
  ["facility", "2026-12-18", 2300000, "사무 가구 교체"],
  ["dev", "2026-12-15", 6400000, "클라우드 사용료"],
  ["performance", "2026-12-11", 1400000, "검색 광고비"],
  ["design", "2026-12-07", 3100000, "디자인 도구 이용료"],
  ["people", "2026-12-02", 2150000, "직무 교육비"],
  ["dev", "2026-11-16", 7200000, "클라우드 사용료"],
  ["facility", "2026-11-12", 7500000, "사무실 보수"],
  ["finance", "2026-11-05", 3100000, "회계 자문료"],
  ["brand", "2026-10-28", 1800000, "브랜드 촬영비"],
  ["design", "2026-10-20", 8000000, "브랜드 가이드 외주"],
  ["dev", "2026-10-15", 7800000, "개발 장비 구매"],
  ["performance", "2026-10-13", 2000000, "캠페인 광고비"],
  ["people", "2026-10-06", 5200000, "채용 공고비"],
  ["qa", "2026-10-02", 4200000, "시험 장비 임차"],
];

export const expenses: Expense[] = spent.map(([unit, date, amount, note], index) => ({ id: `E-${spent.length - index}`, unit, amount, note, date }));
export const changes: Change[] = expenses.map(({ id, unit, amount, note, date }) => ({ id: `H-${id}`, kind: "spend", unit, amount, note, by: currentUser, at: `${date} 10:00` }));
