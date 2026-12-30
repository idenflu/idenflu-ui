import * as React from "react";
import {
  Alert, Button, EmptyState, Heading, KanbanBoard, Select, TextField, useToast, type KanbanBoardActions, type KanbanBoardCard, type KanbanBoardChange,
} from "@idenflu/idf-ui-react";
import { won } from "../shared/format";
import { useFocusFallback } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { DealPatch, SalesApi } from "./api";
import { reps, type Deal, type OpenStage } from "./data";
import { LostDialog, WonDialog } from "./Dialogs";
import { NextActivity } from "./NextActivity";
import { isOpen, openStages, repName, stageOf, stages, totalsOf } from "./rules";

export type PipelineFilter = { query: string; assignee: string };
type Card = Deal & KanbanBoardCard;
type Failure = { patch: DealPatch; message: string };

const describe = (patch: DealPatch) => ("columnId" in patch ? `‘${stageOf(patch.columnId).title}’ 단계로 옮기지` : `담당자를 ${repName(patch.assigneeId)}님으로 바꾸지`);

export function Pipeline({ api, deals, filter, onFilterChange, onSaved, onOpen, onCreate, returned, onReturned }: {
  api: SalesApi;
  deals: Deal[];
  filter: PipelineFilter;
  onFilterChange: (filter: PipelineFilter) => void;
  onSaved: (deals: Deal[]) => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
  /** 상세를 닫은 뒤 포커스를 둘 기회입니다. */
  returned: string | null;
  onReturned: () => void;
}) {
  const toast = useToast();
  const board = React.useRef<KanbanBoardActions>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  // 저장하는 동안에만 새 위치를 먼저 보여 줍니다. 실패하면 이 값을 지워 서버가 가진 단계와 금액으로 돌아갑니다.
  const [saving, setSaving] = React.useState<Record<string, DealPatch>>({});
  const [failures, setFailures] = React.useState<Record<string, Failure>>({});
  const [selected, setSelected] = React.useState<string[]>([]);
  const [bulk, setBulk] = React.useState<{ pending: boolean; message: string }>({ pending: false, message: "" });
  const [closing, setClosing] = React.useState<{ id: string; to: "won" | "lost" } | null>(null);
  const [focus, setFocus] = React.useState<string | null>(null);
  const keepFocus = useFocusFallback(heading);

  const shows = (deal: Deal) => {
    const word = filter.query.trim().toLowerCase();
    return (!filter.assignee || deal.assigneeId === filter.assignee) && `${deal.title} ${deal.customer}`.toLowerCase().includes(word);
  };
  const cards: Card[] = deals.map((deal) => ({ ...deal, ...saving[deal.id], busy: deal.id in saving, disabled: !isOpen(deal.columnId) }));
  // 보드에 보이는 기회만 더해 카드, 건수와 금액이 항상 같은 대상을 가리킵니다.
  const shown = cards.filter(shows), totals = totalsOf(shown);
  // 이전 패키지로 내려받은 프로젝트에서도 ‘단계별 금액’으로 같은 합계를 확인할 수 있습니다.
  const columns = stages.map((stage) => ({
    ...stage,
    headerSummary: <strong className="sal-subtotal app-number">{won(totals.byStage[stage.id].amount)}</strong>,
  }));
  const picked = shown.filter((card) => selected.includes(card.id) && isOpen(card.columnId)).map((card) => card.id);

  React.useEffect(() => {
    if (!returned) return;
    if (!board.current?.focusCard(returned)) heading.current?.focus();
    onReturned();
  }, [returned, onReturned]);
  // 마감한 카드는 창이 닫힌 뒤 옮겨진 열에서 이어 갑니다.
  React.useEffect(() => {
    if (!focus || closing) return;
    if (!board.current?.focusCard(focus)) heading.current?.focus();
    setFocus(null);
  }, [focus, closing]);

  const drop = <T,>(record: Record<string, T>, ids: string[]) => Object.fromEntries(Object.entries(record).filter(([id]) => !ids.includes(id)));
  /** 요청이 끝날 때까지 카드의 다음 변경을 막습니다. 실패한 이유는 부른 곳에서 표시합니다. */
  const save = async (ids: string[], patch: DealPatch) => {
    setFailures((current) => drop(current, ids));
    setSaving((current) => ({ ...current, ...Object.fromEntries(ids.map((id) => [id, patch])) }));
    try {
      onSaved(await api.update(ids, patch));
    } finally {
      setSaving((current) => drop(current, ids));
    }
  };
  const saveOne = (id: string, patch: DealPatch) => save([id], patch).catch((error) => {
    setFailures((current) => ({ ...current, [id]: { patch, message: messageOf(error) } }));
  });
  const saveMany = async (patch: DealPatch) => {
    const ids = picked;
    setBulk({ pending: true, message: "" });
    try {
      await save(ids, patch);
      setSelected([]);
      setBulk({ pending: false, message: "" });
      toast.show({ severity: "success", message: "columnId" in patch ? `${ids.length}건을 ‘${stageOf(patch.columnId).title}’ 단계로 옮겼습니다.` : `${ids.length}건의 담당자를 ${repName(patch.assigneeId)}님으로 바꿨습니다.` });
      keepFocus();
    } catch (error) {
      setBulk({ pending: false, message: `${ids.length}건을 ${describe(patch)} 못했습니다. ${messageOf(error)} 선택한 기회는 그대로 있습니다.` });
    }
  };
  const change = (_: unknown, next: KanbanBoardChange<Card>) => {
    const { id } = next.card;
    if (next.type === "assignee") {
      if (next.toAssigneeId) void saveOne(id, { assigneeId: next.toAssigneeId });
      return;
    }
    if (next.toColumnId === next.fromColumnId) return;
    // 금액이나 사유가 필요한 마감은 창에서 저장할 때까지 카드를 옮기지 않습니다.
    if (isOpen(next.toColumnId)) void saveOne(id, { columnId: next.toColumnId });
    else setClosing({ id, to: next.toColumnId as "won" | "lost" });
  };
  const close = (request: Promise<Deal[]>, message: string) => request.then((changed) => {
    onSaved(changed);
    setFailures((current) => drop(current, changed.map((deal) => deal.id)));
    setFocus(changed[0].id);
    setClosing(null);
    toast.show({ severity: "success", message });
  });
  const target = deals.find((deal) => deal.id === closing?.id) ?? null;

  if (!deals.length) return <EmptyState titleAs="h2" title="등록한 영업 기회가 없습니다" description="고객과 예상 금액을 등록하면 단계별로 관리할 수 있습니다." actions={<Button onClick={onCreate}>첫 기회 등록</Button>} />;
  return (
    <section className="app-stack sal-pipeline" aria-labelledby="sal-title">
      <div className="sal-filter">
        <TextField label="기회나 고객 검색" type="search" autoComplete="off" value={filter.query} onChange={(event) => onFilterChange({ ...filter, query: event.target.value })} />
        <Select label="담당자" options={[{ value: "all", label: "전체" }, ...reps.map(({ id, name }) => ({ value: id, label: name }))]} value={filter.assignee || "all"} onValueChange={(assignee) => onFilterChange({ ...filter, assignee: assignee === "all" ? "" : assignee })} />
      </div>
      <div className="sal-summary">
        <Heading as="h2" size="sm" id="sal-title" ref={heading} tabIndex={-1}>진행 중 {totals.open.count}건 · {won(totals.open.amount)}</Heading>
        <details className="sal-breakdown">
          <summary>단계별 금액</summary>
          <p className="app-note">진행 중 합계에는 수주와 실주로 마감한 기회를 제외합니다.</p>
          <dl className="sal-stages">
            {stages.map((stage) => (
              <div key={stage.id} data-stage={stage.id}>
                <dt>{stage.title} {totals.byStage[stage.id].count}건</dt>
                <dd className="app-number">{won(totals.byStage[stage.id].amount)}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
      <div className="sal-bulk" role="group" aria-label="선택한 기회 바꾸기">
        <span role="status">{picked.length ? `${picked.length}건 선택` : "카드를 선택해 단계나 담당자를 일괄 변경하세요."}</span>
        {picked.length > 0 && (
          <>
            <Select label="옮길 단계" hideLabel size="sm" className="sal-bulk-field" placeholder="단계 변경" options={openStages.map(({ id, title }) => ({ value: id, label: title }))} value="" readOnly={bulk.pending}
              onValueChange={(columnId) => void saveMany({ columnId: columnId as OpenStage })} />
            <Select label="바꿀 담당자" hideLabel size="sm" className="sal-bulk-field" placeholder="담당자 변경" options={reps.map(({ id, name }) => ({ value: id, label: name }))} value="" readOnly={bulk.pending}
              onValueChange={(assigneeId) => void saveMany({ assigneeId })} />
            <Button size="sm" variant="ghost" color="secondary" disabled={bulk.pending} onClick={() => { setSelected([]); keepFocus(); }}>선택 해제</Button>
          </>
        )}
      </div>
      {bulk.message && <Alert severity="danger" role="alert">{bulk.message}</Alert>}
      <KanbanBoard<Card> label="영업 단계 보드" columns={columns} cards={cards} actionsRef={board} assignees={reps} filterCard={shows}
        compareCards={(a, b) => a.expectedOn.localeCompare(b.expectedOn)} selectable selectedCardIds={picked} onSelectedCardIdsChange={setSelected}
        onCardsChange={change} onCardOpen={(card) => onOpen(card.id)}
        renderCard={(card) => {
          const failure = failures[card.id];
          return (
            <div className="sal-card" data-picked={picked.includes(card.id) || undefined}>
              <span className="app-sub">{card.customer}</span>
              <strong className="app-number">{won(card.amount)}</strong>
              {isOpen(card.columnId) && <NextActivity next={card.next} />}
              {failure && (
                <Alert severity="danger" role="alert">
                  {describe(failure.patch)} 못했습니다. {failure.message}
                  <Button size="sm" variant="outline" color="secondary" aria-label={`‘${card.title}’ 다시 시도`} onClick={() => {
                    // 버튼이 사라지므로 같은 카드에서 이어 갑니다.
                    board.current?.focusCard(card.id);
                    void saveOne(card.id, failure.patch);
                  }}>다시 시도</Button>
                </Alert>
              )}
            </div>
          );
        }} />
      <WonDialog deal={closing?.to === "won" ? target : null} onClose={() => setClosing(null)} onSubmit={(input) => close(api.win(closing!.id, input), "수주로 마감했습니다.")} />
      <LostDialog deal={closing?.to === "lost" ? target : null} onClose={() => setClosing(null)} onSubmit={(input) => close(api.lose(closing!.id, input), "실주로 마감했습니다.")} />
    </section>
  );
}
