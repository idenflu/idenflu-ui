// The work data of the planning screen. An app keeps the types and reads the rest from its server.

export type PlanStatus = "todo" | "doing" | "review" | "done";
/** 저장하는 업무 데이터입니다. 배율, 열 너비 같은 보기 설정은 넣지 않습니다. */
export type PlanTask = {
  id: string; title: string; phase: string; status: PlanStatus; owner: string | null;
  start: string | null; end: string | null; progress: number; dependsOn: string[]; note: string;
  /** 저장할 때마다 서버가 바꿉니다. 저장 요청에 그대로 돌려보내 충돌을 찾습니다. */
  version: number;
};
export type PlanPatch = Partial<Pick<PlanTask, "title" | "phase" | "status" | "owner" | "start" | "end" | "progress" | "note">>;
export type PlanField = keyof PlanPatch;
/** 보드에서 놓은 자리입니다. 필터로 가려진 카드가 있어도 이웃한 카드의 ID로 원래 순서를 찾습니다. */
export type PlanPlace = { before: string | null; after: string | null };
export type PlanUser = { id: string; name: string; role: "manager" | "member" | "viewer" };
export type PlanFilters = { keyword: string; owner: string; phase: string };

/** 예제 날짜에 맞춘 오늘입니다. 앱에서는 지우고 GanttChart의 today도 생략합니다. */
export const planToday = "2026-12-28";
export const planPeople: Record<string, string> = { kim: "김민수", lee: "이서연", park: "박지훈", jung: "정수빈" };
export const planPhases: Record<string, string> = { plan: "기획", design: "디자인", build: "개발", launch: "출시" };
export const planStatuses: Record<PlanStatus, string> = { todo: "할 일", doing: "진행 중", review: "검토 중", done: "완료" };
export const planStatusColors = { todo: "neutral", doing: "info", review: "warning", done: "success" } as const;
export const planUsers: PlanUser[] = [
  { id: "kim", name: "김민수", role: "manager" },
  { id: "lee", name: "이서연", role: "member" },
  { id: "guest", name: "외부 열람자", role: "viewer" },
];

const sample = (
  id: string, title: string, phase: string, status: PlanStatus, owner: string | null,
  start: string | null, end: string | null, progress: number, dependsOn: string[] = [], note = "",
): PlanTask => ({ id, title, phase, status, owner, start, end, progress, dependsOn, note, version: 1 });

export const samplePlan: PlanTask[] = [
  sample("PLN-01", "고객 인터뷰와 요구 정리", "plan", "done", "kim", "2026-12-07", "2026-12-11", 100),
  sample("PLN-02", "개편 범위 확정", "plan", "done", "kim", "2026-12-14", "2026-12-16", 100, ["PLN-01"]),
  sample("PLN-03", "주문 화면 시안", "design", "review", "lee", "2026-12-17", "2026-12-24", 80, ["PLN-02"], "결제 수단 선택 영역을 다시 확인합니다."),
  sample("PLN-04", "알림 문구 정리", "design", "doing", "lee", "2026-12-21", "2026-12-30", 40, ["PLN-02"]),
  sample("PLN-05", "접근성 점검 기준 작성", "design", "todo", "jung", "2026-12-28", "2026-12-31", 0),
  sample("PLN-06", "주문 API 변경", "build", "doing", "park", "2026-12-21", "2027-01-08", 35, ["PLN-02"]),
  sample("PLN-07", "주문 화면 개발", "build", "todo", "park", "2027-01-11", "2027-01-20", 0, ["PLN-03", "PLN-06"]),
  sample("PLN-08", "알림 발송 연동", "build", "todo", "jung", "2027-01-04", "2027-01-08", 0, ["PLN-04"]),
  sample("PLN-09", "통합 테스트", "launch", "todo", "lee", "2027-01-21", "2027-01-27", 0, ["PLN-07", "PLN-08"]),
  sample("PLN-10", "운영 배포", "launch", "todo", "park", "2027-01-28", "2027-01-28", 0, ["PLN-09"]),
  sample("PLN-11", "사용자 안내문 발송", "launch", "todo", null, null, null, 0, ["PLN-10"], "배포일이 확정되면 일정을 정합니다."),
];
