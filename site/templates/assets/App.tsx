import * as React from "react";
import { Button, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { useExample, useLoad, useView } from "../shared/hooks";
import { createAssetsApi, type AssetsApi } from "./api";
import { AssetList, type AssetFilter } from "./AssetList";
import { RegisterDialog } from "./Dialogs";
import { StocktakeView } from "./StocktakeView";

const views = [{ value: "assets", label: "자산" }, { value: "stocktake", label: "실사" }] as const;
type View = (typeof views)[number]["value"];

function Assets({ api, view }: { api: AssetsApi; view: View }) {
  const toast = useToast();
  const loaded = useLoad(api.ledger);
  const [filter, setFilter] = React.useState<AssetFilter>("owned");
  const [registering, setRegistering] = React.useState(false);
  return (
    <>
      <PageHead title={view === "assets" ? "자산 관리" : "자산 실사"}
        description={view === "assets" ? "자산 번호마다 누가 쓰는지, 어디에 있는지와 바뀐 이력을 관리합니다." : "장부와 실제 자산을 비교하고 다른 점을 기록합니다."}>
        {view === "assets" && <Button disabled={!loaded.data} onClick={() => setRegistering(true)}><PlusIcon />자산 등록</Button>}
      </PageHead>
      {loaded.loading && <Skeleton shape="rounded" height={420} />}
      {loaded.failed && <LoadError target="자산을" onRetry={loaded.reload} />}
      {loaded.data && (view === "assets"
        ? <AssetList api={api} assets={loaded.data.assets} filter={filter} onFilterChange={setFilter} onSaved={loaded.replace} onRegister={() => setRegistering(true)} />
        : <StocktakeView api={api} ledger={loaded.data} onSaved={loaded.replace} />)}
      <RegisterDialog open={registering} onClose={() => setRegistering(false)} onSubmit={async (input) => {
        const { id, ledger } = await api.register(input);
        loaded.replace(ledger);
        // 다른 상태를 보고 있었어도 방금 등록한 자산이 보이게 합니다.
        setFilter("owned");
        setRegistering(false);
        toast.show({ severity: "success", message: `${id} 번호로 등록했습니다.` });
      }} />
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createAssetsApi);
  return (
    <AppFrame service="자산 관리" views={views} view={view} onViewChange={setView} situations={situations}>
      <Assets key={key} api={api} view={view} />
    </AppFrame>
  );
}
