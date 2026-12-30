import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, Chip, DescriptionList, DescriptionListItem, Heading, Skeleton } from "@idenflu/idf-ui-react";
import { LoadError } from "../shared/AppFrame";
import { won } from "../shared/format";
import { useFocusFallback, useLoad } from "../shared/hooks";
import type { SearchApi } from "./api";
import { assignees, statuses, topics } from "./data";
import { labelOf, statusColors } from "./Results";

/** 검색 결과에서 연 문의입니다. 조회하지 못해도 검색 결과로 돌아갈 수 있습니다. */
export function Detail({ api, id, onBack }: { api: SearchApi; id: string; onBack: () => void }) {
  const loaded = useLoad(React.useCallback((signal: AbortSignal) => api.detail(id, signal), [api, id]));
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading);
  const [removed, setRemoved] = React.useState(false);
  React.useLayoutEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);
  const ticket = loaded.data?.ticket;
  return (
    <div className="app-stack adv-detail">
      <div className="app-page-head">
        <div>
          <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{ticket ? ticket.title : `문의 ${id}`}</Heading>
          {ticket && <p className="app-note">{ticket.id} · {ticket.receivedOn} 접수</p>}
        </div>
        <Button variant="outline" color="secondary" onClick={onBack}>검색 결과로</Button>
      </div>
      {loaded.loading && <Skeleton shape="rounded" height={280} />}
      {loaded.failed && <LoadError target="문의를" onRetry={() => { loaded.reload(); keepFocus(); }} />}
      {loaded.data && !ticket && (
        <Alert severity="warning" role="alert">
          <AlertTitle>문의를 찾을 수 없습니다</AlertTitle>
          <AlertDescription>다른 담당자가 삭제했거나 주소가 잘못되었습니다. 검색 결과로 돌아가 다른 문의를 고르세요.</AlertDescription>
        </Alert>
      )}
      {ticket && (
        <>
          <DescriptionList labelPosition="left">
            <DescriptionListItem label="상태"><Chip size="sm" color={statusColors[ticket.status]}>{labelOf(statuses, ticket.status)}</Chip></DescriptionListItem>
            <DescriptionListItem label="고객">{ticket.customer}</DescriptionListItem>
            <DescriptionListItem label="분류">{labelOf(topics, ticket.topic)}</DescriptionListItem>
            <DescriptionListItem label="담당자">{labelOf(assignees, ticket.assignee)}</DescriptionListItem>
            <DescriptionListItem label="주문 금액"><span className="app-number">{ticket.amount ? won(ticket.amount) : "없음"}</span></DescriptionListItem>
            <DescriptionListItem label="재문의">{ticket.reopened}회</DescriptionListItem>
          </DescriptionList>
          <section className="app-stack" aria-labelledby="adv-body">
            <Heading as="h2" size="sm" id="adv-body">문의 내용</Heading>
            <p className="adv-text">{ticket.body}</p>
          </section>
          <section className="app-stack" aria-labelledby="adv-answer">
            <Heading as="h2" size="sm" id="adv-answer">처리 결과</Heading>
            <p className="adv-text">{ticket.answer ?? "아직 처리하고 있습니다."}</p>
          </section>
          {/* 실제 앱에서는 지웁니다. 보는 사이에 문의가 없어진 상황을 확인하는 예제입니다. */}
          <section className="adv-race" aria-label="삭제된 문의 예제">
            <p>{removed ? "다른 담당자가 이 문의를 삭제했습니다. 검색 결과로 돌아가면 다음 문의에서 이어서 볼 수 있습니다." : "보는 사이에 문의가 삭제되면 돌아간 목록에서 다음 문의로 이어 갑니다."}</p>
            <Button size="sm" variant="outline" color="secondary" aria-disabled={removed || undefined}
              onClick={() => { if (!removed) { api.removeElsewhere(id); setRemoved(true); } }}>다른 담당자가 삭제하게 하기</Button>
          </section>
        </>
      )}
    </div>
  );
}
