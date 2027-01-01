import * as React from "react";
import {
  Chip,
  Button,
  Checkbox,
  Grid,
  List,
  ListItem,
  MultiSelect,
  SearchSelect,
  type SelectOption,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

type SearchStatus = "success" | "loading" | "error";
type FetchEmployees = (query: string, signal: AbortSignal) => Promise<SelectOption[]>;
type RequestState = "pending" | "applied" | "ignored" | "failed";
type ServerRequest = { id: number; field: string; query: string; state: RequestState };

// The employee number and team are in the description, so a label filter would miss them.
const employees: readonly SelectOption[] = [
  { value: "E1021", label: "김하늘", description: "E1021 · 디자인팀" },
  { value: "E1022", label: "이도윤", description: "E1022 · 개발팀" },
  { value: "E1023", label: "박서연", description: "E1023 · 개발팀" },
  { value: "E1024", label: "최유진", description: "E1024 · 개인정보보호팀" },
  { value: "E1025", label: "정민준", description: "E1025 · 운영팀" },
  { value: "E1026", label: "강지우", description: "E1026 · 개발팀 · 휴직", disabled: true },
  { value: "E1027", label: "윤서아", description: "E1027 · 마케팅팀" },
];
// Saved values come with their labels before anything is searched.
const savedOptions: readonly SelectOption[] = [
  { value: "E1025", label: "정민준" },
  { value: "E1021", label: "김하늘" },
];
const requestChips: Record<RequestState, { color: "neutral" | "success" | "warning" | "danger"; text: string }> = {
  pending: { color: "neutral", text: "응답 대기" },
  applied: { color: "success", text: "결과 반영" },
  ignored: { color: "warning", text: "늦은 응답 무시" },
  failed: { color: "danger", text: "실패 응답" },
};

// The saved owner as the server returns them after leaving the company.
const withInactiveOwner = (employee: SelectOption): SelectOption =>
  employee.value === "E1025" ? { ...employee, description: "E1025 · 운영팀 · 퇴사", disabled: true } : employee;

const arrayText = (values: readonly string[]) =>
  `[${values.map((value) => JSON.stringify(value)).join(", ")}]`;

/**
 * Answers a one-letter search after 1.2 seconds and longer ones after 0.4 seconds, so a request
 * for 개 arrives after the one for 개발. Like a response already on its way, it still answers a
 * request the screen has cancelled; the log shows whether the screen applied it.
 */
function useMockServer() {
  const [requests, setRequests] = React.useState<readonly ServerRequest[]>([]);
  const [failNext, setFailNext] = React.useState(false);
  const [ownerInactive, setOwnerInactive] = React.useState(false);
  const failing = React.useRef(false);
  const inactive = React.useRef(false);
  const nextId = React.useRef(1);
  const changeFailNext = (next: boolean) => {
    failing.current = next;
    setFailNext(next);
  };
  // Applies from the next response, like a change saved on the server while the screen stays open.
  const changeOwnerInactive = (next: boolean) => {
    inactive.current = next;
    setOwnerInactive(next);
  };
  const fetchEmployees = React.useCallback(
    (field: string, query: string, signal: AbortSignal) =>
      new Promise<SelectOption[]>((resolve, reject) => {
        const id = nextId.current++;
        setRequests((list) => [{ id, field, query, state: "pending" as const }, ...list].slice(0, 6));
        window.setTimeout(
          () => {
            // Only a response the screen still waits for fails, so the search text typed last shows it.
            const fail = !signal.aborted && failing.current;
            if (fail) {
              failing.current = false;
              setFailNext(false);
            }
            const state: RequestState = signal.aborted ? "ignored" : fail ? "failed" : "applied";
            setRequests((list) => list.map((request) => (request.id === id ? { ...request, state } : request)));
            if (fail) reject(new Error(`${query} 검색에 실패했습니다.`));
            else {
              const needle = query.toLocaleLowerCase();
              resolve(
                employees
                  .map((employee) => (inactive.current ? withInactiveOwner(employee) : employee))
                  .filter((employee) => `${employee.label} ${employee.description}`.toLocaleLowerCase().includes(needle))
              );
            }
          },
          query.length <= 1 ? 1200 : 400
        );
      }),
    []
  );
  return { requests, failNext, changeFailNext, ownerInactive, changeOwnerInactive, fetchEmployees };
}

/** The app side: requests results for each search text and applies only the latest response. */
function useEmployeeSearch(fetchEmployees: FetchEmployees) {
  const [options, setOptions] = React.useState<SelectOption[]>([]);
  const [searchStatus, setSearchStatus] = React.useState<SearchStatus>("success");
  const latest = React.useRef<AbortController | null>(null);
  // Leaving the screen cancels the request, so a late response cannot update it.
  React.useEffect(() => () => latest.current?.abort(), []);
  const search = (query: string) => {
    // A new search text makes the previous request obsolete, whichever of them answers first.
    latest.current?.abort();
    latest.current = null;
    const text = query.trim();
    if (!text) {
      setOptions([]);
      setSearchStatus("success");
      return;
    }
    const request = new AbortController();
    latest.current = request;
    // Mark the results as loading at once so the previous ones cannot be chosen.
    setSearchStatus("loading");
    fetchEmployees(text, request.signal).then(
      (items) => {
        if (request.signal.aborted) return;
        setOptions(items);
        setSearchStatus("success");
      },
      () => {
        if (!request.signal.aborted) setSearchStatus("error");
      }
    );
  };
  return { options, searchStatus, onQueryChange: search, onRetry: search };
}

function EmployeeFields({ fetchEmployees }: { fetchEmployees: ReturnType<typeof useMockServer>["fetchEmployees"] }) {
  const owner = useEmployeeSearch((query, signal) => fetchEmployees("담당자", query, signal));
  const members = useEmployeeSearch((query, signal) => fetchEmployees("참여자", query, signal));
  const [ownerValue, setOwnerValue] = React.useState("E1025");
  const [memberValues, setMemberValues] = React.useState<string[]>(["E1021"]);
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  return (
    <form
      className="site-stack"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSubmitted(`담당자 ${JSON.stringify(data.get("owner"))} · 참여자 ${arrayText(data.getAll("members") as string[])}`);
      }}
    >
      <SearchSelect
        label="담당자 · 서버 검색"
        name="owner"
        searchMode="server"
        {...owner}
        selectedOptions={savedOptions}
        value={ownerValue}
        onValueChange={setOwnerValue}
        placeholder="이름·사번·팀 검색"
        clearable
      />
      <MultiSelect
        label="참여자 · 서버 검색"
        name="members"
        searchable
        searchMode="server"
        {...members}
        selectedOptions={savedOptions}
        value={memberValues}
        onValueChange={setMemberValues}
        presentation="inline"
        showSelectAll
        clearable
      />
      <p className="component-helper">
        value: 담당자 {JSON.stringify(ownerValue)} · 참여자 {arrayText(memberValues)}
      </p>
      <div>
        <Button type="submit" variant="outline" color="secondary">
          제출값 확인
        </Button>
      </div>
      <p className="component-helper" role="status">
        {submitted == null ? "제출값 확인을 누르면 FormData를 표시합니다." : `마지막 제출값 · ${submitted}`}
      </p>
    </form>
  );
}

function MockServerPanel({ server }: { server: ReturnType<typeof useMockServer> }) {
  return (
    <div className="site-stack">
      <h3 className="site-example-title">모의 서버</h3>
      <p className="component-helper">1글자 검색어는 1.2초, 2글자 이상은 0.4초 뒤에 응답합니다.</p>
      <Checkbox
        label="다음 응답 실패"
        description="켜면 화면이 기다리는 다음 응답 하나가 실패하고 다시 꺼집니다."
        checked={server.failNext}
        onChange={(event) => server.changeFailNext(event.target.checked)}
      />
      <Checkbox
        label="정민준 퇴사 처리"
        description="켜고 ‘운영’을 검색한 뒤 목록을 닫고 제출값을 확인하세요. 끄고 ‘운영’을 다시 검색하면 복구됩니다."
        checked={server.ownerInactive}
        onChange={(event) => server.changeOwnerInactive(event.target.checked)}
      />
      {server.requests.length === 0 ? (
        <p className="component-helper">아직 받은 요청이 없습니다.</p>
      ) : (
        <List aria-label="모의 서버 요청 기록">
          {server.requests.map((request) => (
            <ListItem key={request.id}>
              <span>
                요청 {request.id} · {request.field} · ‘{request.query}’
              </span>
              <Chip color={requestChips[request.state].color}>{requestChips[request.state].text}</Chip>
            </ListItem>
          ))}
        </List>
      )}
    </div>
  );
}

const serverSearchExample = `import { useCallback, useEffect, useRef, useState } from 'react';
import { Chip, Button, Checkbox, List, ListItem, MultiSelect, SearchSelect, type SelectOption } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type SearchStatus = 'success' | 'loading' | 'error';
type FetchEmployees = (query: string, signal: AbortSignal) => Promise<SelectOption[]>;
type RequestState = 'pending' | 'applied' | 'ignored' | 'failed';
type ServerRequest = { id: number; field: string; query: string; state: RequestState };

// 사번과 팀은 description에 있어 label로 거르면 찾을 수 없습니다.
const employees: readonly SelectOption[] = [
  { value: 'E1021', label: '김하늘', description: 'E1021 · 디자인팀' },
  { value: 'E1022', label: '이도윤', description: 'E1022 · 개발팀' },
  { value: 'E1023', label: '박서연', description: 'E1023 · 개발팀' },
  { value: 'E1024', label: '최유진', description: 'E1024 · 개인정보보호팀' },
  { value: 'E1025', label: '정민준', description: 'E1025 · 운영팀' },
  { value: 'E1026', label: '강지우', description: 'E1026 · 개발팀 · 휴직', disabled: true },
  { value: 'E1027', label: '윤서아', description: 'E1027 · 마케팅팀' },
];
// 저장된 값은 검색하기 전에도 표시할 수 있도록 라벨과 함께 받습니다.
const savedOptions: readonly SelectOption[] = [
  { value: 'E1025', label: '정민준' },
  { value: 'E1021', label: '김하늘' },
];
// 퇴사한 저장 담당자를 서버가 선택할 수 없는 항목으로 반환하는 경우입니다.
const withInactiveOwner = (employee: SelectOption): SelectOption =>
  employee.value === 'E1025' ? { ...employee, description: 'E1025 · 운영팀 · 퇴사', disabled: true } : employee;
const requestChips = {
  pending: { color: 'neutral', text: '응답 대기' },
  applied: { color: 'success', text: '결과 반영' },
  ignored: { color: 'warning', text: '늦은 응답 무시' },
  failed: { color: 'danger', text: '실패 응답' },
} as const;

// 응답 순서를 재현하는 모의 서버입니다. 1글자 검색어는 1.2초, 2글자 이상은 0.4초 뒤에 응답하고,
// 이미 오고 있는 응답처럼 취소된 요청에도 응답합니다. 실제 앱에서는 fetch(url, { signal })로 바꿉니다.
function useMockServer() {
  const [requests, setRequests] = useState<readonly ServerRequest[]>([]);
  const [failNext, setFailNext] = useState(false);
  const [ownerInactive, setOwnerInactive] = useState(false);
  const failing = useRef(false);
  const inactive = useRef(false);
  const nextId = useRef(1);
  const changeFailNext = (next: boolean) => {
    failing.current = next;
    setFailNext(next);
  };
  // 화면을 연 채로 서버에 저장된 변경처럼 다음 응답부터 반영합니다.
  const changeOwnerInactive = (next: boolean) => {
    inactive.current = next;
    setOwnerInactive(next);
  };
  const fetchEmployees = useCallback((field: string, query: string, signal: AbortSignal) =>
    new Promise<SelectOption[]>((resolve, reject) => {
      const id = nextId.current++;
      setRequests(list => [{ id, field, query, state: 'pending' as const }, ...list].slice(0, 6));
      window.setTimeout(() => {
        // 화면이 기다리는 응답만 실패시켜 마지막으로 입력한 검색어에서 실패를 확인합니다.
        const fail = !signal.aborted && failing.current;
        if (fail) {
          failing.current = false;
          setFailNext(false);
        }
        const state: RequestState = signal.aborted ? 'ignored' : fail ? 'failed' : 'applied';
        setRequests(list => list.map(request => request.id === id ? { ...request, state } : request));
        if (fail) reject(new Error(query + ' 검색에 실패했습니다.'));
        else resolve(employees
          .map(employee => inactive.current ? withInactiveOwner(employee) : employee)
          .filter(employee =>
            (employee.label + ' ' + employee.description).toLocaleLowerCase().includes(query.toLocaleLowerCase())));
      }, query.length <= 1 ? 1200 : 400);
    }), []);
  return { requests, failNext, changeFailNext, ownerInactive, changeOwnerInactive, fetchEmployees };
}

// 검색어마다 결과를 요청하고 마지막 요청의 응답만 반영합니다.
function useEmployeeSearch(fetchEmployees: FetchEmployees) {
  const [options, setOptions] = useState<SelectOption[]>([]);
  const [searchStatus, setSearchStatus] = useState<SearchStatus>('success');
  const latest = useRef<AbortController | null>(null);
  // 화면을 떠나면 요청을 취소해 늦은 응답이 화면을 바꾸지 않게 합니다.
  useEffect(() => () => latest.current?.abort(), []);
  const search = (query: string) => {
    // 새 검색어가 들어오면 먼저 보낸 요청은 응답 순서와 관계없이 반영하지 않습니다.
    latest.current?.abort();
    latest.current = null;
    const text = query.trim();
    if (!text) {
      setOptions([]);
      setSearchStatus('success');
      return;
    }
    const request = new AbortController();
    latest.current = request;
    // 이전 결과를 고를 수 없도록 요청을 보내는 즉시 loading으로 바꿉니다.
    setSearchStatus('loading');
    fetchEmployees(text, request.signal).then(
      items => {
        if (request.signal.aborted) return;
        setOptions(items);
        setSearchStatus('success');
      },
      () => {
        if (!request.signal.aborted) setSearchStatus('error');
      },
    );
  };
  return { options, searchStatus, onQueryChange: search, onRetry: search };
}

export function ServerSearchExample() {
  const server = useMockServer();
  const owner = useEmployeeSearch((query, signal) => server.fetchEmployees('담당자', query, signal));
  const members = useEmployeeSearch((query, signal) => server.fetchEmployees('참여자', query, signal));
  const [ownerValue, setOwnerValue] = useState('E1025');
  const [memberValues, setMemberValues] = useState<string[]>(['E1021']);
  const [submitted, setSubmitted] = useState<string | null>(null);

  return <form style={{ display: 'grid', gap: 16, maxWidth: 560 }} onSubmit={event => {
    event.preventDefault();
    // 선택할 수 없는 항목은 value에 남아 있어도 FormData에서 빠집니다.
    const data = new FormData(event.currentTarget);
    setSubmitted('담당자 ' + JSON.stringify(data.get('owner')) + ' · 참여자 ' + JSON.stringify(data.getAll('members')));
  }}>
    <SearchSelect label="담당자" name="owner" searchMode="server" {...owner} selectedOptions={savedOptions}
      value={ownerValue} onValueChange={setOwnerValue} placeholder="이름·사번·팀 검색" clearable />
    <MultiSelect label="참여자" name="members" searchable searchMode="server" {...members} selectedOptions={savedOptions}
      value={memberValues} onValueChange={setMemberValues} presentation="inline" showSelectAll clearable />
    <p style={{ margin: 0 }}>value: 담당자 {JSON.stringify(ownerValue)} · 참여자 {JSON.stringify(memberValues)}</p>
    <div><Button type="submit" variant="outline" color="secondary">제출값 확인</Button></div>
    <p style={{ margin: 0 }} role="status">{submitted == null ? '제출값 확인을 누르면 FormData를 표시합니다.' : '마지막 제출값 · ' + submitted}</p>
    <Checkbox label="다음 응답 실패" description="켜면 화면이 기다리는 다음 응답 하나가 실패하고 다시 꺼집니다."
      checked={server.failNext} onChange={event => server.changeFailNext(event.target.checked)} />
    <Checkbox label="정민준 퇴사 처리" description="켜고 ‘운영’을 검색한 뒤 목록을 닫고 제출값을 확인하세요. 끄고 ‘운영’을 다시 검색하면 복구됩니다."
      checked={server.ownerInactive} onChange={event => server.changeOwnerInactive(event.target.checked)} />
    {server.requests.length > 0 && <List aria-label="모의 서버 요청 기록">
      {server.requests.map(request => <ListItem key={request.id}>
        <span>요청 {request.id} · {request.field} · ‘{request.query}’</span>
        <Chip color={requestChips[request.state].color}>{requestChips[request.state].text}</Chip>
      </ListItem>)}
    </List>}
  </form>;
}`;

/** Server results for the search text, out-of-order responses, failure and retry. */
export function SelectServerSearchDemo() {
  const server = useMockServer();
  return (
    <Section
      id="select-server-search"
      numbered={false}
      title="서버 검색과 다시 시도"
      description={'searchMode="server"는 앱이 전달한 결과를 그대로 표시합니다. 담당자에 ‘E1022’를 입력하면 이도윤이 표시됩니다. ‘다음 응답 실패’를 켜고 검색한 뒤 Enter를 눌러 같은 검색어로 다시 시도할 수 있습니다.'}
    >
      <ExampleFrame language="tsx" label="서버 검색 예시 코드" code={serverSearchExample}>
        <Grid container columns={{ xs: 1, md: 2 }} gap={24} alignItems="start">
          <EmployeeFields fetchEmployees={server.fetchEmployees} />
          <MockServerPanel server={server} />
        </Grid>
      </ExampleFrame>
      <ul className="site-stack">
        <li>
          ‘개발’을 입력하면 ‘개’ 응답이 늦게 도착해도 ‘개발’ 결과만 남습니다. onQueryChange는 한글 조합 중 입력을 포함해 검색어가 바뀔 때마다 호출합니다. 앱은 새 요청 전에 이전 요청을 AbortController로 취소하고, 응답을 반영하기 전에 그 요청이 취소되었는지 확인합니다. 요청 수를 줄이려고 디바운스하더라도 searchStatus는 검색어가 바뀐 즉시 loading으로 바꿔 이전 결과를 고를 수 없게 하세요.
        </li>
        <li>
          검색 중과 실패에는 목록에 상태만 표시하므로 이전 결과를 클릭·Enter·검색 결과 일괄 선택으로 확정할 수 없습니다. 성공했지만 결과가 없을 때만 ‘검색 결과가 없습니다.’를, 검색어가 비어 있으면 ‘검색어를 입력하세요.’를 표시합니다.
        </li>
        <li>
          선택한 항목이 다른 검색 결과에 없어도 라벨·태그·제출값을 유지합니다. 저장된 값처럼 아직 검색하지 않은 선택값은 selectedOptions로 라벨을 전달하세요. 검색어 변경·실패·다시 시도만으로는 onValueChange를 호출하지 않습니다.
        </li>
        <li>
          서버에서 비활성으로 확인된 항목은 value에 남고 필드 아래에 제외 안내가 표시됩니다. 해당 항목은 FormData와 필수 검증에서 빠집니다. 다른 항목을 선택하거나 서버에서 다시 활성화하면 안내가 사라집니다.
        </li>
      </ul>
    </Section>
  );
}
