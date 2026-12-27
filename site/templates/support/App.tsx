import * as React from "react";
import { Select, Skeleton } from "@idenflu/idf-ui-react";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { useExample, useLoad, useUnloadGuard, useView, type Situations } from "../shared/hooks";
import { createSupportApi, type SupportApi } from "./api";
import { agents } from "./data";
import type { Drafts } from "./rules";
import { TicketDetail } from "./TicketDetail";
import { TicketList, type Filters } from "./TicketList";

const views = [{ value: "mine", label: "내 상담" }, { value: "all", label: "전체 상담" }] as const;
type View = (typeof views)[number]["value"];

function Support({ api, view, opened, onOpenedChange, drafts, onDraftChange }: {
  api: SupportApi;
  view: View;
  opened: string | null;
  onOpenedChange: (id: string | null) => void;
  drafts: Drafts;
  onDraftChange: (key: string, text: string) => void;
}) {
  // 이관받은 사람의 화면까지 이어서 볼 수 있게 예제 사용자를 바꿉니다. 실제 앱에서는 로그인한 사람입니다.
  const [me, setMe] = React.useState(agents[0].value);
  const desk = useLoad(api.load);
  // 상담을 보고 돌아와도 검색어와 상태를 유지합니다.
  const [filters, setFilters] = React.useState<Filters>({ status: "all", query: "" });
  /** 목록으로 돌아왔을 때 포커스를 둘 상담입니다. */
  const [returned, setReturned] = React.useState<string | null>(null);
  const ticket = desk.data?.tickets.find((item) => item.id === opened);

  if (desk.data && ticket) return (
    <TicketDetail key={ticket.id} api={api} me={me} ticket={ticket} desk={desk.data} drafts={drafts} onDraftChange={onDraftChange}
      onChange={desk.replace} onOpen={onOpenedChange}
      onBack={() => {
        setReturned(ticket.id);
        onOpenedChange(null);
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
      {desk.data && (
        <TicketList me={me} mine={view === "mine"} desk={desk.data} drafts={drafts} filters={filters} onFiltersChange={setFilters}
          returned={returned} onReturned={() => setReturned(null)} onOpen={onOpenedChange} />
      )}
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
