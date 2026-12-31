import * as React from "react";
import { SettingsIcon } from "@idenflu/idf-ui-react/icons";
import { Skeleton } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useLast, useLoad, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { createSettingsApi, type SettingsApi } from "./api";
import { SettingsHistory } from "./History";
import { Settings } from "./Settings";

const views = [{ value: "settings", label: "환경설정" }, { value: "history", label: "적용 이력" }] as const;
type View = (typeof views)[number]["value"];

function SystemSettings({ api, view, onDirtyChange }: { api: SettingsApi; view: View; onDirtyChange: (dirty: boolean) => void }) {
  const load = React.useCallback((signal: AbortSignal) => api.load(signal), [api]);
  const store = useLoad(load);
  return (
    <>
      <PageHead title={view === "settings" ? "환경설정" : "적용 이력"}
        description={view === "settings" ? "그룹마다 값을 바꾼 뒤 변경한 항목만 모아 확인하고 한 번에 적용합니다." : "누가 언제 어떤 설정을 바꿨는지 최근 순서로 확인합니다."} />
      {store.loading && <Skeleton shape="rounded" height={420} />}
      {store.failed && <LoadError target="설정을" onRetry={store.reload} />}
      {store.data && (view === "settings"
        ? <Settings api={api} applied={store.data.applied} onApplied={store.replace} onDirtyChange={onDirtyChange} />
        : <SettingsHistory history={store.data.history} />)}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createSettingsApi);
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ next: () => void } | null>(null);
  const leave = useLast(leaving);
  useUnloadGuard(dirty);

  /** 적용하지 않은 변경이 있으면 버려도 되는지 확인한 뒤 next를 실행합니다. */
  const guard = (next: () => void) => {
    const go = () => {
      setDirty(false);
      next();
    };
    if (dirty) setLeaving({ next: go });
    else go();
  };
  const guarded: Situations = {
    failWrite: situations.failWrite,
    failRead: () => guard(situations.failRead),
    showEmpty: () => guard(situations.showEmpty),
    restore: () => guard(situations.restore),
  };
  return (
    <AppFrame mark={<SettingsIcon />} service="시스템 관리" views={views} view={view} onViewChange={(next) => { if (next !== view) guard(() => setView(next)); }} situations={guarded}>
      <SystemSettings key={key} api={api} view={view} onDirtyChange={setDirty} />
      <ConfirmAction open={leaving !== null} onClose={() => setLeaving(null)} title="적용하지 않은 변경을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 편집" destructive
        onConfirm={() => {
          setLeaving(null);
          leave?.next();
        }}>
        이 화면을 떠나면 편집한 값이 사라집니다. 사용자에게 적용된 설정은 바뀌지 않습니다.
      </ConfirmAction>
    </AppFrame>
  );
}
