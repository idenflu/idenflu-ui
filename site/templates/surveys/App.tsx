import * as React from "react";
import { Button, Skeleton } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useLast, useLoad, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { createSurveysApi, type SurveysApi } from "./api";
import { Respond } from "./Respond";
import { Results } from "./Results";
import { SurveyEditor } from "./SurveyEditor";
import { SurveyList } from "./SurveyList";

const views = [{ value: "surveys", label: "설문 관리" }, { value: "respond", label: "응답하기" }, { value: "results", label: "결과 분석" }] as const;
type View = (typeof views)[number]["value"];
const heads: Record<View, { title: string; description: string }> = {
  surveys: { title: "설문 관리", description: "문항을 만들어 게시하고 응답이 모이면 마감합니다." },
  respond: { title: "응답하기", description: "진행 중인 설문에 답합니다. 앞에서 고른 답에 맞는 문항만 나타납니다." },
  results: { title: "결과 분석", description: "문항마다 답한 사람을 기준으로 집계합니다." },
};
/** 목록 대신 편집 화면을 엽니다. id가 없으면 새 설문입니다. */
type Editing = { id?: string };

function Surveys({ api, view, onViewChange, editing, onEditingChange, guard, onDirtyChange }: {
  api: SurveysApi;
  view: View;
  onViewChange: (view: View) => void;
  editing: Editing | null;
  onEditingChange: (editing: Editing | null) => void;
  guard: (next: () => void) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const surveys = useLoad(api.list);
  // 메뉴를 옮겨도 보던 설문과 목록 조건을 유지합니다.
  const [filter, setFilter] = React.useState("all");
  const [selected, setSelected] = React.useState({ respond: "", results: "" });
  /** 목록으로 돌아왔을 때 포커스를 둘 설문입니다. null이면 목록 제목입니다. */
  const [returned, setReturned] = React.useState<{ id: string | null } | null>(null);
  const select = (target: "respond" | "results", id: string) => setSelected((current) => ({ ...current, [target]: id }));
  const close = (id: string | null) => {
    onDirtyChange(false);
    onEditingChange(null);
    setReturned({ id });
  };

  if (view === "surveys" && editing && surveys.data) return (
    <SurveyEditor key={editing.id ?? "new"} api={api} survey={surveys.data.find((item) => item.id === editing.id)} onDirtyChange={onDirtyChange} onSaved={surveys.replace}
      onCancel={(id) => guard(() => close(id))}
      onPublished={(next, id) => {
        surveys.replace(next);
        // 목록 조건에 가려지면 방금 게시한 설문을 찾을 수 없습니다.
        setFilter("all");
        close(id);
      }} />
  );
  return (
    <>
      <PageHead {...heads[view]}>
        {view === "surveys" && surveys.data && <Button onClick={() => onEditingChange({})}><PlusIcon />새 설문</Button>}
      </PageHead>
      {surveys.loading && <Skeleton shape="rounded" height={420} />}
      {surveys.failed && <LoadError target="설문을" onRetry={surveys.reload} />}
      {surveys.data && view === "surveys" && (
        <SurveyList api={api} surveys={surveys.data} filter={filter} onFilterChange={setFilter} returned={returned} onReturned={() => setReturned(null)}
          onChange={surveys.replace} onEdit={(id) => onEditingChange({ id })}
          onOpen={(target, id) => { select(target, id); onViewChange(target); }} />
      )}
      {surveys.data && view === "respond" && (
        <Respond api={api} surveys={surveys.data} selected={selected.respond} onSelect={(id) => guard(() => { onDirtyChange(false); select("respond", id); })}
          onDirtyChange={onDirtyChange} onChange={surveys.replace} onOpenSurveys={() => onViewChange("surveys")}
          onOpenResults={(id) => { select("results", id); onViewChange("results"); }} />
      )}
      {surveys.data && view === "results" && (
        <Results api={api} surveys={surveys.data} selected={selected.results} onSelect={(id) => select("results", id)} onOpenSurveys={() => onViewChange("surveys")}
          onRespond={(id) => { select("respond", id); onViewChange("respond"); }} />
      )}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createSurveysApi);
  const [editing, setEditing] = React.useState<Editing | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ next: () => void } | null>(null);
  const leave = useLast(leaving);
  useUnloadGuard(dirty);

  /** 저장하거나 제출하지 않은 입력이 있으면 버려도 되는지 확인한 뒤 next를 실행합니다. */
  const guard = (next: () => void) => (dirty ? setLeaving({ next }) : next());
  const leaveScreen = (next: () => void) => guard(() => {
    setDirty(false);
    setEditing(null);
    next();
  });
  const guarded: Situations = {
    failWrite: situations.failWrite,
    failRead: () => leaveScreen(situations.failRead),
    showEmpty: () => leaveScreen(situations.showEmpty),
    restore: () => leaveScreen(situations.restore),
  };
  return (
    <AppFrame service="사내 설문" views={views} view={view} onViewChange={(next) => leaveScreen(() => setView(next))} situations={guarded}>
      <Surveys key={key} api={api} view={view} onViewChange={setView} editing={editing} onEditingChange={setEditing} guard={guard} onDirtyChange={setDirty} />
      <ConfirmAction open={leaving !== null} onClose={() => setLeaving(null)} title="작성한 내용을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 작성" destructive
        onConfirm={() => {
          // 창과 함께 화면을 바꿔야 새 화면이 포커스를 받을 수 있습니다.
          setLeaving(null);
          leave?.next();
        }}>
        저장하거나 제출하지 않은 내용이 사라집니다.
      </ConfirmAction>
    </AppFrame>
  );
}
