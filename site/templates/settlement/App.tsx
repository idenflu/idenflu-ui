import * as React from "react";
import { ChartBarIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame } from "../shared/AppFrame";
import { useExample, useView } from "../shared/hooks";
import { createSettlementApi } from "./api";
import { Closings } from "./Closings";
import { periods } from "./data";
import { Reconcile, type Conditions } from "./Reconcile";

const views = [{ value: "reconcile", label: "대사" }, { value: "closings", label: "월별 마감" }] as const;
type View = (typeof views)[number]["value"];
const initial: Conditions = { period: periods[0].id, partner: "all", show: "all" };

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createSettlementApi);
  // 월별 마감을 보고 돌아오거나 조회에 실패해도 고르던 기간과 조건에서 이어집니다.
  const [conditions, setConditions] = React.useState(initial);
  const startOver = (start: () => void) => () => {
    setConditions(initial);
    start();
  };
  return (
    <AppFrame service="매출 정산" views={views} view={view} onViewChange={setView} surfaces mark={<ChartBarIcon />}
      situations={{ ...situations, showEmpty: startOver(situations.showEmpty), restore: startOver(situations.restore) }}>
      {view === "reconcile"
        ? <Reconcile key={key} api={api} conditions={conditions} onConditionsChange={setConditions} />
        : <Closings key={key} api={api} onOpen={(period) => { setConditions({ ...initial, period }); setView("reconcile"); }} />}
    </AppFrame>
  );
}
