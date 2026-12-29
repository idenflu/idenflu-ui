import * as React from "react";
import { AppFrame } from "../shared/AppFrame";
import { useExample, useLoad, useView } from "../shared/hooks";
import { createAuditApi, type AuditApi } from "./api";
import { LogDetailPage } from "./LogDetailPage";
import { Logs, initialScreen, type Screen } from "./Logs";

const views = [{ value: "logs", label: "감사 기록" }] as const;

function Audit({ api, screen, onScreenChange, trail, onTrailChange }: {
  api: AuditApi; screen: Screen; onScreenChange: (change: Partial<Screen>) => void; trail: string[]; onTrailChange: (trail: string[]) => void;
}) {
  const search = React.useCallback((signal: AbortSignal) => api.search(screen.applied, signal), [api, screen.applied]);
  const result = useLoad(search);
  const [returned, setReturned] = React.useState<string | null>(null);
  const id = trail[trail.length - 1];
  return (
    <div className="aud-screens">
      {id && (
        <LogDetailPage key={`${trail.length}-${id}`} api={api} id={id} canGoBack={trail.length > 1}
          onFollow={(next) => onTrailChange([...trail, next])} onBack={() => onTrailChange(trail.slice(0, -1))}
          onList={() => { setReturned(trail[0]); onTrailChange([]); }} />
      )}
      {/* 상세를 보는 동안에도 목록을 남겨 두어, 돌아오면 같은 조건과 페이지의 같은 행에서 이어집니다. */}
      <Logs result={result} screen={screen} onScreenChange={onScreenChange} covered={id !== undefined} returned={returned} onReturned={() => setReturned(null)}
        onOpen={(next) => onTrailChange([next])} />
    </div>
  );
}

export function App() {
  const [view, setView] = useView(views);
  const { api, key, situations } = useExample(createAuditApi);
  const [screen, setScreen] = React.useState(initialScreen);
  /** 목록에서 연 기록부터 지금 보는 기록까지의 순서입니다. 비어 있으면 목록입니다. */
  const [trail, setTrail] = React.useState<string[]>([]);
  const startOver = (start: () => void) => () => {
    setScreen(initialScreen);
    setTrail([]);
    start();
  };
  return (
    // 조회에 실패해도 조건과 보던 기록을 유지해 같은 조건으로 다시 조회합니다.
    <AppFrame service="감사 로그" views={views} view={view} onViewChange={(next) => { setView(next); setTrail([]); }}
      situations={{ ...situations, showEmpty: startOver(situations.showEmpty), restore: startOver(situations.restore) }}>
      <Audit key={key} api={api} screen={screen} onScreenChange={(change) => setScreen((current) => ({ ...current, ...change }))} trail={trail} onTrailChange={setTrail} />
    </AppFrame>
  );
}
