import * as React from "react";
import { Box, Button, Caption, Chip, Grid, List, ListItem } from "@idenflu/idf-ui-react";
import { useLatestRequest } from "../../latest-request";

type Team = "디자인" | "개발" | "운영";
type Member = { id: string; name: string; team: Team };
type FetchMembers = (team: Team, signal: AbortSignal) => Promise<readonly Member[]>;
type ServerRequest = { id: number; team: Team; state: "pending" | "success" | "error"; respond: (ok: boolean) => void };

const members: readonly Member[] = [
  { id: "kim", name: "김하늘", team: "디자인" },
  { id: "lee", name: "이도윤", team: "개발" },
  { id: "park", name: "박서연", team: "운영" },
  { id: "choi", name: "최유진", team: "개발" },
];
const teams: readonly Team[] = ["디자인", "개발", "운영"];

/**
 * Example server. Replace fetchMembers with fetch(url, { signal }). Each request waits until the
 * reader answers it, so responses arrive in any order. Like a response already on its way, it
 * still answers after the screen has aborted the request.
 */
function useMockServer() {
  const [requests, setRequests] = React.useState<readonly ServerRequest[]>([]);
  const nextId = React.useRef(1);
  const fetchMembers = React.useCallback<FetchMembers>(
    (team) =>
      new Promise((resolve, reject) => {
        const id = nextId.current++;
        const respond = (ok: boolean) => {
          setRequests((list) => list.map((request): ServerRequest => (request.id === id ? { ...request, state: ok ? "success" : "error" } : request)));
          if (ok) resolve(members.filter((member) => member.team === team));
          else reject(new Error(`${team} 팀을 불러오지 못했습니다.`));
        };
        setRequests((list) => [...list, { id, team, state: "pending", respond }]);
      }),
    []
  );
  return { requests, fetchMembers };
}

/** The app side: only the latest request may change the screen. */
function MemberSearch({ fetchMembers }: { fetchMembers: FetchMembers }) {
  const query = useLatestRequest(fetchMembers);
  const teamGroup = React.useRef<HTMLDivElement>(null);
  const items = query.data ?? [];
  const retry = () => {
    // The retry button leaves with the error, so focus moves to the team being requested again.
    teamGroup.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    query.retry();
  };
  const message = {
    idle: "팀을 고르면 팀원을 조회합니다.",
    loading: `${query.args} 팀을 조회하는 중입니다.`,
    error: `${query.args} 팀을 조회하지 못했습니다.`,
    success: `${query.args} 팀 ${items.length}명을 표시합니다.`,
  }[query.status];

  return (
    <Box role="region" aria-label="팀원 조회 화면" aria-busy={query.status === "loading"} data-status={query.status}
      display="grid" gap="var(--ids-space-05)" minWidth={0}>
      <Box ref={teamGroup} role="group" aria-label="조회할 팀" display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
        {teams.map((team) => (
          <Button key={team} size="sm" variant="outline" color="secondary" aria-pressed={query.args === team}
            onClick={() => void query.run(team)}>
            {team}
          </Button>
        ))}
      </Box>
      <Caption as="p" role="status">{message}</Caption>
      <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
        {query.status === "error" && <Button size="sm" onClick={retry}>다시 시도</Button>}
        <Button size="sm" variant="outline" onClick={query.clear}>조회 초기화</Button>
      </Box>
      {/* The previous answer belongs to another team, so it is not shown while loading or after a failure. */}
      {query.status === "success" && (
        <List aria-label="팀원 조회 결과">
          {items.map((member) => <ListItem key={member.id}>{member.name}</ListItem>)}
        </List>
      )}
    </Box>
  );
}

function MockServerQueue({ requests }: { requests: readonly ServerRequest[] }) {
  const list = React.useRef<HTMLUListElement>(null);
  const answer = (request: ServerRequest, ok: boolean) => {
    request.respond(ok);
    // The answered row loses its buttons. Keep keyboard focus in the queue.
    requestAnimationFrame(() => (list.current?.querySelector("button") ?? list.current)?.focus());
  };
  return (
    <Box display="grid" gap="var(--ids-space-05)" minWidth={0} style={{ alignContent: "start" }}>
      <strong style={{ fontWeight: "var(--ids-font-weight-semibold)" }}>모의 서버</strong>
      <Caption as="p">요청마다 성공이나 실패 응답을 보내 도착 순서를 정합니다.</Caption>
      {requests.length === 0 ? <Caption as="p">아직 받은 요청이 없습니다.</Caption> : (
        <List ref={list} tabIndex={-1} aria-label="모의 서버 요청">
          {requests.map((request) => (
            <ListItem key={request.id}>
              <span>요청 {request.id} · {request.team} 팀</span>
              {request.state === "pending" ? (
                <Box as="span" display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
                  <Button size="sm" variant="outline" aria-label={`요청 ${request.id} 성공 응답`} onClick={() => answer(request, true)}>
                    성공 응답
                  </Button>
                  <Button size="sm" variant="outline" color="danger" aria-label={`요청 ${request.id} 실패 응답`} onClick={() => answer(request, false)}>
                    실패 응답
                  </Button>
                </Box>
              ) : (
                <Chip color={request.state === "success" ? "success" : "danger"}>
                  {request.state === "success" ? "성공 응답 보냄" : "실패 응답 보냄"}
                </Chip>
              )}
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
}

export function LatestRequestExample() {
  const server = useMockServer();
  const [open, setOpen] = React.useState(true);
  return (
    <Grid container columns={{ xs: 1, md: 2 }} gap="space-06" alignItems="start">
      <Box display="grid" gap="var(--ids-space-05)" minWidth={0}>
        <div>
          <Button size="sm" variant="outline" onClick={() => setOpen((value) => !value)}>
            {open ? "조회 화면 닫기" : "조회 화면 열기"}
          </Button>
        </div>
        {open ? <MemberSearch fetchMembers={server.fetchMembers} /> : (
          <Caption as="p">조회 화면을 닫았습니다. 다른 화면으로 이동한 경우처럼 대기 중인 요청의 응답은 반영하지 않습니다.</Caption>
        )}
      </Box>
      <MockServerQueue requests={server.requests} />
    </Grid>
  );
}
