import * as React from "react";
import { Chip, Button, Spinner, Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell, TextField, useDataState } from "@idenflu/idf-ui-react";
import { SearchIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import { projects } from "../projects";
import { DataStateComponentDemo } from "./data-state-component-demo";
import { DataStateQueryDemo } from "./data-state-query-demo";
import { LatestRequestDemo } from "./latest-request-demo";
import { RequestFeedback } from "./request-feedback";
import { APIReference } from "./api-reference";

export function DataStatesPattern() {
  const outcome = React.useRef<'success' | 'error' | 'empty'>('success');
  const load = React.useCallback(async (signal:AbortSignal) => {
    const next = outcome.current;
    await new Promise<void>((resolve,reject) => {
      if (signal.aborted) { reject(new Error('조회 취소')); return; }
      const cancel = () => { clearTimeout(timer); reject(new Error('조회 취소')); };
      const timer = setTimeout(() => { signal.removeEventListener('abort',cancel); resolve(); },350);
      signal.addEventListener('abort',cancel,{once:true});
    });
    if (next === 'error') throw new Error('일시적인 오류로 프로젝트를 불러오지 못했습니다.');
    return next === 'empty' ? [] : projects;
  },[]);
  const state = useDataState({load, initialItems:projects, matches:(item,query) => `${item.name} ${item.team}`.includes(query)});
  const search = React.useRef<HTMLInputElement>(null);
  const results = React.useRef<HTMLDivElement>(null);
  const stateAction = React.useRef<HTMLButtonElement>(null);
  const restoreFocus = React.useRef(false);
  // A state panel's button disappears while its request runs. When the request settles,
  // move focus to the next step only if focus was left on the page body meanwhile.
  React.useEffect(() => {
    if (state.status === 'loading' || !restoreFocus.current) return;
    restoreFocus.current = false;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    (state.status === 'success' ? results.current : stateAction.current)?.focus();
  },[state.status]);
  const run = (next:'success' | 'error' | 'empty') => { outcome.current = next; void state.reload(); };
  const recover = (event:React.MouseEvent<HTMLButtonElement>) => {
    restoreFocus.current = event.currentTarget === document.activeElement;
    run('success');
  };
  const clearSearch = () => { state.setQuery(''); search.current?.focus(); };
  const statusText = {loading:'프로젝트를 불러오는 중입니다.',error:'프로젝트를 조회하지 못했습니다.',empty:'등록된 프로젝트가 없습니다.','no-results':'검색 결과가 없습니다.',success:`${state.visibleItems.length}개 프로젝트를 표시합니다.`}[state.status];
  return <>
    <Section title="목록의 전체 상태" description="정상 조회·실패·빈 목록을 직접 전환합니다. 예제 데이터는 이 화면에서만 처리됩니다.">
      <div className="site-row"><Button onClick={() => run('success')}>정상 조회</Button><Button variant="outline" onClick={() => run('error')}>조회 실패</Button><Button variant="outline" onClick={() => run('empty')}>빈 목록</Button></div>
      <div className="react-pattern-state" aria-busy={state.status === 'loading'} data-state={state.status}>
        <TextField ref={search} label="프로젝트 검색" type="search" prefix={<SearchIcon />} prefixDecorative placeholder="프로젝트 또는 팀 검색" value={state.query} onChange={event => state.setQuery(event.target.value)} />
        <p className="component-helper" role="status">{statusText}</p>
        {state.status === 'loading' && <div className="data-state-panel react-pattern-state" aria-hidden="true"><Spinner /></div>}
        {state.status === 'error' && <div className="data-state-panel react-pattern-state"><h3 className="site-example-title">조회하지 못했습니다</h3><p>일시적인 오류가 발생했습니다. 다시 시도해주세요.</p><div><Button ref={stateAction} onClick={recover}>다시 시도</Button></div></div>}
        {state.status === 'empty' && <div className="data-state-panel react-pattern-state"><h3 className="site-example-title">등록된 프로젝트가 없습니다</h3><p>첫 프로젝트를 등록하면 여기에 표시됩니다.</p><div><Button ref={stateAction} variant="outline" onClick={recover}>예제 데이터 불러오기</Button></div></div>}
        {state.status === 'no-results' && <div className="data-state-panel react-pattern-state"><h3 className="site-example-title">검색 결과가 없습니다</h3><p>검색어를 바꾸거나 초기화하세요.</p><div><Button ref={stateAction} variant="outline" onClick={clearSearch}>검색 초기화</Button></div></div>}
        {state.status === 'success' && <TableContainer ref={results} label="프로젝트 조회 결과"><Table><caption className="sr-only">프로젝트 조회 결과</caption><TableHeader><TableRow><TableHeaderCell scope="col">프로젝트</TableHeaderCell><TableHeaderCell scope="col">담당 팀</TableHeaderCell><TableHeaderCell scope="col">상태</TableHeaderCell></TableRow></TableHeader><TableBody>{state.visibleItems.map(item => <TableRow key={item.id}><TableCell>{item.name}</TableCell><TableCell>{item.team}</TableCell><TableCell><Chip color={item.status === '진행 중' || item.status === '검토 중' ? 'info' : 'neutral'}>{item.status}</Chip></TableCell></TableRow>)}</TableBody></Table></TableContainer>}
      </div>
    </Section>
    <Section title="적용 기준" description="최초 데이터 없음에는 등록 행동을, 검색 결과 없음에는 검색 초기화를 제공합니다."><p>오류를 빈 목록과 구분하고 재시도할 수 있게 안내합니다. 조회 중에는 상태 문구와 aria-busy를 함께 갱신하고, 새 요청이 시작되면 이전 요청을 취소합니다. 상태는 문구 하나로만 알립니다. 스피너와 오류 안내까지 따로 알리면 같은 상태를 여러 번 읽습니다.</p><p>빈 화면의 문구와 버튼, 크기를 정하는 기준은 <a href="#/components/empty-state">EmptyState</a>에서 확인합니다.</p></Section>
    <RequestFeedback />
    <DataStateComponentDemo />
    <DataStateQueryDemo />
    <LatestRequestDemo />
    <APIReference />
  </>;
}

export const usage = `const search = useRef<HTMLInputElement>(null);
const results = useRef<HTMLDivElement>(null);
const stateAction = useRef<HTMLButtonElement>(null);
const restoreFocus = useRef(false);
const state = useDataState({
  load: loadProjects, // AbortSignal을 전달받습니다.
  initialItems: [],
  matches: (item, query) => item.name.includes(query),
});

// 상태 안내의 버튼은 조회 중 사라집니다. 응답이 오면 다음 작업 위치로 포커스를 옮기고,
// 그사이 사용자가 다른 곳으로 이동했다면 그대로 둡니다.
useEffect(() => {
  if (state.status === "loading" || !restoreFocus.current) return;
  restoreFocus.current = false;
  const active = document.activeElement;
  if (active && active !== document.body) return;
  (state.status === "success" ? results.current : stateAction.current)?.focus();
}, [state.status]);

const retry = (event: React.MouseEvent<HTMLButtonElement>) => {
  restoreFocus.current = event.currentTarget === document.activeElement;
  void state.reload();
};
const clearSearch = () => {
  state.setQuery("");
  search.current?.focus();
};

// state.status: loading | error | empty | no-results | success
<TextField ref={search} label="프로젝트 검색" value={state.query}
           onChange={event => state.setQuery(event.target.value)} />
{state.status === "error" && <Button ref={stateAction} onClick={retry}>다시 시도</Button>}
{state.status === "no-results" && <Button ref={stateAction} onClick={clearSearch}>검색 초기화</Button>}
{state.status === "success" && <TableContainer ref={results} label="프로젝트 조회 결과">…</TableContainer>}`;
