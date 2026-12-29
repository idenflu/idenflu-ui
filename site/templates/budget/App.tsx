import * as React from "react";
import { Skeleton } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { useExample, useLoad, useView } from "../shared/hooks";
import { createBudgetApi, type BudgetApi } from "./api";
import { year } from "./data";
import { History } from "./History";
import { Plan, initialPlan } from "./Plan";

const views = [{ value: "plan", label: "예산 현황" }, { value: "history", label: "변경 이력" }] as const;
type View = (typeof views)[number]["value"];

function BudgetScreen({ api, view }: { api: BudgetApi; view: View }) {
  const budget = useLoad(api.load);
  // 변경 이력을 보고 돌아와도 고른 조직과 펼친 상태가 이어집니다.
  const [plan, setPlan] = React.useState(initialPlan);
  return (
    <>
      <PageHead title={view === "plan" ? `${year}년 예산` : "변경 이력"}
        description={view === "plan" ? "상위 조직의 한도 안에서 팀 예산을 나누고 집행한 금액을 등록합니다." : "예산을 나누거나 집행한 기록을 최신순으로 확인합니다."} />
      {budget.loading && <Skeleton shape="rounded" height={480} />}
      {budget.failed && <LoadError target="예산을" onRetry={budget.reload} />}
      {budget.data && (view === "plan"
        ? <Plan api={api} budget={budget.data} state={plan} onStateChange={setPlan} onChange={budget.replace} />
        : <History budget={budget.data} />)}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createBudgetApi);
  return (
    <AppFrame service="예산 관리" views={views} view={view} onViewChange={setView} situations={situations}>
      <BudgetScreen key={key} api={api} view={view} />
    </AppFrame>
  );
}
