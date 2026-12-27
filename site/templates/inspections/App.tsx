import * as React from "react";
import { Button, Skeleton } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useLast, useLoad, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { ActionList, type ActionFilter } from "./ActionList";
import { createInspectionsApi, type InspectionsApi } from "./api";
import { InspectionDetail } from "./InspectionDetail";
import { InspectionList, type ListFilter } from "./InspectionList";
import { NewInspection } from "./NewInspection";

const views = [{ value: "inspections", label: "검사" }, { value: "actions", label: "시정 조치" }] as const;
type View = (typeof views)[number]["value"];

function Inspections({ api, view, opened, onOpenedChange, guard, onDirtyChange }: {
  api: InspectionsApi;
  view: View;
  opened: string | null;
  onOpenedChange: (id: string | null) => void;
  guard: (next: () => void) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const inspections = useLoad(api.list);
  // 검사를 보고 돌아와도 고른 조건을 유지합니다.
  const [filter, setFilter] = React.useState<ListFilter>("todo");
  const [actionFilter, setActionFilter] = React.useState<ActionFilter>("open");
  const [returned, setReturned] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);
  const clearReturned = React.useCallback(() => setReturned(null), []);
  const inspection = inspections.data?.find((item) => item.id === opened);

  if (inspection) return (
    <InspectionDetail key={inspection.id} api={api} inspection={inspection} onSaved={inspections.replace} onDirtyChange={onDirtyChange}
      onBack={() => guard(() => {
        onDirtyChange(false);
        onOpenedChange(null);
        setReturned(inspection.id);
      })} />
  );
  const list = { returned, onReturned: clearReturned, onOpen: onOpenedChange };
  return (
    <>
      <PageHead title={view === "inspections" ? "품질 검사" : "시정 조치"}
        description={view === "inspections" ? "항목마다 판정하고 부적합은 사진과 함께 남깁니다." : "부적합의 원인과 조치를 기록하고 재검사를 요청합니다."}>
        {view === "inspections" && <Button disabled={!inspections.data} onClick={() => setCreating(true)}><PlusIcon />검사 등록</Button>}
      </PageHead>
      {inspections.loading && <Skeleton shape="rounded" height={420} />}
      {inspections.failed && <LoadError target="검사 목록을" onRetry={inspections.reload} />}
      {inspections.data && (view === "inspections"
        ? <InspectionList {...list} inspections={inspections.data} filter={filter} onFilterChange={setFilter} onCreate={() => setCreating(true)} />
        : <ActionList {...list} inspections={inspections.data} filter={actionFilter} onFilterChange={setActionFilter} />)}
      <NewInspection api={api} open={creating} onClose={() => setCreating(false)} onSaved={(next) => {
        inspections.replace(next);
        setCreating(false);
        // 새 검사가 목록의 맨 앞에 옵니다. 바로 열어 판정을 시작하게 합니다.
        onOpenedChange(next[0].id);
      }} />
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createInspectionsApi);
  const [opened, setOpened] = React.useState<string | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ next: () => void } | null>(null);
  const leave = useLast(leaving);
  useUnloadGuard(dirty);

  /** 저장하지 않은 판정이 있으면 버려도 되는지 확인한 뒤 next를 실행합니다. */
  const guard = (next: () => void) => (dirty ? setLeaving({ next }) : next());
  const leaveInspection = (next: () => void) => guard(() => {
    setDirty(false);
    setOpened(null);
    next();
  });
  const guarded: Situations = {
    failWrite: situations.failWrite,
    failRead: () => leaveInspection(situations.failRead),
    showEmpty: () => leaveInspection(situations.showEmpty),
    restore: () => leaveInspection(situations.restore),
  };
  return (
    <AppFrame service="품질 검사" views={views} view={view} onViewChange={(next) => leaveInspection(() => setView(next))} situations={guarded}>
      <Inspections key={key} api={api} view={view} opened={opened} onOpenedChange={setOpened} guard={guard} onDirtyChange={setDirty} />
      <ConfirmAction open={leaving !== null} onClose={() => setLeaving(null)} title="저장하지 않은 검사 내용을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 검사" destructive
        onConfirm={() => {
          // 창과 함께 화면을 바꿔야 새 화면이 포커스를 받을 수 있습니다.
          setLeaving(null);
          leave?.next();
        }}>
        마지막으로 저장한 뒤 바꾼 판정과 사진이 사라집니다.
      </ConfirmAction>
    </AppFrame>
  );
}
