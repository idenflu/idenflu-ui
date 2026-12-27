import * as React from "react";
import { Button, Chip, EmptyState, Heading, Segmented, TextField } from "@idenflu/idf-ui-react";
import { SearchIcon } from "@idenflu/idf-ui-react/icons";
import type { Desk, TicketStatus } from "./data";
import { agentName, draftKey, matches, statuses, type Drafts } from "./rules";

export type Filters = { status: TicketStatus | "all"; query: string };
const options = [{ value: "all", label: "전체" }, ...Object.entries(statuses).map(([value, { label }]) => ({ value, label }))];

export function TicketList({ me, mine, desk, drafts, filters, onFiltersChange, returned, onReturned, onOpen }: {
  me: string;
  /** 내가 맡은 상담만 표시합니다. */
  mine: boolean;
  desk: Desk;
  drafts: Drafts;
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  returned: string | null;
  onReturned: () => void;
  onOpen: (id: string) => void;
}) {
  const heading = React.useRef<HTMLHeadingElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  // 보던 상담이 목록에 남아 있으면 그 상담에서, 이관해서 빠졌으면 목록 제목에서 이어서 탐색합니다.
  React.useEffect(() => {
    if (!returned) return;
    (list.current?.querySelector<HTMLElement>(`[data-ticket="${returned}"]`) ?? heading.current)?.focus();
    onReturned();
  }, [returned, onReturned]);

  const { status, query } = filters;
  const customerOf = (id: string) => desk.customers.find((customer) => customer.id === id);
  const listed = desk.tickets.filter((ticket) => !mine || ticket.assignee === me);
  const shown = listed.filter((ticket) => (status === "all" || ticket.status === status) && matches(ticket, customerOf(ticket.customer), query));

  return (
    <section className="app-stack" aria-labelledby="sup-list-title">
      <div className="sup-conditions">
        <TextField ref={search} className="sup-search" type="search" size="sm" label="상담 검색" hideLabel placeholder="고객, 연락처, 제목, 상담 번호" autoComplete="off"
          prefix={<SearchIcon />} prefixDecorative value={query} onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })} />
        <Segmented label="상담 상태" size="sm" options={options} value={status} onValueChange={(value) => onFiltersChange({ ...filters, status: value as Filters["status"] })} />
      </div>
      <Heading as="h2" size="sm" id="sup-list-title" ref={heading} tabIndex={-1}>{status === "all" ? "상담" : `${statuses[status].label} 상담`} {shown.length}건</Heading>
      <p className="app-hidden" role="status">{query && `검색 결과 ${shown.length}건`}</p>
      {shown.length === 0 && (listed.length === 0
        ? <EmptyState titleAs="p" title={mine ? "맡은 상담이 없습니다" : "들어온 상담이 없습니다"}
            description={mine ? "전체 상담에서 담당자가 없는 문의를 맡을 수 있습니다." : "고객이 문의하면 여기에 나타납니다."} />
        : <EmptyState titleAs="p" title="조건에 맞는 상담이 없습니다" description="검색어를 줄이거나 다른 상태를 골라보세요."
            actions={<Button variant="outline" color="secondary" onClick={() => { onFiltersChange({ status: "all", query: "" }); search.current?.focus(); }}>조건 지우기</Button>} />)}
      {shown.length > 0 && (
        <ul className="sup-list" ref={list}>
          {shown.map((ticket) => {
            const customer = customerOf(ticket.customer);
            return (
              <li key={ticket.id}>
                <div className="sup-list-main">
                  <button type="button" className="app-text-button" data-ticket={ticket.id} onClick={() => onOpen(ticket.id)}>{ticket.title}</button>
                  <span>{customer?.name} · {customer?.company}</span>
                  <span className="app-sub">{ticket.id} · {ticket.channel} · {ticket.updatedAt}</span>
                </div>
                <div className="sup-list-state">
                  {!mine && <span className="app-sub">{agentName(ticket.assignee)}</span>}
                  {(["reply", "memo"] as const).some((kind) => drafts[draftKey(me, ticket, kind)]?.trim()) && <Chip size="sm" variant="outline">작성 중</Chip>}
                  <Chip size="sm" color={statuses[ticket.status].color}>{statuses[ticket.status].label}</Chip>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
