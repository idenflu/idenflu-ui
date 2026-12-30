import * as React from "react";
import { Chip, EmptyState, Heading, Timeline } from "@idenflu/idf-ui-react";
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
  const list = React.useRef<HTMLUListElement>(null);
  React.useEffect(() => {
    if (!returned) return;
    list.current?.querySelector<HTMLElement>(`[data-deal="${returned}"]`)?.focus();
    onReturned();
  }, [returned, onReturned]);
  const today = dateOf(new Date());
  const own = deals.filter((deal) => deal.customer === customer);
  const events = own.flatMap((deal) => deal.events.map((event) => ({ ...event, deal: deal.title }))).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="app-split">
      <nav aria-label="고객">
        <ul className="app-plain-list">
          {customers.map(({ value }) => {
            const { open } = totalsOf(deals.filter((deal) => deal.customer === value));
            const late = deals.filter((deal) => deal.customer === value && deal.next && deal.next.on < today).length;
            return (
              <li key={value}>
                <button type="button" className="sal-customer" aria-current={value === customer || undefined} onClick={() => onCustomerChange(value)}>
                  <span>{value}</span>
                  <span className="app-sub">진행 중 {open.count}건 · {won(open.amount)}{late > 0 && ` · 지난 활동 ${late}건`}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="app-stack sal-detail">
        <section className="app-stack" aria-labelledby="sal-customer">
          <Heading as="h2" size="md" id="sal-customer">{customer}</Heading>
          {own.length === 0 ? <EmptyState titleAs="p" title="등록한 영업 기회가 없습니다" description="파이프라인에서 이 고객의 기회를 등록하세요." /> : (
            <ul className="sal-deals" ref={list}>
              {own.map((deal) => {
                const stage = stageOf(deal.columnId);
                return (
                  <li key={deal.id}>
                    <div>
                      <button type="button" className="app-text-button" data-deal={deal.id} onClick={() => onOpen(deal.id)}>{deal.title}</button>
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
          <section className="app-stack" aria-labelledby="sal-events">
            <Heading as="h3" size="sm" id="sal-events">활동과 변경 이력 {events.length}건</Heading>
            <Timeline items={timelineOf(events)} />
          </section>
        )}
      </div>
    </div>
  );
}
