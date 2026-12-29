import * as React from "react";
import { Button, EmptyState, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { ArrowLeftIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { useExample, useLoad, useUnloadGuard } from "../shared/hooks";
import { createDeskApi, type Desk, type DeskApi } from "./api";
import type { Notice } from "./data";
import { firstFilter, Inbox, type Filter } from "./Inbox";
import { useRoute, type Route, type View } from "./route";
import { WorkDetail } from "./WorkDetail";
import { WorkList, type WorkQuery } from "./WorkList";

const unreadOf = (desk: Desk | undefined) => desk?.notices.filter((notice) => !notice.read).length ?? 0;

/** 업무를 보고 돌아올 때 필요한 조건과 작성 중인 댓글은 두 메뉴를 함께 그리는 이 화면이 보관합니다. */
function Office({ api, route, moved, go, onUnreadChange }: {
  api: DeskApi;
  route: Route;
  moved: boolean;
  go: (view: View, work?: string | null, notice?: string | null) => void;
  onUnreadChange: (count: number) => void;
}) {
  const toast = useToast();
  const desk = useLoad(api.desk);
  const [filter, setFilter] = React.useState<Filter>(firstFilter);
  const [query, setQuery] = React.useState<WorkQuery>({ query: "", sort: { columnId: "dueOn", direction: "asc" } });
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [pending, setPending] = React.useState<readonly string[]>([]);
  const { view, work: opened, notice } = route;
  // 뒤로 가기로 돌아와도 마지막에 연 항목을 찾을 수 있게 기억합니다.
  const [last, setLast] = React.useState({ notice, work: opened });
  if (opened && (last.work !== opened || last.notice !== notice)) setLast({ notice, work: opened });
  useUnloadGuard(Object.values(drafts).some((text) => text.trim() !== ""));
  const unread = unreadOf(desk.data);
  React.useEffect(() => onUnreadChange(unread), [onUnreadChange, unread]);

  /** 실패하면 서버에 저장된 읽음 상태가 그대로 보이고, 알림에서 다시 시도할 수 있습니다. */
  const mark = async (ids: readonly string[], read: boolean): Promise<boolean> => {
    setPending(ids);
    try {
      desk.replace(await api.mark(ids, read));
      if (read && ids.length > 1) toast.show({
        // 어떤 알림이 읽지 않음이었는지 한 번에 되돌릴 방법이 여기뿐이라 닫을 때까지 유지합니다.
        id: "mark", severity: "success", duration: null, message: `알림 ${ids.length}건을 읽음으로 표시했습니다.`,
        action: <Button size="sm" variant="outline" color="secondary" onClick={() => { toast.dismiss("mark"); void mark(ids, false); }}>실행 취소</Button>,
      });
      else toast.dismiss("mark");
      return true;
    } catch {
      toast.show({
        id: "mark", severity: "danger", duration: null, message: "읽음 상태를 저장하지 못했습니다.",
        action: <Button size="sm" variant="outline" color="secondary" onClick={() => { toast.dismiss("mark"); void mark(ids, read); }}>다시 시도</Button>,
      });
      return false;
    } finally {
      setPending([]);
    }
  };
  const keep = (id: string) => setFilter((current) => (current.kept.includes(id) ? current : { ...current, kept: [...current.kept, id] }));
  const open = (target: Notice) => {
    keep(target.id);
    if (!target.read) void mark([target.id], true);
    go("work", target.work, target.id);
  };

  const work = desk.data?.works.find((item) => item.id === opened);
  const back = notice ? "알림으로 돌아가기" : "업무 목록으로";
  return (
    <>
      {opened
        ? <Button className="ntf-back" size="sm" variant="ghost" color="secondary" onClick={() => go(notice ? "inbox" : "work")}><ArrowLeftIcon />{back}</Button>
        : <PageHead title={view === "inbox" ? "알림" : "업무"} description={view === "inbox" ? "나에게 온 요청과 변경을 확인하고 바로 처리합니다." : "맡았거나 언급된 업무를 확인합니다."} />}
      {desk.loading && <Skeleton shape="rounded" height={420} />}
      {desk.failed && <LoadError target="알림과 업무를" onRetry={desk.reload} />}
      {desk.data && view === "inbox" && (
        <Inbox desk={desk.data} filter={filter} onFilterChange={setFilter} returnTo={last.notice} pending={pending} onOpen={open}
          onMark={(target) => { keep(target.id); void mark([target.id], !target.read); }}
          onMarkAll={async (ids) => {
            const saved = await mark(ids, true);
            if (saved) setFilter((current) => ({ ...current, kept: [] }));
            return saved;
          }} />
      )}
      {desk.data && view === "work" && !opened && (
        <WorkList works={desk.data.works} value={query} onChange={setQuery} returnTo={last.work} onOpen={(id) => go("work", id)} />
      )}
      {desk.data && opened && (work ? (
        <WorkDetail key={work.id} work={work} focusTitle={moved} draft={drafts[work.id] ?? ""}
          onDraftChange={(text) => setDrafts((current) => ({ ...current, [work.id]: text }))}
          onFinish={async () => {
            desk.replace(await api.finish(work.id));
            toast.show({ severity: "success", message: work.kind === "approval" ? "승인했습니다." : "업무를 완료했습니다." });
          }}
          onComment={async (text) => {
            desk.replace(await api.comment(work.id, text));
            setDrafts((current) => ({ ...current, [work.id]: "" }));
            toast.show({ severity: "success", message: "댓글을 등록했습니다." });
          }} />
      ) : (
        <EmptyState titleAs="h1" title="업무를 찾을 수 없습니다" description={`${opened} 업무가 삭제되었거나 주소가 바뀌었습니다.`}
          actions={<Button variant="outline" onClick={() => go("work")}>업무 목록 보기</Button>} />
      ))}
    </>
  );
}

export function App() {
  const { route, moved, go } = useRoute();
  const [unread, setUnread] = React.useState(0);
  const { api, key, situations } = useExample(createDeskApi);
  const views = [{ value: "inbox", label: unread ? `알림 ${unread}` : "알림" }, { value: "work", label: "업무" }] as const;
  return (
    <AppFrame service="다온상사" views={views} view={route.view} onViewChange={(view) => go(view)} situations={situations}>
      <Office key={key} api={api} route={route} moved={moved} go={go} onUnreadChange={setUnread} />
    </AppFrame>
  );
}
