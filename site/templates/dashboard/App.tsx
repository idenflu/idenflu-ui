import * as React from "react";
import { AppFrame } from "../shared/AppFrame";
import { useExample, useLoad, useView, type Situations } from "../shared/hooks";
import { createDashboardApi, type DashboardApi } from "./api";
import { Overview } from "./Overview";
import { Tasks } from "./Tasks";

const views = [{ value: "overview", label: "현황" }, { value: "tasks", label: "승인 요청" }] as const;
type View = (typeof views)[number]["value"];

/** 승인 요청은 현황과 목록이 함께 보여 주므로 여기서 한 번만 조회합니다. */
function Dashboard({ api, view, onViewChange }: { api: DashboardApi; view: View; onViewChange: (view: View) => void }) {
  const tasks = useLoad(api.tasks);
  // 메뉴를 옮겨도 조회 조건을 유지합니다.
  const [days, setDays] = React.useState(7);
  const [branch, setBranch] = React.useState("all");
  return view === "overview"
    ? <Overview api={api} tasks={tasks} days={days} onDaysChange={setDays} branch={branch} onBranchChange={setBranch}
        onOpenTasks={() => onViewChange("tasks")} />
    : <Tasks api={api} tasks={tasks} />;
}

const coffee = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6ZM17 9h1.5a3 3 0 0 1 0 6H17M7 3l1 2m4-2 1 2M4 21h14" />
  </svg>
);

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createDashboardApi);
  // 현황을 다시 조회한 뒤 여는 지표 상세에서도 실패와 복구를 확인할 수 있습니다.
  const failing: Situations = {
    ...situations,
    failRead: () => {
      api.failRecords();
      situations.failRead();
    },
  };
  return (
    <AppFrame mark={coffee} service="오늘커피 본사" views={views} view={view} onViewChange={setView} situations={failing} surfaces>
      <Dashboard key={key} api={api} view={view} onViewChange={setView} />
    </AppFrame>
  );
}
