// How one person looks at the plan. It is stored apart from the tasks: clearing it never changes the
// work, and a broken value never stops the screen from opening.
import * as React from "react";
import type { DataGridSort, GanttChartScale } from "@idenflu/idf-ui-react";
import { defaultFilters, planPeople, planPhases, type PlanFilters } from "./plan";

export type PlanView = "gantt" | "board" | "list";
export type PlanViewSettings = {
  view: PlanView; scale: GanttChartScale;
  /** null이면 GanttChart의 기본 너비를 씁니다. */
  nameWidth: number | null;
  /** 접어 둔 보드의 열입니다. */
  collapsed: string[];
  hidden: string[]; widths: Record<string, number>; sort: DataGridSort[];
  filters: PlanFilters;
};
export const planViews: Record<PlanView, string> = { gantt: "간트 차트", board: "보드", list: "목록" };
export const planListColumns = ["title", "phase", "status", "progress", "owner", "start", "end", "note"];
export const defaultViewSettings: PlanViewSettings = {
  view: "gantt", scale: "fit", nameWidth: null, collapsed: [], hidden: ["note"], widths: {}, sort: [], filters: defaultFilters,
};
export const planViewKey = (userId: string) => `project-planning:view:v1:${encodeURIComponent(userId)}`;

const between = (value: unknown, min: number, max: number): value is number => typeof value === "number" && value >= min && value <= max;
const oneOf = <T extends string>(value: unknown, list: readonly T[], fallback: T): T => (list.includes(value as T) ? (value as T) : fallback);
const known = (value: unknown, list: readonly string[], fallback: string[]) =>
  Array.isArray(value) ? value.filter((item): item is string => list.includes(item)) : fallback;

/** 항목마다 따로 확인합니다. 없어진 열과 범위를 벗어난 값만 기본값으로 바꾸고 나머지는 유지합니다. */
export function parseViewSettings(text: string | null): { settings: PlanViewSettings; broken: boolean } {
  const base = defaultViewSettings;
  if (text === null) return { settings: base, broken: false };
  try {
    const saved = JSON.parse(text);
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) throw new Error("형식이 다릅니다.");
    const filters = saved.filters ?? {};
    const settings: PlanViewSettings = {
      view: oneOf(saved.view, ["gantt", "board", "list"], base.view),
      scale: oneOf(saved.scale, ["day", "week", "month", "quarter", "fit"], base.scale),
      nameWidth: between(saved.nameWidth, 96, 800) ? saved.nameWidth : null,
      collapsed: known(saved.collapsed, ["todo", "doing", "review", "done"], base.collapsed),
      hidden: known(saved.hidden, planListColumns.slice(1), base.hidden),
      widths: Object.fromEntries(Object.entries(saved.widths ?? {}).filter(([id, width]) => planListColumns.includes(id) && between(width, 40, 1200))) as Record<string, number>,
      sort: Array.isArray(saved.sort) ? saved.sort.flatMap((item: any): DataGridSort[] =>
        planListColumns.includes(item?.columnId) && (item.direction === "asc" || item.direction === "desc")
          ? [{ columnId: item.columnId, direction: item.direction }] : []) : base.sort,
      filters: {
        keyword: typeof filters.keyword === "string" ? filters.keyword.slice(0, 100) : "",
        owner: oneOf(filters.owner, ["all", "none", ...Object.keys(planPeople)], "all"),
        phase: oneOf(filters.phase, ["all", ...Object.keys(planPhases)], "all"),
      },
    };
    return { settings, broken: false };
  } catch {
    return { settings: base, broken: true };
  }
}

/** 사용자마다 이 브라우저에 저장합니다. 여러 기기에서 같은 보기를 쓰려면 저장 위치를 서버로 바꿉니다. */
export function usePlanViewSettings(userId: string) {
  const [initial] = React.useState(() => {
    try {
      return { ...parseViewSettings(window.localStorage.getItem(planViewKey(userId))), blocked: false };
    } catch {
      return { settings: defaultViewSettings, broken: false, blocked: true };
    }
  });
  const [settings, setSettings] = React.useState(initial.settings);
  const [notice, setNotice] = React.useState<"" | "broken" | "blocked">(initial.blocked ? "blocked" : initial.broken ? "broken" : "");
  const latest = React.useRef(settings);
  const store = (work: (storage: Storage) => void) => {
    try {
      work(window.localStorage);
      setNotice("");
    } catch {
      setNotice("blocked");
    }
  };
  const update = (change: Partial<PlanViewSettings>) => {
    latest.current = { ...latest.current, ...change };
    setSettings(latest.current);
    store((storage) => storage.setItem(planViewKey(userId), JSON.stringify(latest.current)));
  };
  const reset = () => {
    latest.current = defaultViewSettings;
    setSettings(defaultViewSettings);
    store((storage) => storage.removeItem(planViewKey(userId)));
  };
  return { settings, update, reset, notice };
}
