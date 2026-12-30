import * as React from "react";
import { Button, Skeleton } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useLast, useLoad, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { createCmsApi, type CmsApi } from "./api";
import { Clock } from "./Clock";
import { PostEditor } from "./PostEditor";
import { PostList, type PostFilter } from "./PostList";

const views = [{ value: "posts", label: "공지" }] as const;
/** key는 새 글을 처음 저장해 id가 생겨도 편집기를 다시 만들지 않게 합니다. */
type Opened = { id: string | null; key: number };

function Posts({ api, opened, onOpenedChange, guard, onDirtyChange }: {
  api: CmsApi;
  opened: Opened | null;
  onOpenedChange: (opened: Opened | null) => void;
  guard: (next: () => void) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const loaded = useLoad(api.site);
  const [filter, setFilter] = React.useState<PostFilter>("all");
  const [returned, setReturned] = React.useState<string | null>(null);
  const settle = React.useCallback(() => setReturned(null), []);
  const count = React.useRef(0);
  const open = (id: string | null) => onOpenedChange({ id, key: (count.current += 1) });
  const site = loaded.data;
  if (site && opened) return (
    <PostEditor key={opened.key} api={api} now={site.now} post={site.posts.find((post) => post.id === opened.id)} onDirtyChange={onDirtyChange}
      onSaved={(saved) => {
        loaded.replace(saved.site);
        onOpenedChange({ ...opened, id: saved.id });
      }}
      onBack={() => guard(() => {
        onDirtyChange(false);
        onOpenedChange(null);
        // 저장하지 않은 새 글은 목록에 없으므로 목록 제목으로 이동합니다.
        setReturned(opened.id ?? "new");
      })} />
  );
  return (
    <>
      <PageHead title="콘텐츠 관리" description="공지를 작성해 독자 화면을 확인하고, 바로 게시하거나 시각을 정해 예약합니다.">
        <Button disabled={!site} onClick={() => open(null)}><PlusIcon />공지 작성</Button>
      </PageHead>
      {loaded.loading && <Skeleton shape="rounded" height={320} />}
      {loaded.failed && <LoadError target="공지를" onRetry={loaded.reload} />}
      {site && (
        <>
          <PostList posts={site.posts} filter={filter} onFilterChange={setFilter} returned={returned} onReturned={settle} onOpen={open} onCreate={() => open(null)} />
          <Clock api={api} site={site} onChange={loaded.replace} />
        </>
      )}
    </>
  );
}

export function App() {
  const [view, setView] = useView<"posts">(views);
  const { api, key, situations } = useExample(createCmsApi);
  const [opened, setOpened] = React.useState<Opened | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ next: () => void } | null>(null);
  const leave = useLast(leaving);
  useUnloadGuard(dirty);

  /** 저장하지 않은 내용이 있으면 버려도 되는지 확인한 뒤 next를 실행합니다. */
  const guard = (next: () => void) => (dirty ? setLeaving({ next }) : next());
  const leaveEditor = (next: () => void) => guard(() => {
    setDirty(false);
    setOpened(null);
    next();
  });
  const guarded: Situations = {
    failWrite: situations.failWrite,
    failRead: () => leaveEditor(situations.failRead),
    showEmpty: () => leaveEditor(situations.showEmpty),
    restore: () => leaveEditor(situations.restore),
  };
  return (
    <AppFrame service="이음 소식" views={views} view={view} onViewChange={(next) => leaveEditor(() => setView(next))} situations={guarded}>
      <Posts key={key} api={api} opened={opened} onOpenedChange={setOpened} guard={guard} onDirtyChange={setDirty} />
      <ConfirmAction open={leaving !== null} onClose={() => setLeaving(null)} title="저장하지 않은 내용을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 작성" destructive
        onConfirm={() => {
          // 창과 함께 화면을 바꿔야 새 화면이 포커스를 받을 수 있습니다.
          setLeaving(null);
          leave?.next();
        }}>
        마지막으로 저장한 뒤 바꾼 글, 이미지와 예약 시각이 사라집니다.
      </ConfirmAction>
    </AppFrame>
  );
}
