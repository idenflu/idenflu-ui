import * as React from "react";
import { Skeleton } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useLast, useLoad, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { createAssetsApi, type AssetsApi } from "./api";
import { AssetList } from "./AssetList";
import { Import } from "./Import";

const views = [{ value: "import", label: "일괄 등록" }, { value: "assets", label: "자산 목록" }] as const;
type View = (typeof views)[number]["value"];

function Assets({ api, view, onViewChange, ...props }: {
  api: AssetsApi;
  view: View;
  onViewChange: (view: View) => void;
  guard: (next: () => void) => void;
  confirming: boolean;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const loaded = useLoad(api.load);
  const { data } = loaded;
  const waiting = (
    <>
      {loaded.loading && <Skeleton shape="rounded" height={360} />}
      {loaded.failed && <LoadError target="자산 정보를" onRetry={loaded.reload} />}
    </>
  );
  return (
    <>
      {/* 목록을 보고 돌아와도 고치던 행이 남도록 등록 화면은 숨기기만 합니다. */}
      <div hidden={view !== "import"}>
        <div className="app-stack imp-page">
          <PageHead title="자산 일괄 등록" description="엑셀 파일의 자산을 확인하고 한 번에 등록합니다." />
          {waiting}
          {data && (
            <Import {...props} api={api} departments={data.departments} onRegistered={(assets) => loaded.replace({ ...data, assets })}
              onOpenAssets={() => onViewChange("assets")} />
          )}
        </div>
      </div>
      {view === "assets" && (
        <>
          <PageHead title="자산 목록" description="등록한 자산을 찾습니다." />
          {waiting}
          {data && <AssetList assets={data.assets} departments={data.departments} onImport={() => onViewChange("import")} />}
        </>
      )}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createAssetsApi);
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ next: () => void } | null>(null);
  const leave = useLast(leaving);
  useUnloadGuard(dirty);

  /** 고친 행이 남아 있으면 버려도 되는지 확인한 뒤 next를 실행합니다. */
  const guard = (next: () => void) => (dirty ? setLeaving({ next }) : next());
  const reopen = (next: () => void) => guard(() => {
    setDirty(false);
    next();
  });
  const guarded: Situations = {
    failWrite: situations.failWrite,
    failRead: () => reopen(situations.failRead),
    showEmpty: () => reopen(situations.showEmpty),
    restore: () => reopen(situations.restore),
  };
  return (
    <AppFrame service="자산 관리" views={views} view={view} onViewChange={setView} situations={guarded}>
      <Assets key={key} api={api} view={view} onViewChange={setView} guard={guard} confirming={leaving !== null} onDirtyChange={setDirty} />
      <ConfirmAction open={leaving !== null} onClose={() => setLeaving(null)} title="남은 행을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 작업" destructive
        onConfirm={() => leave?.next()}>
        고친 값과 아직 등록하지 않은 행이 화면에서 사라집니다. 원본 파일은 바뀌지 않습니다.
      </ConfirmAction>
    </AppFrame>
  );
}
