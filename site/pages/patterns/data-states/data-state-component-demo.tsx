import * as React from "react";
import { DataState, Segmented } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

type Outcome = "success" | "error" | "empty";
type Member = { id: string; name: string; team: string };

const members: readonly Member[] = [
  { id: "kim", name: "김하늘", team: "디자인" },
  { id: "lee", name: "이도윤", team: "개발" },
  { id: "park", name: "박서연", team: "운영" },
];

const outcomes = [
  { value: "success", label: "정상 응답" },
  { value: "error", label: "오류 응답" },
  { value: "empty", label: "빈 응답" },
] as const;

/** Resolves after the delay unless the request is replaced or the example unmounts. */
function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Error("조회 취소"));
    const cancel = () => {
      clearTimeout(timer);
      reject(new Error("조회 취소"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, ms);
    signal.addEventListener("abort", cancel, { once: true });
  });
}

const dataStateExample = `import { useCallback, useState } from 'react';
import { DataState, Segmented } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Outcome = 'success' | 'error' | 'empty';
type Member = { id: string; name: string; team: string };

const members: readonly Member[] = [
  { id: 'kim', name: '김하늘', team: '디자인' },
  { id: 'lee', name: '이도윤', team: '개발' },
  { id: 'park', name: '박서연', team: '운영' },
];

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Error('조회 취소'));
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('조회 취소')); }, { once: true });
  });
}

export function DataStateExample() {
  const [outcome, setOutcome] = useState<Outcome>('success');
  // 실제 화면에서는 API 요청에 signal을 전달합니다.
  const load = useCallback(async (signal: AbortSignal) => {
    await wait(600, signal);
    if (outcome === 'error') throw new Error('팀원 목록을 불러오지 못했습니다.');
    return outcome === 'empty' ? [] : members;
  }, [outcome]);

  return <div style={{ display: 'grid', gap: 16, maxWidth: 480 }}>
    <Segmented label="다음 조회 결과" value={outcome}
      onValueChange={value => setOutcome(value as Outcome)}
      options={[
        { value: 'success', label: '정상 응답' },
        { value: 'error', label: '오류 응답' },
        { value: 'empty', label: '빈 응답' },
      ]} />
    <DataState
      load={load}
      initialItems={members}
      searchLabel="팀원 검색"
      matches={(member, query) => \`\${member.name} \${member.team}\`.includes(query)}
      getKey={member => member.id}
      renderItem={member => \`\${member.name} · \${member.team}\`}
    />
  </div>;
}`;

/** Demonstrates the public DataState component: search, status text, one action and the result list. */
export function DataStateComponentDemo() {
  const [outcome, setOutcome] = React.useState<Outcome>("success");
  const load = React.useCallback(
    async (signal: AbortSignal) => {
      await wait(600, signal);
      if (outcome === "error") throw new Error("팀원 목록을 불러오지 못했습니다.");
      return outcome === "empty" ? [] : members;
    },
    [outcome]
  );
  return (
    <Section
      id="data-state-component"
      title="DataState 컴포넌트"
      description="검색 필드, 상태 문구, 동작 버튼과 목록을 한 번에 구성합니다. 다음 조회 결과를 고른 뒤 DataState의 버튼으로 요청합니다."
    >
      <ExampleFrame language="tsx" label="DataState 예시 코드" code={dataStateExample}>
        <div className="site-stack" data-data-state-example>
          <Segmented
            label="다음 조회 결과"
            value={outcome}
            onValueChange={(value) => setOutcome(value as Outcome)}
            options={outcomes}
          />
          <DataState
            load={load}
            initialItems={members}
            searchLabel="팀원 검색"
            matches={(member, query) => `${member.name} ${member.team}`.includes(query)}
            getKey={(member) => member.id}
            renderItem={(member) => `${member.name} · ${member.team}`}
          />
        </div>
      </ExampleFrame>
      <ul className="site-stack">
        <li>동작 버튼은 상태에 따라 새로고침, 다시 시도, 목록 불러오기, 검색 초기화로 바뀌고 같은 위치를 유지합니다.</li>
        <li>요청 중에는 버튼이 로딩 상태가 되어 중복 요청을 막고, 요청이 끝나면 키보드 포커스를 버튼으로 되돌립니다.</li>
        <li>검색 초기화는 검색어를 지우고 검색 필드로 포커스를 옮깁니다. 검색 필드의 지우기 버튼도 사용할 수 있습니다.</li>
      </ul>
    </Section>
  );
}
