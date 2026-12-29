import * as React from "react";
import { Button, Chip, Select, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { BookmarkIcon } from "@idenflu/idf-ui-react/icons";
import { LoadError, PageHead } from "../shared/AppFrame";
import { useLoad } from "../shared/hooks";
import type { SearchApi } from "./api";
import { ConditionForm } from "./ConditionForm";
import { users, type SavedQuery } from "./data";
import { copyOf, noConditions, sameQuery, withConditions, type Query } from "./query";
import { Results } from "./Results";
import { SaveDialog } from "./SaveDialog";
import { SavedDrawer } from "./SavedDrawer";
import { firstView, readScroll, readSession, writeSession, type Session } from "./storage";

const rowOf = (screen: HTMLElement | null, id: string | undefined) => screen?.querySelector<HTMLElement>(`[data-ticket="${id}"]`);

/** 작성 중인 조건(draft)과 결과에 적용한 조건(applied)을 나눠 보관합니다. 결과는 적용한 조건만 따릅니다. */
export function Search({ api, user, onUserChange, covered, returned, onReturned, onOpen }: {
  api: SearchApi;
  user: string;
  onUserChange: (user: string) => void;
  /** 상세를 보고 있어 가려 두었습니다. 입력하던 글자까지 남도록 화면을 지우지 않습니다. */
  covered: boolean;
  /** 상세에서 돌아왔을 때 이어서 볼 문의입니다. */
  returned: string | null;
  onReturned: () => void;
  onOpen: (id: string) => void;
}) {
  const toast = useToast();
  const [session, setSession] = React.useState<Session>(() => readSession(user) ?? { draft: noConditions, applied: noConditions, savedId: null, view: firstView });
  const { draft, applied, savedId, view } = session;
  React.useEffect(() => writeSession(user, session), [user, session]);
  const result = useLoad(React.useCallback((signal: AbortSignal) => api.search(applied, signal), [api, applied]));
  const saved = useLoad(React.useCallback((signal: AbortSignal) => api.saved(user, signal), [api, user]));
  const heading = React.useRef<HTMLHeadingElement>(null);
  const screen = React.useRef<HTMLDivElement>(null);
  const [listOpen, setListOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const list = saved.data ?? [];
  const current = list.find((item) => item.id === savedId);
  const favorites = list.filter((item) => item.favorite);
  const isApplied = (item: SavedQuery) => item === current && sameQuery(item.query, applied);

  /** 조건을 바꿔 적용하면 첫 페이지부터 봅니다. 고른 정렬과 페이지 크기는 이어서 씁니다. */
  const search = (next: Omit<Session, "view">) => setSession({ ...next, view: { ...view, page: 1 } });
  const apply = (query: Query) => search({ draft: query, applied: query, savedId: query.groups.length ? savedId : null });
  const reset = () => search({ draft: noConditions, applied: noConditions, savedId: null });
  const open = (item: SavedQuery) => {
    const query = copyOf(item.query);
    search({ draft: query, applied: query, savedId: item.id });
  };
  /** 결과 위에서 뺀 조건은 작성 중인 조건에서도 빼고, 아직 적용하지 않은 다른 변경은 그대로 둡니다. */
  const removeCondition = (groupKey: string, key: string) => {
    const without = (query: Query) => withConditions(query, groupKey, (conditions) => conditions.filter((condition) => condition.key !== key));
    const next = without(applied);
    search({ draft: without(draft), applied: next, savedId: next.groups.length ? savedId : null });
  };

  /** 상세에서 돌아오면 스크롤과 포커스를 되돌립니다. 새로고침한 뒤라면 결과를 받은 다음에 합니다. */
  const { loading, data } = result;
  const latest = React.useRef(result.replace);
  React.useEffect(() => { latest.current = result.replace; });
  React.useLayoutEffect(() => {
    if (covered || !returned || loading) return;
    window.scrollTo(0, readScroll(user));
    (rowOf(screen.current, returned) ?? heading.current)?.focus({ preventScroll: true });
  }, [covered, returned, loading, user]);
  // 보는 동안 바뀐 결과를 조용히 다시 읽습니다. 보던 문의가 없어졌으면 다음 행에서, 행이 없으면 결과 제목에서 이어 갑니다.
  const [gone, setGone] = React.useState<{ next: string | undefined } | null>(null);
  React.useEffect(() => {
    if (covered || !returned || !data) return;
    const controller = new AbortController();
    api.search(applied, controller.signal).then((next) => {
      if (controller.signal.aborted) return;
      const listed = data.rows.find((row) => row.id === returned);
      if (listed && !next.rows.some((row) => row.id === returned)) {
        const ids = [...screen.current!.querySelectorAll<HTMLElement>("[data-ticket]")].map((row) => row.dataset.ticket);
        const at = ids.indexOf(returned);
        // 돌아온 행에 포커스가 남아 있을 때만 옮깁니다. 이미 다른 곳을 조작하고 있으면 그대로 둡니다.
        if (document.activeElement === rowOf(screen.current, returned)) setGone({ next: ids[at + 1] ?? ids[at - 1] });
        toast.show({ message: `‘${listed.title}’ 문의는 조건에 맞지 않거나 삭제되어 결과에서 뺐습니다.` });
      }
      latest.current(next);
      onReturned();
    }, () => {
      // 다시 읽지 못해도 보던 결과로 계속 탐색할 수 있습니다.
      if (!controller.signal.aborted) onReturned();
    });
    return () => controller.abort();
    // 돌아온 순간의 결과와 비교하므로 결과가 바뀌어도 다시 읽지 않습니다.
  }, [covered, returned, !data]);
  React.useEffect(() => {
    if (!gone) return;
    (rowOf(screen.current, gone.next) ?? heading.current)?.focus();
    setGone(null);
  }, [gone]);

  return (
    <div ref={screen} className="adv-search" data-covered={covered || undefined}>
      <PageHead title="문의 검색" description="조건을 조합해 문의를 찾고, 자주 쓰는 조건은 이름을 붙여 저장합니다.">
        {/* 사용자마다 저장한 조건이 다른 것을 확인하는 예제입니다. 실제 앱에서는 로그인한 사용자를 씁니다. */}
        <Select label="사용자" className="adv-user" options={users} value={user} onValueChange={onUserChange} />
      </PageHead>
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
      <Results result={result} applied={applied} current={current} heading={heading} view={view} onOpen={onOpen}
        onViewChange={(change) => setSession((latest) => ({ ...latest, view: { ...latest.view, ...change } }))} onRemove={removeCondition} onReset={reset} onSave={() => setSaving(true)}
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
    </div>
  );
}
