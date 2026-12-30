import * as React from "react";
import { Button, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { ChartLineIcon, PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead, useEnhancedLayout } from "../shared/AppFrame";
import { useExample, useLoad, useView } from "../shared/hooks";
import { createSalesApi, type SalesApi } from "./api";
import { Customers } from "./Customers";
import { customers, type Deal } from "./data";
import { DealDialog } from "./Dialogs";
import { DealDrawer } from "./DealDrawer";
import { Pipeline, type PipelineFilter } from "./Pipeline";

const views = [{ value: "pipeline", label: "파이프라인" }, { value: "customers", label: "고객별 활동" }] as const;
type View = (typeof views)[number]["value"];

function Deals({ api, view, initial, creating, onCreatingChange }: { api: SalesApi; view: View; initial: Deal[]; creating: boolean; onCreatingChange: (creating: boolean) => void }) {
  const toast = useToast();
  const [deals, setDeals] = React.useState(initial);
  const [filter, setFilter] = React.useState<PipelineFilter>({ query: "", assignee: "" });
  const [customer, setCustomer] = React.useState(customers[0].value);
  const [opened, setOpened] = React.useState<string | null>(null);
  const [returned, setReturned] = React.useState<string | null>(null);
  const settle = React.useCallback(() => setReturned(null), []);
  /** 여러 카드를 동시에 저장해도 응답이 서로를 덮어쓰지 않게 바뀐 기회만 반영합니다. */
  const put = (changed: Deal[]) => setDeals((current) => current.map((deal) => changed.find((item) => item.id === deal.id) ?? deal));
  const shared = { deals, onOpen: setOpened, returned, onReturned: settle };
  return (
    <>
      {view === "pipeline"
        ? <Pipeline {...shared} api={api} filter={filter} onFilterChange={setFilter} onSaved={put} onCreate={() => onCreatingChange(true)} />
        : <Customers {...shared} customer={customer} onCustomerChange={setCustomer} />}
      <DealDrawer api={api} deals={deals} id={opened} onSaved={put} onClose={() => {
        setReturned(opened);
        setOpened(null);
      }} />
      <DealDialog open={creating} onClose={() => onCreatingChange(false)} onSubmit={async (input) => {
        const deal = await api.create(input);
        setDeals((current) => [...current, deal]);
        // 걸어 둔 조건 때문에 방금 등록한 기회가 숨지 않게 합니다.
        setFilter({ query: "", assignee: "" });
        onCreatingChange(false);
        toast.show({ severity: "success", message: `‘${deal.title}’ 기회를 등록했습니다.` });
      }} />
    </>
  );
}

function Sales({ api, view }: { api: SalesApi; view: View }) {
  const loaded = useLoad(api.deals);
  const [creating, setCreating] = React.useState(false);
  return (
    <>
      <PageHead title={view === "pipeline" ? "영업 파이프라인" : "고객별 활동"}
        description={view === "pipeline" ? "영업 기회를 단계별로 옮기며 예상 금액과 다음 활동을 관리합니다." : "고객과 약속한 활동, 단계가 바뀐 기록을 확인합니다."}>
        {view === "pipeline" && <Button disabled={!loaded.data} onClick={() => setCreating(true)}><PlusIcon />기회 등록</Button>}
      </PageHead>
      {loaded.loading && <Skeleton shape="rounded" height={480} />}
      {loaded.failed && <LoadError target="영업 기회를" onRetry={loaded.reload} />}
      {loaded.data && <Deals api={api} view={view} initial={loaded.data} creating={creating} onCreatingChange={setCreating} />}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views, useEnhancedLayout() ? "customers" : "pipeline");
  const { api, key, situations } = useExample(createSalesApi);
  return (
    <AppFrame mark={<ChartLineIcon />} service="영업 관리" views={views} view={view} onViewChange={setView} situations={situations}>
      <Sales key={key} api={api} view={view} />
    </AppFrame>
  );
}
