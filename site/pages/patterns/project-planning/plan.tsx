// The work data of the planning screen and the rules every view shares. No view keeps a copy of a
// task: the Gantt chart, the board and the list each send a patch that these functions check.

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
/** 완료한 작업을 다시 열 때의 진행률입니다. 100%로 두면 상태와 맞지 않습니다. */
export const reopenedProgress = 90;

export const planPeople: Record<string, string> = { kim: "김민수", lee: "이서연", park: "박지훈", jung: "정수빈" };
export const planPhases: Record<string, string> = { plan: "기획", design: "디자인", build: "개발", launch: "출시" };
export const planStatuses: Record<PlanStatus, string> = { todo: "할 일", doing: "진행 중", review: "검토 중", done: "완료" };
export const planStatusColors = { todo: "neutral", doing: "info", review: "warning", done: "success" } as const;
export const planUsers: PlanUser[] = [
  { id: "kim", name: "김민수", role: "manager" },
  { id: "lee", name: "이서연", role: "member" },
  { id: "guest", name: "외부 열람자", role: "viewer" },
];
export const defaultFilters: PlanFilters = { keyword: "", owner: "all", phase: "all" };

export const planOptions = (names: Record<string, string>) => Object.entries(names).map(([value, label]) => ({ value, label }));
export const ownerName = (id: string | null) => (id ? planPeople[id] ?? id : "담당자 없음");
export const periodText = ({ start, end }: Pick<PlanTask, "start" | "end">) =>
  start && end ? (start === end ? start : `${start} ~ ${end}`) : start ? `${start} 시작` : end ? `${end} 종료` : "일정 미정";

/** 관리자는 모두, 담당자는 자기 작업의 상태·진행률·메모만 바꿉니다. 서버도 같은 규칙으로 거절합니다. */
export function editableFields(task: Pick<PlanTask, "owner">, user: PlanUser): readonly PlanField[] {
  if (user.role === "manager") return ["title", "phase", "status", "owner", "start", "end", "progress", "note"];
  return user.role === "member" && task.owner === user.id ? ["status", "progress", "note"] : [];
}

export const isOverdue = (task: PlanTask) => task.status !== "done" && !!task.end && task.end < planToday;
export const unfinishedBefore = (task: Pick<PlanTask, "dependsOn">, tasks: readonly PlanTask[]) =>
  tasks.filter((other) => task.dependsOn.includes(other.id) && other.status !== "done");

/**
 * 완료는 100%, 할 일은 0%입니다. 상태와 진행률 중 하나만 바꾸면 나머지를 맞추고, 둘을 함께 바꾸면 상태를
 * 따릅니다. 간트 차트, 보드, 목록과 상세가 모두 이 함수를 거쳐 같은 결과를 냅니다.
 */
export function settlePatch(task: Pick<PlanTask, "status" | "progress">, patch: PlanPatch): PlanPatch {
  const progress = patch.progress === undefined ? task.progress : Math.round(Math.min(100, Math.max(0, patch.progress)));
  let status = patch.status ?? task.status;
  if (patch.status === undefined && patch.progress !== undefined) {
    if (progress === 100) status = "done";
    else if (status === "done" || (status === "todo" && progress > 0)) status = "doing";
  }
  const settled = status === "done" ? 100 : status === "todo" ? 0 : progress === 100 ? reopenedProgress : progress;
  const next: PlanPatch = { ...patch };
  if (status !== task.status || patch.status !== undefined) next.status = status;
  if (settled !== task.progress || patch.progress !== undefined) next.progress = settled;
  return next;
}

/** 저장할 수 없는 이유입니다. 화면의 안내와 서버의 거절에 함께 씁니다. */
export function patchProblem(task: PlanTask, patch: PlanPatch, tasks: readonly PlanTask[], user: PlanUser): string {
  const next = { ...task, ...patch }, allowed = editableFields(task, user);
  const changed = (Object.keys(patch) as PlanField[]).filter((name) => patch[name] !== task[name]);
  if (changed.some((name) => !allowed.includes(name))) return `${user.name} 님은 이 항목을 바꿀 권한이 없습니다.`;
  if (!next.title.trim()) return "작업 이름을 입력하세요.";
  if (next.start && next.end && next.end < next.start) return "종료일은 시작일보다 빠를 수 없습니다.";
  if (next.status === "done" && task.status !== "done") {
    const waiting = unfinishedBefore(task, tasks);
    if (waiting.length) return `먼저 끝나야 하는 작업이 남았습니다: ${waiting.map(({ title }) => title).join(", ")}`;
  }
  return "";
}

/** 카드를 놓은 자리의 이웃을 기준으로 전체 목록의 순서를 바꿉니다. 다른 작업의 순서는 유지합니다. */
export function placeTask(tasks: readonly PlanTask[], id: string, place: PlanPlace): PlanTask[] {
  const task = tasks.find((item) => item.id === id);
  if (!task) return [...tasks];
  const rest = tasks.filter((item) => item !== task);
  const before = rest.findIndex((item) => item.id === place.before), after = rest.findIndex((item) => item.id === place.after);
  rest.splice(before >= 0 ? before : after >= 0 ? after + 1 : rest.length, 0, task);
  return rest;
}

/** 보드가 돌려준 목록에서 옮긴 카드의 이웃을 읽습니다. */
export function placeInColumn(cards: readonly { id: string; columnId: string }[], id: string): PlanPlace {
  const columnId = cards.find((card) => card.id === id)?.columnId;
  const column = cards.filter((card) => card.columnId === columnId), at = column.findIndex((card) => card.id === id);
  return { before: column[at + 1]?.id ?? null, after: column[at - 1]?.id ?? null };
}

type ScheduledTask = { start?: string | null; end?: string | null; progress?: number | null };
/**
 * 간트 차트에서 바꾼 작업 하나의 날짜와 진행률만 고릅니다. onTasksChange가 함께 주는 전체 목록은 끌기 시작한
 * 때의 값일 수 있어 쓰지 않습니다. 목록을 그대로 저장하면 그사이 다른 편집자가 바꾼 작업이 되돌아갑니다.
 */
export function schedulePatch(previous: ScheduledTask, next: ScheduledTask): PlanPatch {
  const patch: PlanPatch = {};
  if ((next.start ?? null) !== (previous.start ?? null)) patch.start = next.start ?? null;
  if ((next.end ?? null) !== (previous.end ?? null)) patch.end = next.end ?? null;
  if (typeof next.progress === "number" && next.progress !== previous.progress) patch.progress = next.progress;
  return patch;
}

const searchable = (text: string) => text.toLowerCase().replace(/\s+/g, "");
export const filterPlan = (tasks: readonly PlanTask[], { keyword, owner, phase }: PlanFilters) => tasks.filter((task) =>
  searchable(`${task.id} ${task.title}`).includes(searchable(keyword)) &&
  (owner === "all" || (task.owner ?? "none") === owner) && (phase === "all" || task.phase === phase));

/** 간트 차트와 목록은 등록한 순서로, 보드는 저장한 카드 순서로 표시합니다. */
export const planOrder = (tasks: readonly PlanTask[]) => [...tasks].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));

export function planSummary(tasks: readonly PlanTask[]) {
  const done = tasks.filter(({ status }) => status === "done").length;
  return {
    total: tasks.length, done, overdue: tasks.filter(isOverdue).length,
    progress: tasks.length ? Math.round(tasks.reduce((sum, task) => sum + task.progress, 0) / tasks.length) : 0,
  };
}

/** 비교하고 복구하는 단위입니다. 함께 맞아야 하는 상태·진행률과 시작일·종료일은 나누지 않습니다. */
export type PlanItem = "title" | "phase" | "owner" | "state" | "period" | "note";
export const planItems: { key: PlanItem; label: string; fields: PlanField[]; text: (task: PlanValues) => string }[] = [
  { key: "title", label: "작업 이름", fields: ["title"], text: ({ title }) => title },
  { key: "phase", label: "단계", fields: ["phase"], text: ({ phase }) => planPhases[phase] ?? phase },
  { key: "owner", label: "담당자", fields: ["owner"], text: ({ owner }) => ownerName(owner) },
  { key: "state", label: "상태와 진행률", fields: ["status", "progress"], text: ({ status, progress }) => `${planStatuses[status]} ${progress}%` },
  { key: "period", label: "기간", fields: ["start", "end"], text: periodText },
  { key: "note", label: "메모", fields: ["note"], text: ({ note }) => note || "비어 있음" },
];
export type PlanValues = Required<PlanPatch>;
export const planValues = ({ title, phase, status, owner, start, end, progress, note }: PlanValues): PlanValues =>
  ({ title, phase, status, owner, start, end, progress, note });
export const sameItem = (fields: readonly PlanField[], a: PlanValues, b: PlanValues) => fields.every((name) => a[name] === b[name]);
export const pickFields = (values: PlanValues, fields: readonly PlanField[]): PlanPatch =>
  Object.fromEntries(fields.map((name) => [name, values[name]]));
/** 실제로 달라진 항목만 저장 요청에 담습니다. */
export const changedPatch = (from: PlanValues, to: PlanValues): PlanPatch =>
  pickFields(to, planItems.flatMap(({ fields }) => (sameItem(fields, from, to) ? [] : fields)));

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
