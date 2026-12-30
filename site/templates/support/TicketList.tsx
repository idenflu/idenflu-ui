import * as React from "react";
import { Button, Chip, EmptyState, Heading, Segmented, Select, TextField } from "@idenflu/idf-ui-react";
import { SearchIcon } from "@idenflu/idf-ui-react/icons";
import type { Desk, Ticket, TicketStatus } from "./data";
import { agentName, byDeadline, deadlineOf, draftKey, matches, statuses, type Deadline, type Drafts, type Requests, type Sort } from "./rules";

export type Filters = { status: TicketStatus | "all"; query: string; sort: Sort };
export const noFilters: Filters = { status: "all", query: "", sort: "due" };
const options = [{ value: "all", label: "전체" }, ...Object.entries(statuses).map(([value, { label }]) => ({ value, label }))];

const deadlineColors: Record<Deadline["state"], "danger" | "warning" | "neutral"> = { over: "danger", soon: "warning", safe: "neutral" };
/** 기한 지남과 임박은 색과 함께 글로 구분합니다. */
export function DeadlineChip({ deadline }: { deadline: Deadline }) {
  return <Chip size="sm" color={deadlineColors[deadline.state]}>{deadline.label} · {deadline.left}</Chip>;
}

export function TicketList({ me, mine, desk, asOf, opened, onJump, drafts, requests, filters, onFiltersChange, returned, onReturned, onOpen }: {
  me: string;
  /** 내가 맡은 상담만 표시합니다. */
  mine: boolean;
  desk: Desk;
  /** 남은 시간을 계산하는 기준 시각입니다. */
  asOf: string;
  /** 옆에 열어 둔 상담입니다. */
  opened: string | null;
  /** 옆에 연 상세로 포커스를 옮깁니다. 상세가 목록 대신 열리면 없습니다. */
  onJump?: () => void;
  drafts: Drafts;
  requests: Requests;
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

  const { status, query, sort } = filters;
  const customerOf = (id: string) => desk.customers.find((customer) => customer.id === id);
  const listed = desk.tickets.filter((ticket) => !mine || ticket.assignee === me);
  const deadline = (ticket: Ticket) => deadlineOf(ticket, customerOf(ticket.customer), asOf);
  const shown = listed.filter((ticket) => (status === "all" || ticket.status === status) && matches(ticket, customerOf(ticket.customer), query));
  if (sort === "due") shown.sort(byDeadline(deadline));

  return (
    <section className="app-stack" aria-labelledby="sup-list-title">
      <div className="sup-conditions">
        <TextField ref={search} className="sup-search" type="search" size="sm" label="상담 검색" hideLabel placeholder="고객, 연락처, 제목, 상담 번호" autoComplete="off"
          prefix={<SearchIcon />} prefixDecorative value={query} onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })} />
        <Segmented label="상담 상태" size="sm" options={options} value={status} onValueChange={(value) => onFiltersChange({ ...filters, status: value as Filters["status"] })} />
      </div>
      <div className="app-section-head">
        <div>
          <Heading as="h2" size="sm" id="sup-list-title" ref={heading} tabIndex={-1}>{status === "all" ? "상담" : `${statuses[status].label} 상담`} {shown.length}건</Heading>
          <span className="app-sub app-number">{asOf} 기준</span>
        </div>
        <Select className="sup-sort" size="sm" label="정렬" hideLabel options={[{ value: "due", label: "기한 빠른 순" }, { value: "recent", label: "최근 활동 순" }]} value={sort}
          onValueChange={(value) => onFiltersChange({ ...filters, sort: value as Sort })} />
      </div>
      <p className="app-hidden" role="status">{query && `검색 결과 ${shown.length}건`}</p>
      {shown.length === 0 && (listed.length === 0
        ? <EmptyState titleAs="p" title={mine ? "맡은 상담이 없습니다" : "들어온 상담이 없습니다"}
            description={mine ? "전체 상담에서 담당자가 없는 문의를 맡을 수 있습니다." : "고객이 문의하면 여기에 나타납니다."} />
        : <EmptyState titleAs="p" title="조건에 맞는 상담이 없습니다" description="검색어를 줄이거나 다른 상태를 골라보세요."
            actions={<Button variant="outline" color="secondary" onClick={() => { onFiltersChange({ ...filters, status: "all", query: "" }); search.current?.focus(); }}>조건 지우기</Button>} />)}
      {shown.length > 0 && (
        <ul className="sup-list" ref={list}>
          {shown.map((ticket) => {
            const customer = customerOf(ticket.customer), due = deadline(ticket), current = ticket.id === opened;
            return (
              <li key={ticket.id} data-current={current || undefined}>
                <div className="sup-list-main">
                  <button type="button" className="app-text-button" data-ticket={ticket.id} aria-current={current || undefined} onClick={() => onOpen(ticket.id)}>{ticket.title}</button>
                  {current && onJump && <button type="button" className="app-text-button sup-jump" onClick={onJump}>상세로 이동</button>}
                  <span>{customer?.name} · {customer?.company}</span>
                  <span className="app-sub">{ticket.id} · {ticket.channel} · {ticket.updatedAt}</span>
                </div>
                <div className="sup-list-state">
                  {!mine && <span className="app-sub">{agentName(ticket.assignee)}</span>}
                  {due && <DeadlineChip deadline={due} />}
                  {requests[`${me}/${ticket.id}`]?.failure && <Chip size="sm" color="danger" variant="outline">처리 실패</Chip>}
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
