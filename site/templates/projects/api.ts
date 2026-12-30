import { respond } from "../shared/server";
import { samplePlan, type PlanPatch, type PlanPlace, type PlanTask, type PlanUser } from "./data";
import {
  changedPatch, editableFields, ownerName, patchProblem, placeTask, planItems, planValues, sameItem, settlePatch,
  type PlanItem, type PlanValues,
} from "./rules";

/** 작업 하나를 한 번 저장한 기록입니다. 복구할 수 있도록 바뀌기 전의 값도 남깁니다. */
export type PlanChange = {
  id: string; taskId: string; title: string; at: string; by: string;
  /** 간트 차트, 보드, 목록, 상세, 복구 중 바꾼 곳입니다. */
  via: string;
  items: PlanItem[]; from: PlanValues; to: PlanValues;
};
export type PlanSaveResult =
  | { type: "saved"; task: PlanTask }
  /** 다른 편집자가 먼저 저장했습니다(HTTP 409나 412). 아무것도 바꾸지 않고 최신 자료를 돌려줍니다. */
  | { type: "conflict"; latest: PlanTask }
  /** 권한이나 업무 규칙 때문에 거절했습니다(HTTP 403이나 422). */
  | { type: "rejected"; reason: string };
export type PlanSaveRequest = { id: string; patch: PlanPatch; version: number; via: string; place?: PlanPlace };
/** dropped는 뺀 항목 수이고, 전체를 읽지 못했으면 null입니다. */
export type PlanDamage = { dropped: number | null } | null;
/** 화면이 아는 서버입니다. 통신에 실패하면 오류를 던집니다. */
export type PlanApi = {
  /** 보관한 자료 일부를 읽지 못하면 damaged로 알립니다. 이 동안에는 저장을 거절합니다. */
  load: (signal?: AbortSignal) => Promise<{ tasks: PlanTask[]; notice?: string; damaged?: PlanDamage }>;
  /** keep은 읽은 작업만 남기고, reset은 처음 데이터로 바꿉니다. damaged를 반환하는 서버에만 필요합니다. */
  repair?: (mode: "keep" | "reset") => Promise<void>;
  history: () => Promise<PlanChange[]>;
  save: (request: PlanSaveRequest) => Promise<PlanSaveResult>;
  create: (values: PlanValues) => Promise<PlanSaveResult>;
  /** 다른 편집자가 저장하면 호출합니다. 앱에서는 WebSocket이나 주기적인 조회로 연결합니다. */
  subscribe?: (onChange: () => void) => () => void;
};

export type PlanStore = { tasks: PlanTask[]; history: PlanChange[] };
const planHistoryLimit = 100;

/**
 * 서버가 저장하는 규칙입니다. 버전, 권한과 업무 규칙을 확인하고 이력을 남깁니다. 자료를 보관하는 곳은 read와
 * write로 받습니다. 실제 서버에서는 버전 비교와 저장을 한 번의 갱신으로 처리합니다.
 */
export function createPlanOffice(read: () => PlanStore, write: (store: PlanStore) => void) {
  const record = (store: PlanStore, before: PlanTask, after: PlanTask, by: string, via: string): PlanStore => {
    const from = planValues(before), to = planValues(after);
    const items = planItems.filter(({ fields }) => !sameItem(fields, from, to)).map(({ key }) => key);
    const entry: PlanChange = { id: `${after.id}:${after.version}`, taskId: after.id, title: after.title, at: new Date().toISOString(), by, via, items, from, to };
    return { ...store, history: items.length ? [entry, ...store.history].slice(0, planHistoryLimit) : store.history };
  };
  const apply = (task: PlanTask, patch: PlanPatch, by: string, via: string) => {
    const store = read(), after: PlanTask = { ...task, ...patch, version: task.version + 1 };
    write(record({ ...store, tasks: store.tasks.map((item) => (item.id === task.id ? after : item)) }, task, after, by, via));
    return after;
  };
  return {
    save(user: PlanUser, { id, patch, version, via, place }: PlanSaveRequest): PlanSaveResult {
      const { tasks } = read(), task = tasks.find((item) => item.id === id);
      if (!task) return { type: "rejected", reason: "다른 편집자가 지운 작업입니다." };
      // 권한과 규칙은 화면에서 막았더라도 서버에서 다시 확인합니다.
      const settled = settlePatch(task, patch), reason = patchProblem(task, settled, tasks, user);
      const changes = Object.keys(changedPatch(planValues(task), planValues({ ...task, ...settled }))).length > 0;
      // 편집을 시작한 버전과 다르면 규칙을 따지기 전에 최신 값을 보여 줍니다.
      if (Object.keys(patch).length && task.version !== version) return { type: "conflict", latest: task };
      if (reason) return { type: "rejected", reason };
      if (place && !editableFields(task, user).includes("status")) return { type: "rejected", reason: `${user.name} 님은 이 작업을 옮길 권한이 없습니다.` };
      // 같은 열 안의 순서는 업무 내용이 아니므로 버전과 이력을 바꾸지 않습니다.
      const saved = changes ? apply(task, settled, user.name, via) : task;
      if (place) {
        const store = read();
        write({ ...store, tasks: placeTask(store.tasks, id, place) });
      }
      return { type: "saved", task: saved };
    },
    create(user: PlanUser, values: PlanValues): PlanSaveResult {
      if (user.role !== "manager") return { type: "rejected", reason: `${user.name} 님은 작업을 추가할 권한이 없습니다.` };
      const store = read();
      const last = Math.max(0, ...store.tasks.map(({ id }) => Number(id.replace(/\D/g, "")) || 0));
      const base = { status: "todo", progress: 0 } as const;
      const task: PlanTask = {
        ...values, ...settlePatch(base, { status: values.status, progress: values.progress }),
        id: `PLN-${String(last + 1).padStart(2, "0")}`, dependsOn: [], version: 1,
      };
      const reason = patchProblem({ ...task, status: "todo" }, planValues(task), store.tasks, user);
      if (reason) return { type: "rejected", reason };
      write({ ...store, tasks: [...store.tasks, task] });
      return { type: "saved", task };
    },
    /** 예제에서 다른 편집자의 저장을 흉내 냅니다. 담당자와 메모를 바꾸고, 진행 중인 작업이면 진행률도 올립니다. */
    saveAsRival(id: string) {
      const task = read().tasks.find((item) => item.id === id);
      if (!task) return null;
      const owner = task.owner === "park" ? "jung" : "park", moving = task.status === "doing" || task.status === "review";
      return apply(task, {
        owner, note: `${ownerName(owner)} 님에게 넘겨 일정을 확인합니다.`, ...(moving && { progress: Math.min(95, task.progress + 5) }),
      }, "박지훈", "다른 편집자");
    },
  };
}

export function createProjectsApi(empty: boolean) {
  let store: PlanStore = { tasks: empty ? [] : structuredClone(samplePlan), history: [] };
  let contested = false;
  const office = createPlanOffice(() => store, (next) => { store = next; });
  return {
    /** 다음에 저장하는 작업을 다른 편집자가 먼저 바꾼 상황으로 만듭니다. */
    contestNext: () => { contested = true; },
    /** 실제 앱에서는 서버가 로그인한 사용자를 확인하므로 user를 보내지 않습니다. */
    as: (user: PlanUser): PlanApi => ({
      load: (signal) => respond("read", () => ({ tasks: store.tasks }), signal),
      history: () => respond("read", () => store.history),
      save: (request) => respond("write", () => {
        if (contested) office.saveAsRival(request.id);
        contested = false;
        return office.save(user, request);
      }),
      create: (values) => respond("write", () => office.create(user, values)),
    }),
  };
}

export type ProjectsApi = ReturnType<typeof createProjectsApi>;
