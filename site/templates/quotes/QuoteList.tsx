import * as React from "react";
import { Button, Chip, EmptyState, Heading, Segmented, useToast } from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useFocusFallback, useLast } from "../shared/hooks";
import type { QuotesApi } from "./api";
import type { Quote, Workspace } from "./data";
import { money, titleOf, totalsOf } from "./rules";

export type Filter = "all" | Quote["status"];
const filters = [{ value: "all", label: "전체" }, { value: "draft", label: "작성 중" }, { value: "issued", label: "발행" }];

export function QuoteList({ api, workspace, filter, onFilterChange, returned, onReturned, onChange, onOpen }: {
  api: QuotesApi;
  workspace: Workspace;
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
  returned: { id: string | null } | null;
  onReturned: () => void;
  onChange: (workspace: Workspace) => void;
  onOpen: (quote: Quote) => void;
}) {
  const toast = useToast();
  const [removing, setRemoving] = React.useState<Quote | null>(null);
  const removed = useLast(removing);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const keepFocus = useFocusFallback(heading, removing !== null);
  // 보던 견적이 목록에 있으면 그 견적에서, 없으면 목록 제목에서 이어서 탐색합니다.
  React.useEffect(() => {
    if (!returned) return;
    (list.current?.querySelector<HTMLElement>(`[data-quote="${returned.id}"]`) ?? heading.current)?.focus();
    onReturned();
  }, [returned, onReturned]);

  const shown = workspace.quotes.filter((quote) => filter === "all" || quote.status === filter);
  const label = filters.find((item) => item.value === filter)?.label;
  const customerOf = (quote: Quote) => (quote.recipient ?? workspace.customers.find((customer) => customer.id === quote.customerId))?.name ?? "거래처 미정";
  return (
    <section className="app-stack" aria-labelledby="quo-list-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="quo-list-title" ref={heading} tabIndex={-1}>{label} {shown.length}건</Heading>
        <Segmented label="견적 상태" size="sm" options={filters} value={filter} onValueChange={(value) => onFilterChange(value as Filter)} />
      </div>
      {shown.length === 0 ? (
        <EmptyState titleAs="p" title={filter === "all" ? "작성한 견적서가 없습니다" : `${label} 견적서가 없습니다`}
          description={filter === "all" ? "새 견적을 눌러 첫 견적서를 작성하세요." : "다른 상태를 고르거나 새 견적을 작성하세요."} />
      ) : (
        <ul className="quo-list" ref={list}>
          {shown.map((quote) => (
            <li key={quote.id}>
              <div className="quo-list-main">
                <button type="button" className="app-text-button" data-quote={quote.id} onClick={() => onOpen(quote)}>{titleOf(quote)}</button>
                <span className="app-sub">{customerOf(quote)} · {quote.id}{quote.validUntil && ` · ${quote.validUntil}까지`}</span>
              </div>
              <span className="app-number">{money(totalsOf(quote).total)}</span>
              <span className="quo-list-state">
                {quote.status === "draft" && <Button size="sm" variant="ghost" color="danger" aria-label={`${titleOf(quote)} 삭제`} onClick={() => setRemoving(quote)}>삭제</Button>}
                <Chip size="sm" color={quote.status === "draft" ? "neutral" : "success"}>{quote.status === "draft" ? "작성 중" : "발행"}</Chip>
              </span>
            </li>
          ))}
        </ul>
      )}
      <ConfirmAction open={removing !== null} onClose={() => setRemoving(null)} title="작성 중인 견적을 삭제할까요?" confirmLabel="삭제" destructive
        onConfirm={async () => {
          if (!removed) return;
          onChange(await api.removeDraft(removed.id));
          toast.show({ severity: "success", message: `‘${titleOf(removed)}’ 견적을 삭제했습니다.` });
          keepFocus();
        }}>
        {removed && `‘${titleOf(removed)}’에 입력한 내용이 사라지며 되돌릴 수 없습니다.`}
      </ConfirmAction>
    </section>
  );
}
