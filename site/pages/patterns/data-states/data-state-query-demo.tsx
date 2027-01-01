import * as React from "react";
import { Button, DataState } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

type Member = { id: string; name: string; team: string };

const members: readonly Member[] = [
  { id: "kim", name: "김하늘", team: "디자인" },
  { id: "lee", name: "이도윤", team: "개발" },
  { id: "park", name: "박서연", team: "운영" },
  { id: "choi", name: "최유진", team: "개발" },
];
const teams = ["디자인", "개발", "운영"];

const queryExample = `import { useCallback, useState } from 'react';
import { Button, DataState } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Member = { id: string; name: string; team: string };

const members: readonly Member[] = [
  { id: 'kim', name: '김하늘', team: '디자인' },
  { id: 'lee', name: '이도윤', team: '개발' },
  { id: 'park', name: '박서연', team: '운영' },
  { id: 'choi', name: '최유진', team: '개발' },
];

export function DataStateQueryExample() {
  // 실제 화면에서는 주소의 검색 매개변수 같은 앱 상태와 연결합니다.
  const [query, setQuery] = useState('개발');
  const load = useCallback(async () => members, []);
  return <div style={{ display: 'grid', gap: 16, maxWidth: 480 }}>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {['디자인', '개발', '운영'].map(team => (
        <Button key={team} size="sm" variant="outline" color="secondary"
          aria-pressed={query === team} onClick={() => setQuery(team)}>{team}</Button>
      ))}
    </div>
    <DataState
      load={load}
      initialItems={members}
      searchLabel="팀원 검색"
      query={query}
      onQueryChange={setQuery}
      matches={(member, value) => \`\${member.name} \${member.team}\`.includes(value)}
      getKey={member => member.id}
      renderItem={member => \`\${member.name} · \${member.team}\`}
    />
  </div>;
}`;

/** The search text lives in the page: team shortcuts and the DataState field edit the same query. */
export function DataStateQueryDemo() {
  const [query, setQuery] = React.useState("개발");
  const load = React.useCallback(async () => members, []);
  return (
    <Section
      id="data-state-query"
      title="검색어 제어"
      description="query와 onQueryChange로 검색어를 앱 상태와 맞춥니다. 팀 버튼을 누르거나 검색 필드를 고치면 같은 검색어가 바뀌고, 검색 초기화도 onQueryChange로 전달됩니다."
    >
      <ExampleFrame language="tsx" label="DataState 검색어 제어 예시 코드" code={queryExample}>
        <div className="site-stack" data-data-state-query-example>
          <div className="site-row" role="group" aria-label="팀 바로 찾기">
            {teams.map((team) => (
              <Button
                key={team}
                size="sm"
                variant="outline"
                color="secondary"
                aria-pressed={query === team}
                onClick={() => setQuery(team)}
              >
                {team}
              </Button>
            ))}
          </div>
          <DataState
            load={load}
            initialItems={members}
            searchLabel="팀원 검색"
            query={query}
            onQueryChange={setQuery}
            matches={(member, value) => `${member.name} ${member.team}`.includes(value)}
            getKey={(member) => member.id}
            renderItem={(member) => `${member.name} · ${member.team}`}
          />
          <p className="site-caption">앱 상태의 검색어: {query ? `“${query}”` : "없음"}</p>
        </div>
      </ExampleFrame>
    </Section>
  );
}
