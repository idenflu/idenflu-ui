import * as React from "react";
import { type PlanPatch, type PlanPlace, type PlanTask } from "./data";
import { settlePatch, placeTask } from "./rules";
import type { PlanApi, PlanDamage, PlanSaveResult } from "./api";

/**
 * 저장 요청 한 번입니다. base는 편집을 시작할 때 화면에 있던 작업이고, 그 버전으로 충돌을 찾습니다. 저장할 때의
 * 최신 버전을 보내면 그사이 다른 편집자가 바꾼 값을 모르고 덮어씁니다.
 */
export type PlanEdit = { base: PlanTask; patch: PlanPatch; via: string; place?: PlanPlace };
export type PlanEditResult = PlanSaveResult | { type: "failed" };

/** 저장을 기다리는 변경을 최신 자료 위에 겹쳐 보여 줍니다. 실패하면 그 변경만 사라집니다. */
export function withPending(tasks: readonly PlanTask[], pending: readonly PlanEdit[]): readonly PlanTask[] {
  return pending.reduce<readonly PlanTask[]>((list, { base, patch, place }) => {
    const next = list.map((task) => (task.id === base.id ? { ...task, ...settlePatch(task, patch) } : task));
    return place ? placeTask(next, base.id, place) : next;
  }, tasks);
}

export function usePlan(api: PlanApi, onRemoteChange: (tasks: PlanTask[]) => void) {
  const [state, setState] = React.useState<{ tasks: PlanTask[] | null; failed: boolean; notice: string; damaged: PlanDamage }>({ tasks: null, failed: false, notice: "", damaged: null });
  const [pending, setPending] = React.useState<readonly PlanEdit[]>([]);
  const [reload, setReload] = React.useState(0);
  const tasks = React.useRef<PlanTask[] | null>(null);
  const saves = React.useRef(0);
  const remote = React.useRef(onRemoteChange);
  const mounted = React.useRef(false);
  React.useEffect(() => { remote.current = onRemoteChange; });

  const store = (next: PlanTask[]) => {
    tasks.current = next;
    setState((current) => ({ ...current, tasks: next, failed: false }));
  };
  const fetchPlan = React.useCallback(async (quiet: boolean, signal?: AbortSignal): Promise<void> => {
    const issued = saves.current;
    try {
      const loaded = await api.load(signal);
      if (!mounted.current || signal?.aborted) return;
      // 조회하는 사이 저장이 끝났으면 이 응답은 저장 전의 값일 수 있어 다시 조회합니다.
      if (issued !== saves.current) return fetchPlan(quiet, signal);
      const before = new Map(tasks.current?.map((task) => [task.id, task.version]));
      tasks.current = loaded.tasks;
      setState({ tasks: loaded.tasks, failed: false, notice: loaded.notice ?? "", damaged: loaded.damaged ?? null });
      if (quiet) remote.current(loaded.tasks.filter(({ id, version }) => before.get(id) !== version));
    } catch {
      // 뒤에서 하는 조회가 실패해도 보던 자료를 지우지 않습니다. 저장할 때 버전으로 다시 확인합니다.
      if (mounted.current && !quiet && !signal?.aborted) setState((current) => ({ ...current, failed: true }));
    }
  }, [api]);
  React.useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    void fetchPlan(false, controller.signal);
    const stop = api.subscribe?.(() => void fetchPlan(true));
    return () => { mounted.current = false; controller.abort(); stop?.(); };
  }, [api, fetchPlan, reload]);

  // 같은 작업을 이어서 바꾸면 앞의 저장이 끝난 뒤 보냅니다. 내 저장으로 오른 버전은 충돌이 아닙니다.
  const chains = React.useRef(new Map<string, Promise<unknown>>());
  const mine = React.useRef(new Map<string, number>());
  const edit = (change: PlanEdit): Promise<PlanEditResult> => {
    const { id } = change.base;
    setPending((current) => [...current, change]);
    const send = async (): Promise<PlanEditResult> => {
      let { version } = change.base;
      for (let next = mine.current.get(`${id}:${version}`); next; next = mine.current.get(`${id}:${version}`)) version = next;
      const result = await api.save({ id, patch: change.patch, version, via: change.via, place: change.place }).catch((): PlanEditResult => ({ type: "failed" }));
      saves.current += 1;
      if (!mounted.current) return result;
      setPending((current) => current.filter((item) => item !== change));
      if (result.type !== "saved" && result.type !== "conflict") return result;
      const current = result.type === "saved" ? result.task : result.latest;
      if (result.type === "saved" && current.version !== version) mine.current.set(`${id}:${version}`, current.version);
      // 이 작업 하나만 바꿉니다. 그사이 받은 다른 작업의 변경은 그대로 둡니다.
      const next = (tasks.current ?? []).map((task) => (task.id === id ? current : task));
      store(result.type === "saved" && change.place ? placeTask(next, id, change.place) : next);
      return result;
    };
    const request = (chains.current.get(id) ?? Promise.resolve()).then(send);
    chains.current.set(id, request);
    return request;
  };
  const create = async (values: Parameters<PlanApi["create"]>[0]): Promise<PlanEditResult> => {
    const result = await api.create(values).catch((): PlanEditResult => ({ type: "failed" }));
    saves.current += 1;
    if (mounted.current && result.type === "saved") store([...(tasks.current ?? []).filter(({ id }) => id !== result.task.id), result.task]);
    return result;
  };
  const shown = React.useMemo(() => state.tasks && withPending(state.tasks, pending), [state.tasks, pending]);
  return {
    /** 저장을 기다리는 변경까지 반영한 작업입니다. 처음 조회하기 전에는 null입니다. */
    tasks: shown, failed: state.failed, notice: state.notice, damaged: state.damaged,
    savingIds: React.useMemo(() => new Set(pending.map(({ base }) => base.id)), [pending]),
    latest: (id: string) => tasks.current?.find((task) => task.id === id) ?? null,
    retry: () => { setState((current) => ({ ...current, failed: false })); setReload((value) => value + 1); },
    repair: async (mode: "keep" | "reset") => { await api.repair?.(mode); await fetchPlan(false); },
    edit, create,
  };
}
