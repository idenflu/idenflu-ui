import * as React from "react";
import { EmptyState, Select, Skeleton, Splitter, useToast } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { now } from "../shared/format";
import { useExample, useLoad, useMedia, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { messageOf } from "../shared/server";
import { createSupportApi, type SupportApi } from "./api";
import { agents, type Desk, type Ticket } from "./data";
import type { Drafts, RequestKind, Requests } from "./rules";
import { TicketDetail } from "./TicketDetail";
import { noFilters, TicketList, type Filters } from "./TicketList";

const views = [{ value: "mine", label: "내 상담" }, { value: "all", label: "전체 상담" }] as const;
type View = (typeof views)[number]["value"];

/** 남은 시간을 세는 기준 시각입니다. 분이 바뀔 때 목록과 상세를 함께 갱신합니다. */
function useAsOf() {
  const [asOf, setAsOf] = React.useState(now);
  React.useEffect(() => {
    const timer = setInterval(() => setAsOf(now()), 5000);
    return () => clearInterval(timer);
  }, []);
  return asOf;
}

function Support({ api, view, opened, onOpenedChange, drafts, onDraftChange }: {
  api: SupportApi;
  view: View;
  opened: string | null;
  onOpenedChange: (id: string | null) => void;
  drafts: Drafts;
  onDraftChange: (key: string, text: string) => void;
}) {
  const toast = useToast();
  // 넓은 화면에서는 목록과 상세를 나란히 두고, 좁은 화면에서는 목록 대신 상세를 엽니다.
  const wide = useMedia("(min-width: 1080px)");
  const asOf = useAsOf();
  // 이관받은 사람의 화면까지 이어서 볼 수 있게 예제 사용자를 바꿉니다. 실제 앱에서는 로그인한 사람입니다.
  const [me, setMe] = React.useState(agents[0].value);
  const desk = useLoad(api.load);
  // 상담을 보고 돌아와도 검색어와 상태를 유지합니다.
  const [filters, setFilters] = React.useState<Filters>(noFilters);
  /** 목록으로 돌아왔을 때 포커스를 둘 상담입니다. */
  const [returned, setReturned] = React.useState<string | null>(null);
  /** 보내는 동안 다른 상담으로 옮겨도 결과를 그 상담에 남깁니다. 초안과 같이 사용자마다 나눕니다. */
  const [requests, setRequests] = React.useState<Requests>({});
  /** 목록에서 고른 상담은 목록에 포커스를 두고, 상세 안에서 옮긴 상담은 상세 제목으로 옮깁니다. */
  const [followed, setFollowed] = React.useState(false);
  const detail = React.useRef<HTMLHeadingElement>(null);
  const ticket = desk.data?.tickets.find((item) => item.id === opened);

  const setRequest = (id: string, request: Requests[string]) => setRequests((current) => ({ ...current, [`${me}/${id}`]: request }));
  const save = async (target: Ticket, kind: RequestKind, request: () => Promise<Desk>, message: string) => {
    setRequest(target.id, { pending: kind });
    try {
      desk.replace(await request());
      setRequest(target.id, {});
      toast.show({ severity: "success", message });
      return true;
    } catch (error) {
      setRequest(target.id, { failure: { kind, message: messageOf(error) } });
      return false;
    }
  };

  const shown = desk.data && ticket && (
    <TicketDetail key={`${me}/${ticket.id}`} api={api} me={me} ticket={ticket} desk={desk.data} asOf={asOf} beside={wide} focusOnOpen={!wide || followed} heading={detail}
      drafts={drafts} onDraftChange={onDraftChange} request={requests[`${me}/${ticket.id}`] ?? {}} onSave={save} onFailureClear={() => setRequest(ticket.id, {})}
      onChange={desk.replace}
      onOpen={(id) => {
        setFollowed(true);
        onOpenedChange(id);
      }}
      onBack={() => {
        setReturned(ticket.id);
        onOpenedChange(null);
      }} />
  );
  if (shown && !wide) return shown;
  const list = desk.data && (
    <TicketList me={me} mine={view === "mine"} desk={desk.data} asOf={asOf} opened={opened} onJump={wide ? () => detail.current?.focus() : undefined} drafts={drafts} requests={requests}
      filters={filters} onFiltersChange={setFilters} returned={returned} onReturned={() => setReturned(null)}
      onOpen={(id) => {
        setFollowed(false);
        onOpenedChange(id);
      }} />
  );
  return (
    <>
      <PageHead title={view === "mine" ? "내 상담" : "전체 상담"}
        description={view === "mine" ? "내가 맡은 문의에 답하거나 알맞은 담당자에게 넘깁니다." : "담당자가 없는 문의를 맡고, 다른 담당자의 상담도 확인합니다."}>
        <Select className="sup-user" size="sm" label="예제 사용자" labelPosition="left" options={agents.filter((agent) => !agent.away)} value={me} onValueChange={setMe} />
      </PageHead>
      {desk.loading && <Skeleton shape="rounded" height={420} />}
      {desk.failed && <LoadError target="상담을" onRetry={desk.reload} />}
      {wide && list
        ? (
          <Splitter className="sup-split" label="상담 목록 너비" defaultValue={36} min={28} max={50} start={<div className="sup-pane">{list}</div>}
            end={(
              <section className="sup-pane app-stack" aria-label="상담 상세">
                <p className="app-hidden" role="status">{ticket && `${ticket.title} 상담을 열었습니다.`}</p>
                {shown || <EmptyState titleAs="p" title="상담을 고르세요" description="왼쪽 목록에서 고른 상담의 내역과 고객 정보를 여기에서 확인합니다." />}
              </section>
            )} />
        )
        : list}
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createSupportApi);
  const [opened, setOpened] = React.useState<string | null>(null);
  const [drafts, setDrafts] = React.useState<Drafts>({});
  useUnloadGuard(Object.values(drafts).some((text) => text.trim()));

  const startOver = (next: () => void) => () => {
    setOpened(null);
    setDrafts({});
    next();
  };
  // 조회에 실패해도 보던 상담과 쓰던 내용은 남습니다. 데이터를 바꿀 때만 비웁니다.
  const reset: Situations = { ...situations, showEmpty: startOver(situations.showEmpty), restore: startOver(situations.restore) };
  return (
    <AppFrame service="고객 상담" views={views} view={view} situations={reset}
      onViewChange={(next) => {
        setOpened(null);
        setView(next);
      }}>
      <Support key={key} api={api} view={view} opened={opened} onOpenedChange={setOpened} drafts={drafts}
        onDraftChange={(name, text) => setDrafts((current) => ({ ...current, [name]: text }))} />
    </AppFrame>
  );
}
