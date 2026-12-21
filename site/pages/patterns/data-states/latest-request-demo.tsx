import * as React from "react";
import { Chip, Button, CodeBlock, Grid, List, ListItem } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

type Team = "디자인" | "개발" | "운영";
type Member = { id: string; name: string; team: Team };
type FetchMembers = (team: Team, signal: AbortSignal) => Promise<readonly Member[]>;
type View =
  | { status: "idle" }
  | { status: "loading"; team: Team }
  | { status: "error"; team: Team }
  | { status: "success"; team: Team; items: readonly Member[] };
type ServerRequest = { id: number; team: Team; state: "pending" | "success" | "error"; respond: (ok: boolean) => void };

const members: readonly Member[] = [
  { id: "kim", name: "김하늘", team: "디자인" },
  { id: "lee", name: "이도윤", team: "개발" },
  { id: "park", name: "박서연", team: "운영" },
  { id: "choi", name: "최유진", team: "개발" },
];
const teams: readonly Team[] = ["디자인", "개발", "운영"];

/**
 * Holds each request until the reader answers it, so responses arrive in any order. Like a
 * response already on its way, it still answers after the screen has cancelled the request.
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
  const [view, setView] = React.useState<View>({ status: "idle" });
  const latest = React.useRef<AbortController | null>(null);
  const teamGroup = React.useRef<HTMLDivElement>(null);
  // Leaving the screen cancels its request, so a late response cannot update it.
  React.useEffect(() => () => latest.current?.abort(), []);

  const search = async (team: Team) => {
    // A new request makes the previous one obsolete, whichever of them answers first.
    latest.current?.abort();
    const request = new AbortController();
    latest.current = request;
    setView({ status: "loading", team });
    try {
      const items = await fetchMembers(team, request.signal);
      if (!request.signal.aborted) setView({ status: "success", team, items });
    } catch {
      if (!request.signal.aborted) setView({ status: "error", team });
    }
  };
  const retry = (team: Team) => {
    // The retry button leaves with the error, so focus moves to the team being requested again.
    teamGroup.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    void search(team);
  };
  const reset = () => {
    latest.current?.abort();
    latest.current = null;
    setView({ status: "idle" });
  };
  const current = view.status === "idle" ? null : view.team;
  const message =
    view.status === "idle"
      ? "팀을 고르면 팀원을 조회합니다."
      : view.status === "loading"
        ? `${view.team} 팀을 조회하는 중입니다.`
        : view.status === "error"
          ? `${view.team} 팀을 조회하지 못했습니다.`
          : `${view.team} 팀 ${view.items.length}명을 표시합니다.`;

  return (
    <div role="region" aria-label="팀원 조회 화면" aria-busy={view.status === "loading"} data-status={view.status} className="site-stack">
      <div ref={teamGroup} role="group" aria-label="조회할 팀" className="site-row">
        {teams.map((team) => (
          <Button key={team} size="sm" variant={current === team ? "default" : "outline"} aria-pressed={current === team} onClick={() => void search(team)}>
            {team}
          </Button>
        ))}
      </div>
      <p role="status" className="component-helper">{message}</p>
      <div className="site-row">
        {view.status === "error" && (
          <Button size="sm" onClick={() => retry(view.team)}>
            다시 시도
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={reset}>
          조회 초기화
        </Button>
      </div>
      {view.status === "success" && (
        <List aria-label="팀원 조회 결과">
          {view.items.map((member) => (
            <ListItem key={member.id}>{member.name}</ListItem>
          ))}
        </List>
      )}
    </div>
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
    <div className="site-stack">
      <h3 className="site-example-title">모의 서버</h3>
      <p className="component-helper">요청마다 성공이나 실패 응답을 보내 도착 순서를 정합니다.</p>
      {requests.length === 0 ? (
        <p className="component-helper">아직 받은 요청이 없습니다.</p>
      ) : (
        <List ref={list} tabIndex={-1} aria-label="모의 서버 요청">
          {requests.map((request) => (
            <ListItem key={request.id}>
              <span>
                요청 {request.id} · {request.team} 팀
              </span>
              {request.state === "pending" ? (
                <span className="site-row">
                  <Button size="sm" variant="outline" aria-label={`요청 ${request.id} 성공 응답`} onClick={() => answer(request, true)}>
                    성공 응답
                  </Button>
                  <Button size="sm" variant="outline" color="danger" aria-label={`요청 ${request.id} 실패 응답`} onClick={() => answer(request, false)}>
                    실패 응답
                  </Button>
                </span>
              ) : (
                <Chip color={request.state === "success" ? "success" : "danger"}>{request.state === "success" ? "성공 응답 보냄" : "실패 응답 보냄"}</Chip>
              )}
            </ListItem>
          ))}
        </List>
      )}
    </div>
  );
}

const latestRequestExample = `import { useCallback, useEffect, useRef, useState } from 'react';
import { Chip, Button, List, ListItem } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Team = '디자인' | '개발' | '운영';
type Member = { id: string; name: string; team: Team };
type FetchMembers = (team: Team, signal: AbortSignal) => Promise<readonly Member[]>;
type View =
  | { status: 'idle' }
  | { status: 'loading'; team: Team }
  | { status: 'error'; team: Team }
  | { status: 'success'; team: Team; items: readonly Member[] };
type ServerRequest = { id: number; team: Team; state: 'pending' | 'success' | 'error'; respond: (ok: boolean) => void };

const members: readonly Member[] = [
  { id: 'kim', name: '김하늘', team: '디자인' },
  { id: 'lee', name: '이도윤', team: '개발' },
  { id: 'park', name: '박서연', team: '운영' },
  { id: 'choi', name: '최유진', team: '개발' },
];
const teams: readonly Team[] = ['디자인', '개발', '운영'];

// 응답 순서를 직접 정하는 모의 서버입니다. 이미 오고 있는 응답처럼 요청을 취소한 뒤에도 응답합니다.
// 실제 앱에서는 fetch(url, { signal })로 바꿉니다.
function useMockServer() {
  const [requests, setRequests] = useState<readonly ServerRequest[]>([]);
  const nextId = useRef(1);
  const fetchMembers = useCallback<FetchMembers>(team => new Promise((resolve, reject) => {
    const id = nextId.current++;
    const respond = (ok: boolean) => {
      setRequests(list => list.map((request): ServerRequest => request.id === id ? { ...request, state: ok ? 'success' : 'error' } : request));
      if (ok) resolve(members.filter(member => member.team === team));
      else reject(new Error(\`\${team} 팀을 불러오지 못했습니다.\`));
    };
    setRequests(list => [...list, { id, team, state: 'pending', respond }]);
  }), []);
  return { requests, fetchMembers };
}

function MemberSearch({ fetchMembers }: { fetchMembers: FetchMembers }) {
  const [view, setView] = useState<View>({ status: 'idle' });
  const latest = useRef<AbortController | null>(null);
  const teamGroup = useRef<HTMLDivElement>(null);
  // 화면을 떠나면 요청을 취소해 늦은 응답이 화면을 바꾸지 않게 합니다.
  useEffect(() => () => latest.current?.abort(), []);

  const search = async (team: Team) => {
    // 새 조회가 시작되면 먼저 보낸 요청은 응답 순서와 관계없이 반영하지 않습니다.
    latest.current?.abort();
    const request = new AbortController();
    latest.current = request;
    setView({ status: 'loading', team });
    try {
      const items = await fetchMembers(team, request.signal);
      if (!request.signal.aborted) setView({ status: 'success', team, items });
    } catch {
      if (!request.signal.aborted) setView({ status: 'error', team });
    }
  };
  const retry = (team: Team) => {
    // 다시 시도 버튼은 오류와 함께 사라지므로 다시 요청하는 팀 버튼으로 포커스를 옮깁니다.
    teamGroup.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    void search(team);
  };
  const reset = () => {
    latest.current?.abort();
    latest.current = null;
    setView({ status: 'idle' });
  };
  const current = view.status === 'idle' ? null : view.team;
  const message = view.status === 'idle' ? '팀을 고르면 팀원을 조회합니다.'
    : view.status === 'loading' ? \`\${view.team} 팀을 조회하는 중입니다.\`
    : view.status === 'error' ? \`\${view.team} 팀을 조회하지 못했습니다.\`
    : \`\${view.team} 팀 \${view.items.length}명을 표시합니다.\`;

  return <div role="region" aria-label="팀원 조회 화면" aria-busy={view.status === 'loading'} style={{ display: 'grid', gap: 12 }}>
    <div ref={teamGroup} role="group" aria-label="조회할 팀" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {teams.map(team => (
        <Button key={team} size="sm" variant={current === team ? 'default' : 'outline'}
          aria-pressed={current === team} onClick={() => void search(team)}>{team}</Button>
      ))}
    </div>
    <p role="status" style={{ margin: 0 }}>{message}</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {view.status === 'error' && <Button size="sm" onClick={() => retry(view.team)}>다시 시도</Button>}
      <Button size="sm" variant="outline" onClick={reset}>조회 초기화</Button>
    </div>
    {view.status === 'success' && <List aria-label="팀원 조회 결과">
      {view.items.map(member => <ListItem key={member.id}>{member.name}</ListItem>)}
    </List>}
  </div>;
}

export function LatestRequestExample() {
  const server = useMockServer();
  const [open, setOpen] = useState(true);
  const queue = useRef<HTMLUListElement>(null);
  const answer = (request: ServerRequest, ok: boolean) => {
    request.respond(ok);
    // 응답한 행의 버튼이 사라지므로 키보드 포커스를 대기열에 남깁니다.
    requestAnimationFrame(() => (queue.current?.querySelector('button') ?? queue.current)?.focus());
  };
  return <div style={{ display: 'grid', gap: 16, maxWidth: 560 }}>
    <div><Button size="sm" variant="outline" onClick={() => setOpen(value => !value)}>
      {open ? '조회 화면 닫기' : '조회 화면 열기'}
    </Button></div>
    {open && <MemberSearch fetchMembers={server.fetchMembers} />}
    {server.requests.length > 0 && <List ref={queue} tabIndex={-1} aria-label="모의 서버 요청">
      {server.requests.map(request => <ListItem key={request.id}>
        <span>요청 {request.id} · {request.team} 팀</span>
        {request.state === 'pending'
          ? <span style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <Button size="sm" variant="outline" aria-label={\`요청 \${request.id} 성공 응답\`}
                onClick={() => answer(request, true)}>성공 응답</Button>
              <Button size="sm" variant="outline" color="danger" aria-label={\`요청 \${request.id} 실패 응답\`}
                onClick={() => answer(request, false)}>실패 응답</Button>
            </span>
          : <Chip color={request.state === 'success' ? 'success' : 'danger'}>
              {request.state === 'success' ? '성공 응답 보냄' : '실패 응답 보냄'}
            </Chip>}
      </ListItem>)}
    </List>}
  </div>;
}`;

/** Overlapping queries whose responses the reader orders by hand; only the latest request reaches the screen. */
export function LatestRequestDemo() {
  const server = useMockServer();
  const [open, setOpen] = React.useState(true);
  return (
    <Section
      id="data-state-latest-request"
      numbered={false}
      title="겹친 조회와 늦은 응답"
      description="팀 버튼을 연달아 눌러 조회를 겹친 뒤 모의 서버에서 응답 순서와 결과를 정합니다. 화면에는 마지막으로 요청한 조회만 반영하고, 초기화하거나 화면을 닫은 뒤 도착한 응답은 버립니다."
    >
      <Grid container columns={{ xs: 1, md: 2 }} gap={24} alignItems="start">
        <div className="site-stack">
          <div>
            <Button size="sm" variant="outline" onClick={() => setOpen((value) => !value)}>
              {open ? "조회 화면 닫기" : "조회 화면 열기"}
            </Button>
          </div>
          {open ? (
            <MemberSearch fetchMembers={server.fetchMembers} />
          ) : (
            <p className="component-helper">조회 화면을 닫았습니다. 다른 화면으로 이동한 경우처럼 대기 중인 요청의 응답은 반영하지 않습니다.</p>
          )}
        </div>
        <MockServerQueue requests={server.requests} />
      </Grid>
      <ul className="site-stack">
        <li>앱은 새 조회를 시작할 때 이전 요청을 AbortController로 취소하고, 응답을 반영하기 전에 그 요청의 signal이 취소되었는지 확인합니다. 초기화와 화면 이탈도 같은 방법으로 늦은 응답을 버립니다.</li>
        <li>DataState와 useDataState는 load에 같은 규칙을 적용합니다. 검색 조건을 서버에 보내는 조회처럼 요청을 직접 관리할 때 이 예제의 방법을 사용합니다.</li>
        <li>Button의 loading과 영역의 aria-busy는 진행 중임을 알릴 뿐 요청 순서를 정하지 않습니다. 저장처럼 결과를 바꾸는 요청의 중복은 서버도 막아야 합니다. <a href="#/patterns/form/states?section=form-save-pending-title">저장 중복 방지 예제</a>를 참고하세요.</li>
      </ul>
      <CodeBlock code={latestRequestExample} language="tsx" copy aria-label="겹친 조회와 늦은 응답 예시 코드" />
    </Section>
  );
}
