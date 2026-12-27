import * as React from "react";
import { Button, Skeleton } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useExample, useLast, useLoad, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { createQuotesApi, type QuotesApi } from "./api";
import { CustomerDialog, CustomerList } from "./Customers";
import { createDates, createValues, type Customer, type Quote, type QuoteValues } from "./data";
import { QuoteEditor } from "./QuoteEditor";
import { QuoteList, type Filter } from "./QuoteList";
import { SheetScreen } from "./QuoteSheet";
import { titleOf } from "./rules";

const views = [{ value: "quotes", label: "견적서" }, { value: "customers", label: "거래처" }] as const;
type View = (typeof views)[number]["value"];
/** 목록 대신 표시할 화면입니다. id가 없으면 새 견적이고, 이때 values는 복사한 내용입니다. */
type Opened = { mode: "edit"; id: string | null; values: QuoteValues } | { mode: "sheet"; id: string };

const toValues = ({ title, customerId, contact, quotedOn, validUntil, items, tax, discount, note }: Quote): QuoteValues =>
  ({ title, customerId, contact, quotedOn, validUntil, items, tax, discount, note });

function Quotes({ api, view, opened, onOpenedChange, guard, onDirtyChange }: {
  api: QuotesApi;
  view: View;
  opened: Opened | null;
  onOpenedChange: (opened: Opened | null) => void;
  guard: (next: () => void) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const workspace = useLoad(api.load);
  const [filter, setFilter] = React.useState<Filter>("all");
  /** 목록으로 돌아왔을 때 포커스를 둘 견적입니다. null이면 목록 제목입니다. */
  const [returned, setReturned] = React.useState<{ id: string | null } | null>(null);
  const [editing, setEditing] = React.useState<{ customer?: Customer } | null>(null);
  const close = (id: string | null) => {
    onDirtyChange(false);
    onOpenedChange(null);
    setReturned({ id });
  };
  const { data } = workspace;

  if (data && opened?.mode === "edit") return (
    <QuoteEditor api={api} id={opened.id} initial={opened.values} customers={data.customers} onDirtyChange={onDirtyChange} onChange={workspace.replace}
      onIssued={(id) => { onDirtyChange(false); onOpenedChange({ mode: "sheet", id }); }} onCancel={(id) => guard(() => close(id))} />
  );
  const quote = opened?.mode === "sheet" ? data?.quotes.find((item) => item.id === opened.id) : undefined;
  if (quote?.recipient) return (
    <SheetScreen key={quote.id} title={titleOf(quote)} description={`${quote.recipient.name} · ${quote.updatedAt} 발행`}
      number={quote.id} quote={quote} recipient={quote.recipient}>
      <Button variant="outline" color="secondary" onClick={() => close(quote.id)}>목록으로</Button>
      <Button variant="outline" color="secondary" onClick={() => onOpenedChange({ mode: "edit", id: null, values: { ...toValues(quote), ...createDates() } })}>복사해서 새로 작성</Button>
      <Button onClick={() => window.print()}>인쇄 · PDF 저장</Button>
    </SheetScreen>
  );
  const listing = view === "quotes";
  return (
    <>
      <PageHead title={listing ? "견적서" : "거래처"}
        description={listing ? "품목과 할인을 입력해 견적서를 만들고, 발행한 견적서를 인쇄합니다." : "견적서에 적을 거래처 정보를 관리합니다. 이미 발행한 견적서는 바뀌지 않습니다."}>
        {listing
          ? <Button disabled={!data} onClick={() => onOpenedChange({ mode: "edit", id: null, values: createValues() })}><PlusIcon />새 견적</Button>
          : <Button disabled={!data} onClick={() => setEditing({})}><PlusIcon />거래처 등록</Button>}
      </PageHead>
      {workspace.loading && <Skeleton shape="rounded" height={360} />}
      {workspace.failed && <LoadError target={listing ? "견적서를" : "거래처를"} onRetry={workspace.reload} />}
      {data && (listing
        ? <QuoteList api={api} workspace={data} filter={filter} onFilterChange={setFilter} returned={returned} onReturned={() => setReturned(null)} onChange={workspace.replace}
            onOpen={(item) => onOpenedChange(item.status === "draft" ? { mode: "edit", id: item.id, values: toValues(item) } : { mode: "sheet", id: item.id })} />
        : <CustomerList customers={data.customers} onEdit={(customer) => setEditing({ customer })} />)}
      <CustomerDialog api={api} target={editing} onClose={() => setEditing(null)} onSaved={(next) => workspace.replace(next)} />
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createQuotesApi);
  const [opened, setOpened] = React.useState<Opened | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ next: () => void } | null>(null);
  const leave = useLast(leaving);
  useUnloadGuard(dirty);

  /** 저장하지 않은 입력이 있으면 버려도 되는지 확인한 뒤 next를 실행합니다. */
  const guard = (next: () => void) => (dirty ? setLeaving({ next }) : next());
  const leaveQuote = (next: () => void) => guard(() => {
    setDirty(false);
    setOpened(null);
    next();
  });
  const guarded: Situations = {
    failWrite: situations.failWrite,
    failRead: () => leaveQuote(situations.failRead),
    showEmpty: () => leaveQuote(situations.showEmpty),
    restore: () => leaveQuote(situations.restore),
  };
  return (
    <AppFrame service="견적 관리" views={views} view={view} onViewChange={(next) => leaveQuote(() => setView(next))} situations={guarded}>
      <Quotes key={key} api={api} view={view} opened={opened} onOpenedChange={setOpened} guard={guard} onDirtyChange={setDirty} />
      <ConfirmAction open={leaving !== null} onClose={() => setLeaving(null)} title="작성한 내용을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 작성" destructive
        onConfirm={() => {
          // 창과 함께 화면을 바꿔야 새 화면이 포커스를 받을 수 있습니다.
          setLeaving(null);
          leave?.next();
        }}>
        마지막으로 저장한 뒤 바꾼 내용이 사라집니다.
      </ConfirmAction>
    </AppFrame>
  );
}
