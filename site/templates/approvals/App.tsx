import * as React from "react";
import { Alert, Button, Select, Skeleton } from "@idenflu/idf-ui-react";
import { FileCheckIcon, PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead, useEnhancedLayout } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useLast, useLoad, useMedia, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { createApprovalsApi, type ApprovalsApi } from "./api";
import { people, type ApprovalDocument } from "./data";
import { DocumentDetail } from "./DocumentDetail";
import { DocumentEditor } from "./DocumentEditor";
import { DocumentList, filterDocuments, type ListFilters } from "./DocumentList";
import { isReturned } from "./rules";

const views = [{ value: "inbox", label: "결재함" }, { value: "mine", label: "내 기안" }] as const;
type View = (typeof views)[number]["value"];
/** 목록 대신 표시할 화면입니다. 편집에서 id가 없으면 새 문서입니다. */
type Opened = { mode: "detail"; id: string } | { mode: "edit"; id?: string };

function Documents({ api, view, onViewChange, opened, onOpenedChange, guard, onDirtyChange }: {
  api: ApprovalsApi;
  view: View;
  onViewChange: (view: View) => void;
  opened: Opened | null;
  onOpenedChange: (opened: Opened | null) => void;
  guard: (next: () => void) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  // 기안부터 결재까지 이어서 볼 수 있게 예제 사용자를 바꿉니다. 실제 앱에서는 로그인한 사람입니다.
  const [me, setMe] = React.useState(people[0].value);
  const load = React.useCallback((signal: AbortSignal) => api.list(me, signal), [api, me]);
  const documents = useLoad(load);
  // 문서를 보고 돌아와도 고른 조건을 유지합니다.
  const [filters, setFilters] = React.useState<ListFilters>({ inbox: "waiting", mine: "all" });
  /** 목록으로 돌아왔을 때 포커스를 둘 문서입니다. null이면 목록 제목입니다. */
  const [returned, setReturned] = React.useState<{ id: string | null } | null>(null);
  /** 다른 사람이 먼저 처리해 실행하지 않은 요청의 안내입니다. 다른 문서나 사용자로 옮기면 지웁니다. */
  const [conflict, setConflict] = React.useState("");
  React.useEffect(() => setConflict(""), [me, view]);
  const enhanced = useEnhancedLayout() && view === "inbox";
  const wide = useMedia("(min-width: 881px)");
  const [listOnly, setListOnly] = React.useState(false);
  const shown = filterDocuments(documents.data ?? [], me, view, filters[view]);
  // 넓은 결재함에서는 현재 조건의 첫 문서를 미리 보여 줍니다. 직접 목록으로 돌아간 경우에는 열지 않습니다.
  const preview = enhanced && wide && !opened && !listOnly;
  const document = preview ? shown[0] : opened?.id ? documents.data?.find((item) => item.id === opened.id) : undefined;

  const close = (id: string | null) => {
    setConflict("");
    onDirtyChange(false);
    onOpenedChange(null);
    setListOnly(true);
    setReturned({ id });
  };
  const saved = (next: ApprovalDocument[], id: string) => {
    documents.replace(next);
    onDirtyChange(false);
    onViewChange("mine");
    onOpenedChange({ mode: "detail", id });
  };

  if (opened?.mode === "edit" && documents.data) return (
    <DocumentEditor api={api} me={me} document={document} onDirtyChange={onDirtyChange} onSaved={documents.replace} onSubmitted={saved}
      onCancel={(id) => guard(() => {
        if (!document || !isReturned(document)) return close(id);
        // 반려되거나 회수한 문서는 상세에서 열었으므로 그 화면으로 돌아갑니다.
        onDirtyChange(false);
        onOpenedChange({ mode: "detail", id: document.id });
      })} />
  );
  const notice = conflict && <Alert severity="warning" role="alert">{conflict}</Alert>;
  const detail = document && (
    <DocumentDetail key={document.id} enhanced={enhanced} preview={preview} api={api} me={me} document={document} onBack={() => close(document.id)}
      onBegin={() => { if (preview) onOpenedChange({ mode: "detail", id: document.id }); }}
      onEdit={() => {
        setConflict("");
        onOpenedChange({ mode: "edit", id: document.id });
      }}
      onDecided={(next) => {
        documents.replace(next);
        close(null);
      }}
      onChange={documents.replace}
      onConflict={(error) => {
        documents.replace(error.documents);
        // 회수된 문서처럼 더 볼 수 없으면 목록에서 이유를 알립니다.
        if (!error.documents.some((item) => item.id === document.id)) close(null);
        setConflict(error.message);
      }} />
  );
  // 배치를 바꿔도 열어 둔 결재 창과 입력한 의견은 유지합니다.
  const withList = enhanced || !detail;
  const layout = !enhanced ? "apv-documents" : detail ? "inbox-grid" : "inbox-index";
  return (
    <>
      {withList && (
        <PageHead title={view === "inbox" ? "결재함" : "내 기안"}
          description={view === "inbox" ? "내 차례가 되었거나 위임받은 문서를 확인하고 승인하거나 반려합니다." : "작성한 문서의 결재 상태를 확인하고, 돌아온 문서를 고쳐 다시 올립니다."}>
          <Select className="apv-user" size="sm" label="예제 사용자" labelPosition="left" options={people} value={me}
            onValueChange={(next) => { onOpenedChange(null); setListOnly(false); setMe(next); }} />
          <Button onClick={() => onOpenedChange({ mode: "edit" })}><PlusIcon />새 기안</Button>
        </PageHead>
      )}
      {notice}
      {documents.loading && <Skeleton shape="rounded" height={420} />}
      {documents.failed && <LoadError target="결재 문서를" onRetry={documents.reload} />}
      {documents.data && (
        <div className={layout}>
          {withList && (
            <DocumentList key={view} api={api} me={me} view={view} shown={shown} enhanced={enhanced} picked={document?.id}
              filters={filters} onFiltersChange={(next) => { setFilters(next); setListOnly(false); setConflict(""); onOpenedChange(null); }}
              returned={returned} onReturned={() => setReturned(null)} onChange={documents.replace}
              onOpen={(item) => {
                setConflict("");
                onOpenedChange({ mode: item.status === "draft" ? "edit" : "detail", id: item.id });
              }} />
          )}
          {detail && <article className={enhanced ? "pane sheet" : "apv-single"}>{detail}</article>}
        </div>
      )}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createApprovalsApi);
  const [opened, setOpened] = React.useState<Opened | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ next: () => void } | null>(null);
  const leave = useLast(leaving);
  useUnloadGuard(dirty);

  /** 저장하지 않은 입력이 있으면 버려도 되는지 확인한 뒤 next를 실행합니다. */
  const guard = (next: () => void) => (dirty ? setLeaving({ next }) : next());
  const leaveDocument = (next: () => void) => guard(() => {
    setDirty(false);
    setOpened(null);
    next();
  });
  const guarded: Situations = {
    failWrite: situations.failWrite,
    failRead: () => leaveDocument(situations.failRead),
    showEmpty: () => leaveDocument(situations.showEmpty),
    restore: () => leaveDocument(situations.restore),
  };
  return (
    <AppFrame mark={<FileCheckIcon />} service="전자결재" views={views} view={view} onViewChange={(next) => leaveDocument(() => setView(next))} situations={guarded}>
      <Documents key={key} api={api} view={view} onViewChange={setView} opened={opened} onOpenedChange={setOpened} guard={guard} onDirtyChange={setDirty} />
      <ConfirmAction open={leaving !== null} onClose={() => setLeaving(null)} title="작성한 내용을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 작성" destructive
        onConfirm={() => {
          // 창과 함께 화면을 바꿔야 새 화면의 제목이 포커스를 받을 수 있습니다.
          setLeaving(null);
          leave?.next();
        }}>
        마지막으로 저장한 뒤 바꾼 내용이 사라집니다.
      </ConfirmAction>
    </AppFrame>
  );
}
