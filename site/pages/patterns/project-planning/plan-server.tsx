// A mock of the planning server. It lives in localStorage, so two tabs of this browser edit the
// same plan. An app replaces createPlanServer with its own API; the screen only knows PlanApi.
import {
  changedPatch, editableFields, ownerName, patchProblem, placeTask, planItems, planPeople, planPhases, planStatuses, planValues,
  sameItem, samplePlan, settlePatch,
  type PlanItem, type PlanPatch, type PlanPlace, type PlanTask, type PlanUser, type PlanValues,
} from "./plan";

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
/** 통신에 실패하면 오류를 던집니다. */
export type PlanApi = {
  /** damaged는 읽지 못한 항목이 있을 때만 있습니다. 이 동안에는 저장을 거절합니다. */
  load: () => Promise<{ tasks: PlanTask[]; notice: string; damaged: PlanDamage }>;
  /** keep은 읽은 작업만 남기고, reset은 처음 데이터로 바꿉니다. 이때 비로소 손상된 원문을 지웁니다. */
  repair: (mode: "keep" | "reset") => Promise<void>;
  history: () => Promise<PlanChange[]>;
  save: (request: PlanSaveRequest) => Promise<PlanSaveResult>;
  create: (values: PlanValues) => Promise<PlanSaveResult>;
  /** 다른 탭이나 편집자가 저장하면 호출합니다. 앱에서는 WebSocket이나 주기적인 조회로 바꿉니다. */
  subscribe: (onChange: () => void) => () => void;
};
export type PlanOutcome = "normal" | "loadError" | "saveError" | "conflict";

type PlanStore = { tasks: PlanTask[]; history: PlanChange[] };
export const planDataKey = "project-planning:data:v1";
const planHistoryLimit = 100;
const damagedReason = "저장된 데이터에 읽을 수 없는 항목이 있습니다. 계속할 방법을 먼저 고르세요.";

const isText = (value: unknown): value is string => typeof value === "string";
/** in 연산자는 constructor처럼 물려받은 이름도 통과시킵니다. 직접 정의한 값만 인정합니다. */
const ownKey = (names: object, value: unknown) => isText(value) && Object.prototype.hasOwnProperty.call(names, value);
/** 2월 31일처럼 형식만 맞는 날짜는 거릅니다. */
const isDateOrNull = (value: unknown) => {
  if (value === null) return true;
  const time = isText(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(`${value}T00:00:00Z`) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
};
/** 화면과 저장 규칙이 전제하는 값인지 확인합니다. 상태와 맞지 않는 진행률, 뒤집힌 기간도 거릅니다. */
const isPlanValues = (value: any): value is PlanValues => !!value && typeof value === "object" && isText(value.title) && !!value.title.trim() &&
  ownKey(planPhases, value.phase) && ownKey(planStatuses, value.status) && (value.owner === null || ownKey(planPeople, value.owner)) &&
  isDateOrNull(value.start) && isDateOrNull(value.end) && !(value.start && value.end && value.end < value.start) &&
  Number.isInteger(value.progress) && value.progress >= 0 && value.progress <= 100 &&
  (value.progress === 100) === (value.status === "done") && (value.status !== "todo" || value.progress === 0) && isText(value.note);
const isPlanTask = (value: any): value is PlanTask => isPlanValues(value) && isText((value as PlanTask).id) && !!(value as PlanTask).id &&
  Number.isSafeInteger((value as PlanTask).version) && (value as PlanTask).version > 0 &&
  Array.isArray((value as PlanTask).dependsOn) && (value as PlanTask).dependsOn.every(isText);
const isPlanChange = (value: any): value is PlanChange => !!value && [value.id, value.taskId, value.title, value.at, value.by, value.via].every(isText) &&
  !Number.isNaN(Date.parse(value.at)) && Array.isArray(value.items) && value.items.every((key: unknown) => planItems.some((item) => item.key === key)) &&
  isPlanValues(value.from) && isPlanValues(value.to);
/** 같은 ID가 둘이면 저장할 때 두 건이 함께 바뀌므로 먼저 나온 항목만 남깁니다. */
const uniqueById = <T extends { id: string }>(items: readonly T[]) => {
  const seen = new Set<string>();
  return items.filter(({ id }) => !seen.has(id) && !!seen.add(id));
};

/** 읽을 수 있는 항목만 남기고 뺀 건수를 알려 줍니다. 전체를 읽을 수 없으면 null입니다. */
export function parsePlanStore(text: string): (PlanStore & { dropped: number }) | null {
  try {
    const saved = JSON.parse(text);
    if (!Array.isArray(saved?.tasks) || !Array.isArray(saved.history)) return null;
    const tasks = uniqueById((saved.tasks as unknown[]).filter(isPlanTask)), history = uniqueById((saved.history as unknown[]).filter(isPlanChange));
    return { tasks, history, dropped: saved.tasks.length - tasks.length + saved.history.length - history.length };
  } catch {
    return null;
  }
}

export function createPlanServer(onOutcomeUsed: () => void = () => {}) {
  let memory: PlanStore = { tasks: samplePlan, history: [] };
  /** 브라우저 저장소를 쓸 수 없으면 false입니다. 이 화면은 동작하지만 다른 탭과 이어지지 않습니다. */
  let shared = true;
  /** 저장된 원문에 읽을 수 없는 내용이 있습니다. 사용자가 고를 때까지 원문을 덮어쓰지 않습니다. */
  let damaged: PlanDamage = null;
  const listeners = new Set<() => void>();
  const announce = () => listeners.forEach((listener) => listener());

  const write = (store: PlanStore) => {
    memory = store;
    try {
      window.localStorage.setItem(planDataKey, JSON.stringify(store));
      shared = true;
    } catch {
      shared = false;
    }
  };
  const read = (): PlanStore => {
    if (!shared) return memory;
    let text: string | null;
    try {
      text = window.localStorage.getItem(planDataKey);
    } catch {
      shared = false;
      return memory;
    }
    const store = text === null ? { tasks: samplePlan, history: [], dropped: 0 } : parsePlanStore(text);
    damaged = !store ? { dropped: null } : store.dropped ? { dropped: store.dropped } : null;
    memory = { tasks: store?.tasks ?? [], history: store?.history ?? [] };
    return memory;
  };
  /** 두 탭이 동시에 저장해도 버전 비교와 저장 사이에 다른 탭이 끼어들지 않게 합니다. */
  const exclusive = <T,>(work: () => T): Promise<T> => {
    const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
    return locks ? (locks.request("project-planning", async () => work()) as Promise<T>) : Promise.resolve().then(work);
  };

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
  /** 다른 편집자의 저장입니다. 담당자와 메모를 바꾸고, 진행 중인 작업이면 진행률도 올립니다. */
  const saveAsRival = (id: string) => {
    const task = read().tasks.find((item) => item.id === id);
    if (!task || damaged) return null;
    const owner = task.owner === "park" ? "jung" : "park", moving = task.status === "doing" || task.status === "review";
    return apply(task, {
      owner, note: `${ownerName(owner)} 님에게 넘겨 일정을 확인합니다.`, ...(moving && { progress: Math.min(95, task.progress + 5) }),
    }, "박지훈", "다른 편집자");
  };

  const server = {
    /** 다음에 해당하는 요청 한 번에만 적용합니다. */
    next: "normal" as PlanOutcome,
    /** 화면을 연 채 다른 편집자가 저장한 상황입니다. */
    rival(id: string) {
      return exclusive(() => {
        const task = saveAsRival(id);
        announce();
        return task;
      });
    },
    reset(tasks: PlanTask[] = samplePlan) {
      // 다른 탭에서 편집하던 버전과 겹치지 않게 이어서 셉니다.
      const version = read().tasks.reduce((highest, task) => Math.max(highest, task.version), 0) + 1;
      write({ tasks: tasks.map((task) => ({ ...task, version })), history: [] });
    },
    as(user: PlanUser): PlanApi {
      const answer = async <T,>(kind: "load" | "save", work: (outcome: PlanOutcome) => T): Promise<T> => {
        const applies = kind === "load" ? server.next === "loadError" : server.next === "saveError" || server.next === "conflict";
        const outcome = applies ? server.next : "normal";
        if (applies) {
          server.next = "normal";
          onOutcomeUsed();
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
        if (outcome === "loadError" || outcome === "saveError") throw new Error("일시적인 오류");
        return exclusive(() => work(outcome));
      };
      return {
        load: () => answer("load", () => {
          const { tasks } = read();
          return {
            tasks,
            notice: shared ? "" : "브라우저 저장소를 쓸 수 없어 이 화면에서만 바뀝니다. 새로 고치면 처음 데이터로 돌아갑니다.",
            damaged,
          };
        }),
        history: () => answer("load", () => read().history),
        save: ({ id, patch, version, via, place }) => answer("save", (outcome): PlanSaveResult => {
          if (outcome === "conflict") saveAsRival(id);
          const { tasks } = read(), task = tasks.find((item) => item.id === id);
          if (damaged) return { type: "rejected", reason: damagedReason };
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
        }),
        create: (values) => answer("save", (): PlanSaveResult => {
          if (user.role !== "manager") return { type: "rejected", reason: `${user.name} 님은 작업을 추가할 권한이 없습니다.` };
          const store = read();
          if (damaged) return { type: "rejected", reason: damagedReason };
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
        }),
        repair: (mode) => exclusive(() => {
          const { tasks, history } = read();
          if (mode === "keep") write({ tasks, history });
          else server.reset();
          damaged = null;
        }),
        subscribe(onChange) {
          // storage 이벤트는 같은 주소를 연 다른 탭에서만 발생합니다.
          const onStorage = (event: StorageEvent) => { if (event.key === planDataKey || event.key === null) onChange(); };
          listeners.add(onChange);
          window.addEventListener("storage", onStorage);
          return () => {
            listeners.delete(onChange);
            window.removeEventListener("storage", onStorage);
          };
        },
      };
    },
  };
  return server;
}
export type PlanServer = ReturnType<typeof createPlanServer>;
