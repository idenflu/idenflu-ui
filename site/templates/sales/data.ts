import { dateOf } from "../shared/format";

export type Stage = "lead" | "meeting" | "proposal" | "negotiation" | "won" | "lost";
export type OpenStage = Exclude<Stage, "won" | "lost">;
export type EventKind = "created" | "stage" | "assignee" | "activity" | "followup";
export type DealEvent = { id: string; at: string; by: string; kind: EventKind; text: string; note?: string };
export type FollowUp = { on: string; text: string };
export type Deal = {
  id: string;
  title: string;
  customer: string;
  columnId: Stage;
  assigneeId: string;
  /** 진행 중에는 예상 금액, 수주한 뒤에는 확정한 계약 금액입니다. 원 단위입니다. */
  amount: number;
  /** 계약을 기대하는 날입니다. */
  expectedOn: string;
  /** 고객과 약속한 다음 활동입니다. 마감하면 비웁니다. */
  next: FollowUp | null;
  /** 최근 기록이 앞에 옵니다. */
  events: DealEvent[];
};
export type DealInput = { title: string; customer: string; amount: string | null; expectedOn: string | null; assigneeId: string };
export type ActivityInput = { type: string; content: string; nextOn: string | null; nextText: string };
export type WonInput = { amount: string | null; note: string };
export type LostInput = { reason: string; note: string };

const options = (values: string[]) => values.map((value) => ({ value, label: value }));
export const reps = [
  { id: "kim", name: "김서연" },
  { id: "park", name: "박민재" },
  { id: "lee", name: "이도현" },
  { id: "han", name: "한서진" },
];
/** 화면을 보고 있는 영업 담당자입니다. 실제 앱에서는 로그인한 사람입니다. */
export const me = "김서연";
export const customers = options(["가온물류", "누리병원", "다온교육", "라온식품", "마루건설", "한빛전자"]);
export const activityTypes = options(["전화", "회의", "이메일"]);
export const lostReasons = options(["가격", "기능 부족", "경쟁사 선택", "도입 보류"]);

/** 지난 후속 활동이 항상 보이도록 오늘을 기준으로 날짜를 정합니다. */
export function createDeals(): Deal[] {
  const day = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return dateOf(date);
  };
  const rows: [id: string, title: string, customer: string, stage: Stage, rep: string, manwon: number, expected: number, next: [number, string] | null][] = [
    ["D-301", "배차 관리 도입", "가온물류", "lead", "kim", 1200, 60, [2, "담당 부서 확인 전화"]],
    ["D-302", "환자 안내 화면 개편", "누리병원", "lead", "park", 2400, 75, null],
    ["D-303", "수강생 앱 구축", "다온교육", "meeting", "kim", 3600, 45, [-1, "요구 사항 회의록 전달"]],
    ["D-304", "생산 이력 조회", "라온식품", "meeting", "lee", 1800, 50, [3, "공장 방문 일정 확인"]],
    ["D-305", "현장 점검 앱", "마루건설", "proposal", "park", 5200, 30, [1, "수정 제안서 발송"]],
    ["D-306", "부품 주문 연동", "한빛전자", "proposal", "han", 2900, 28, [-2, "견적 문의 답변"]],
    ["D-307", "창고 재고 연동", "가온물류", "negotiation", "kim", 4300, 14, [4, "계약 조건 회의"]],
    ["D-308", "예약 문자 발송", "누리병원", "won", "lee", 1500, -10, null],
    ["D-309", "출결 관리", "다온교육", "lost", "park", 900, -20, null],
  ];
  return rows.map(([id, title, customer, columnId, assigneeId, amount, expected, next], index) => {
    const by = reps.find((rep) => rep.id === assigneeId)!.name;
    const events: DealEvent[] = [{ id: `${id}-1`, at: `${day(-60 + index)} 10:00`, by, kind: "created", text: "영업 기회 등록" }];
    if (columnId !== "lead") events.unshift({ id: `${id}-2`, at: `${day(-30 + index)} 15:30`, by, kind: "activity", text: "회의", note: "현재 업무 방식과 필요한 기능을 확인했습니다." });
    if (columnId === "won") events.unshift({ id: `${id}-3`, at: `${day(-10)} 11:00`, by, kind: "stage", text: "협상 → 수주", note: "계약 금액 15,000,000원" });
    if (columnId === "lost") events.unshift({ id: `${id}-3`, at: `${day(-20)} 17:10`, by, kind: "stage", text: "제안 → 실주", note: "도입 보류" });
    return { id, title, customer, columnId, assigneeId, amount: amount * 10000, expectedOn: day(expected), next: next && { on: day(next[0]), text: next[1] }, events };
  });
}
