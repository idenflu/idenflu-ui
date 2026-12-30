import * as React from "react";
import { Chip, EmptyState, Heading, Select, Timeline } from "@idenflu/idf-ui-react";
import { useEnhancedLayout } from "../shared/AppFrame";
import { CustomerSummary } from "./CustomerSummary";
import { dateOf, won } from "../shared/format";
import { customers, type Deal } from "./data";
import { timelineOf } from "./DealDrawer";
import { NextActivity } from "./NextActivity";
import { isOpen, repName, stageOf, totalsOf } from "./rules";

/** 고객마다 진행 중인 기회, 약속한 후속 활동과 모든 기회의 이력을 모아 봅니다. */
export function Customers({ deals, customer, onCustomerChange, onOpen, returned, onReturned }: {
  deals: Deal[];
  customer: string;
  onCustomerChange: (customer: string) => void;
  onOpen: (id: string) => void;
  returned: string | null;
  onReturned: () => void;
}) {
  const enhanced = useEnhancedLayout();
  const detail = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLElement | null>(null);
  const show = (id: string) => {
    trigger.current = document.activeElement as HTMLElement | null;
    onOpen(id);
  };
  React.useEffect(() => {
    if (!returned) return;
    const previous = trigger.current;
    const fallback = detail.current?.querySelector<HTMLButtonElement>(`.sal-deals [data-deal="${returned}"]`);
    (previous?.isConnected && previous.dataset.deal === returned ? previous : fallback)?.focus();
    onReturned();
  }, [returned, onReturned]);
  const today = dateOf(new Date());
  const own = deals.filter((deal) => deal.customer === customer);
  const events = own.flatMap((deal) => deal.events.map((event) => ({ ...event, deal: deal.title }))).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className={enhanced ? "sal-profile" : "app-split"}>
      {enhanced && <Select className="sal-picker" label="고객 선택" options={customers} value={customer} onValueChange={onCustomerChange} />}
      <nav aria-label="고객">
        {enhanced && <h2>고객사 <span className="count">{customers.length}</span></h2>}
        <ul className="app-plain-list">
          {customers.map(({ value }, index) => {
            const { open } = totalsOf(deals.filter((deal) => deal.customer === value));
            const late = deals.filter((deal) => deal.customer === value && deal.next && deal.next.on < today).length;
            return (
              <li key={value}>
                <button type="button" className="sal-customer" aria-current={value === customer || undefined} onClick={() => onCustomerChange(value)}>
                  {enhanced && <span className="sal-emblem" data-ink={index % 4} aria-hidden="true">{value[0]}</span>}
                  <span>{value}{enhanced && late > 0 && <span className="sal-overdue">기한 지남 {late}건</span>}</span>
                  <span className="app-sub">진행 중 {open.count}건 · {won(open.amount)}{!enhanced && late > 0 && ` · 지난 활동 ${late}건`}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div ref={detail} className={enhanced ? "sal-columns" : "app-stack sal-detail"}>
        {enhanced && (
          <section className="sal-overview pane" aria-labelledby="sal-name">
            <h2 id="sal-name">{customer}</h2>
            <CustomerSummary deals={own} onOpen={show} />
          </section>
        )}
        <section className={enhanced ? "pane sal-opportunities" : "app-stack"} aria-labelledby="sal-customer">
          <Heading as="h2" size={enhanced ? "sm" : "md"} id="sal-customer">{enhanced ? <>영업 기회 <span className="count">{own.length}</span></> : customer}</Heading>
          {own.length === 0 ? <EmptyState titleAs="p" title="등록한 영업 기회가 없습니다" description="파이프라인에서 이 고객의 기회를 등록하세요." /> : (
            <ul className="sal-deals">
              {own.map((deal) => {
                const stage = stageOf(deal.columnId);
                return (
                  <li key={deal.id}>
                    <div>
                      <button type="button" className="app-text-button" data-deal={deal.id} onClick={() => show(deal.id)}>{deal.title}</button>
                      <span className="app-sub">{repName(deal.assigneeId)} · {won(deal.amount)}</span>
                      {isOpen(deal.columnId) && <NextActivity next={deal.next} />}
                    </div>
                    <Chip size="sm" color={stage.color}>{stage.title}</Chip>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        {events.length > 0 && (
          <section className={enhanced ? "pane sal-events" : "app-stack"} aria-labelledby="sal-events">
            <Heading as={enhanced ? "h2" : "h3"} size="sm" id="sal-events">활동과 변경 이력 {enhanced ? <span className="count">{events.length}</span> : `${events.length}건`}</Heading>
            <Timeline items={timelineOf(events)} />
          </section>
        )}
      </div>
    </div>
  );
}
