import * as React from "react";
import { Skeleton } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useLast, useLoad, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { createContractsApi, type ContractsApi } from "./api";
import { ContractEditor } from "./ContractEditor";
import { ContractList } from "./ContractList";
import type { Contract } from "./data";

const views = [{ value: "registered", label: "계약" }, { value: "drafts", label: "작성 중" }] as const;
type View = (typeof views)[number]["value"];
/** contract가 없으면 새 계약입니다. */
type Editing = { contract?: Contract };

function Contracts({ api, view, onViewChange, editing, onEditingChange, guard, confirming, onDirtyChange, flushRef }: {
  api: ContractsApi;
  view: View;
  onViewChange: (view: View) => void;
  editing: Editing | null;
  onEditingChange: (editing: Editing | null) => void;
  guard: (next: () => void) => void;
  confirming: boolean;
  onDirtyChange: (dirty: boolean) => void;
  flushRef: React.RefObject<(() => Promise<boolean>) | null>;
}) {
  const contracts = useLoad(api.list);
  // 편집을 마치면 처음 눌렀던 버튼 대신 목록 제목에서 이어서 탐색합니다.
  const [returned, setReturned] = React.useState(false);
  const close = () => {
    onDirtyChange(false);
    onEditingChange(null);
    setReturned(true);
  };
  if (editing && contracts.data) return (
    <ContractEditor api={api} contract={editing.contract} paused={confirming} onDirtyChange={onDirtyChange} flushRef={flushRef} onSaved={contracts.replace} onCancel={() => guard(close)}
      onRegistered={() => {
        onViewChange("registered");
        close();
      }} />
  );
  return (
    <>
      <PageHead title={view === "registered" ? "계약 관리" : "작성 중인 계약"}
        description={view === "registered" ? "등록한 계약을 확인하고 고칩니다." : "자동으로 저장한 초안을 열어 이어서 작성합니다."} />
      {contracts.loading && <Skeleton shape="rounded" height={420} />}
      {contracts.failed && <LoadError target="계약을" onRetry={contracts.reload} />}
      {contracts.data && (
        <ContractList key={view} api={api} drafts={view === "drafts"} contracts={contracts.data} onChange={contracts.replace} focusTitle={returned && !confirming}
          onOpen={(contract) => onEditingChange({ contract })} />
      )}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createContractsApi);
  const [editing, setEditing] = React.useState<Editing | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ next: () => void } | null>(null);
  const leave = useLast(leaving);
  useUnloadGuard(dirty);

  const flushRef = React.useRef<(() => Promise<boolean>) | null>(null);
  /** 저장하지 않은 입력이 있으면 버려도 되는지 확인한 뒤 next를 실행합니다. */
  const confirmLeave = (next: () => void) => (dirty ? setLeaving({ next }) : next());
  /** 다른 화면으로 옮길 때는 초안의 남은 입력을 저장합니다. 저장할 수 없을 때만 확인합니다. */
  const guard = (next: () => void) => {
    if (!dirty || !flushRef.current) return confirmLeave(next);
    void flushRef.current().then((saved) => (saved ? next() : setLeaving({ next })));
  };
  const closing = (next: () => void) => () => {
    setDirty(false);
    setEditing(null);
    next();
  };
  // 예제 상황은 데이터를 다시 여는 동작이므로 저장하지 않고 바로 확인합니다.
  const guarded: Situations = {
    failWrite: situations.failWrite,
    failRead: () => confirmLeave(closing(situations.failRead)),
    showEmpty: () => confirmLeave(closing(situations.showEmpty)),
    restore: () => confirmLeave(closing(situations.restore)),
  };
  return (
    <AppFrame service="계약 관리" views={views} view={view} onViewChange={(next) => guard(closing(() => setView(next)))} situations={guarded}>
      <Contracts key={key} api={api} view={view} onViewChange={setView} editing={editing} onEditingChange={setEditing} guard={guard}
        confirming={leaving !== null} onDirtyChange={setDirty} flushRef={flushRef} />
      <ConfirmAction open={leaving !== null} onClose={() => setLeaving(null)} title="작성한 내용을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 작성" destructive
        onConfirm={() => leave?.next()}>
        마지막으로 저장한 뒤 바꾼 내용이 사라집니다.
      </ConfirmAction>
    </AppFrame>
  );
}
