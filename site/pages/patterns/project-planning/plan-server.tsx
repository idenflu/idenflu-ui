// A mock of the planning server for this document. It lives in localStorage, so two tabs of this browser
// edit the same plan. The saving rules are the ones of the project template; an app replaces both with its own API.
import { createPlanOffice, type PlanApi, type PlanChange, type PlanDamage, type PlanSaveResult, type PlanStore } from "../../../templates/projects/api";
import { planPeople, planPhases, planStatuses, samplePlan, type PlanTask, type PlanUser } from "../../../templates/projects/data";
import { planItems, type PlanValues } from "../../../templates/projects/rules";
import type { PlanViewStorage } from "../../../templates/projects/view-settings";

export type PlanOutcome = "normal" | "loadError" | "saveError" | "conflict";

export const planDataKey = "project-planning:data:v1";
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

  const office = createPlanOffice(read, write);
  const saveAsRival = (id: string) => {
    read();
    return damaged ? null : office.saveAsRival(id);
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
        save: (request) => answer("save", (outcome): PlanSaveResult => {
          if (outcome === "conflict") saveAsRival(request.id);
          read();
          return damaged ? { type: "rejected", reason: damagedReason } : office.save(user, request);
        }),
        create: (values) => answer("save", (): PlanSaveResult => {
          read();
          return damaged ? { type: "rejected", reason: damagedReason } : office.create(user, values);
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

export const planViewKey = (userId: string) => `project-planning:view:v1:${encodeURIComponent(userId)}`;
/** 보기 설정을 사용자마다 이 브라우저에 둡니다. 여러 기기에서 같은 보기를 쓰려면 저장 위치를 서버로 바꿉니다. */
export const browserStorage: PlanViewStorage = {
  read: (userId) => window.localStorage.getItem(planViewKey(userId)),
  write: (userId, text) => window.localStorage.setItem(planViewKey(userId), text),
  clear: (userId) => window.localStorage.removeItem(planViewKey(userId)),
};
