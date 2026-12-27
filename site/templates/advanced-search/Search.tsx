import * as React from "react";
import { Button, Chip, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { BookmarkIcon } from "@idenflu/idf-ui-react/icons";
import { LoadError } from "../shared/AppFrame";
import { useLoad } from "../shared/hooks";
import type { SearchApi } from "./api";
import { ConditionForm } from "./ConditionForm";
import type { SavedQuery } from "./data";
import { copyOf, noConditions, sameQuery, withConditions, type Query } from "./query";
import { Results } from "./Results";
import { SaveDialog } from "./SaveDialog";
import { SavedDrawer } from "./SavedDrawer";
import { readSession, writeSession, type Session } from "./storage";

/** 작성 중인 조건(draft)과 결과에 적용한 조건(applied)을 나눠 보관합니다. 결과는 적용한 조건만 따릅니다. */
export function Search({ api, user }: { api: SearchApi; user: string }) {
  const toast = useToast();
  const [session, setSession] = React.useState<Session>(() => readSession(user) ?? { draft: noConditions, applied: noConditions, savedId: null });
  const { draft, applied, savedId } = session;
  React.useEffect(() => writeSession(user, session), [user, session]);
  const result = useLoad(React.useCallback((signal: AbortSignal) => api.search(applied, signal), [api, applied]));
  const saved = useLoad(React.useCallback((signal: AbortSignal) => api.saved(user, signal), [api, user]));
  const [listOpen, setListOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const list = saved.data ?? [];
  const current = list.find((item) => item.id === savedId);
  const favorites = list.filter((item) => item.favorite);
  const isApplied = (item: SavedQuery) => item === current && sameQuery(item.query, applied);

  const apply = (query: Query) => setSession({ draft: query, applied: query, savedId: query.groups.length ? savedId : null });
  const reset = () => setSession({ draft: noConditions, applied: noConditions, savedId: null });
  const open = (item: SavedQuery) => {
    const query = copyOf(item.query);
    setSession({ draft: query, applied: query, savedId: item.id });
  };
  /** 결과 위에서 뺀 조건은 작성 중인 조건에서도 빼고, 아직 적용하지 않은 다른 변경은 그대로 둡니다. */
  const removeCondition = (groupKey: string, key: string) => {
    const without = (query: Query) => withConditions(query, groupKey, (conditions) => conditions.filter((condition) => condition.key !== key));
    const next = without(applied);
    setSession({ draft: without(draft), applied: next, savedId: next.groups.length ? savedId : null });
  };

  return (
    <>
      <div role="group" aria-label="저장한 조건">
        {saved.loading && <Skeleton shape="rounded" height={36} />}
        {saved.failed && <LoadError target="저장한 조건을" onRetry={saved.reload} />}
        {saved.data && (
          <div className="app-row">
            {favorites.map((item) => <Chip key={item.id} size="lg" aria-pressed={isApplied(item)} onClick={() => open(item)}>{item.name}</Chip>)}
            <Button variant="ghost" color="secondary" onClick={() => setListOpen(true)}><BookmarkIcon />저장한 조건 {list.length}개</Button>
          </div>
        )}
      </div>
      <ConditionForm draft={draft} changed={!sameQuery(draft, applied)} onApply={apply} onReset={reset}
        onChange={(next) => setSession({ ...session, draft: next })} />
      <Results result={result} applied={applied} current={current} onRemove={removeCondition} onReset={reset} onSave={() => setSaving(true)}
        onUpdate={async (item) => {
          saved.replace(await api.update(user, item.id, { query: applied }));
          toast.show({ severity: "success", message: `‘${item.name}’에 지금 조건을 저장했습니다.` });
        }} />
      <SavedDrawer open={listOpen} list={list} isApplied={isApplied} onClose={() => setListOpen(false)}
        onOpen={(item) => {
          open(item);
          setListOpen(false);
        }}
        onFavorite={async (item) => saved.replace(await api.update(user, item.id, { favorite: !item.favorite }))}
        onRemove={async (item) => {
          saved.replace(await api.remove(user, item.id));
          toast.show({ severity: "success", message: `‘${item.name}’ 조건을 삭제했습니다.` });
        }} />
      <SaveDialog open={saving} query={applied} onClose={() => setSaving(false)}
        onSave={async (name, favorite) => {
          const next = await api.save(user, name, favorite, applied);
          saved.replace(next.saved);
          setSession((latest) => ({ ...latest, savedId: next.id }));
          toast.show({ severity: "success", message: `‘${name}’ 조건을 저장했습니다.` });
        }} />
    </>
  );
}
