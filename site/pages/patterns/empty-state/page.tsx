import * as React from "react";
import { Button, Card, EmptyState, Icon, List, ListItem, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ButtonLink } from "../../../components/ButtonLink";
import { projects } from "../projects";

export function EmptyStatePattern() {
  const [query,setQuery] = React.useState('모바일 앱');
  const input = React.useRef<HTMLInputElement>(null);
  const visible = projects.filter(item => item.name.includes(query.trim()));
  return <>
    <Section title="데이터 없음" description="처음 방문한 화면에서는 아직 데이터가 없는 이유와 다음 행동을 함께 안내합니다.">
      <Card><EmptyState icon={<Icon name="grid" />} title="아직 프로젝트가 없습니다" description="첫 프로젝트를 만들고 작업을 시작해 보세요." actions={<ButtonLink href="#/patterns/form/project"><Icon name="plus" />프로젝트 만들기</ButtonLink>} /></Card>
      <p>속성과 크기는 <a href="#/components/empty-state">EmptyState</a> 문서에서, 조회 상태와 함께 관리하는 방법은 <a href="#/patterns/data-states">데이터 상태</a>에서 확인합니다.</p>
    </Section>
    <Section title="검색 결과 없음" description="검색어를 바꾸거나 초기화하면 목록을 다시 표시합니다. 결과 수는 항상 표시되는 상태 문구로 알립니다.">
      <TextField ref={input} label="프로젝트 검색" type="search" value={query} onChange={event => setQuery(event.target.value)} prefix={<Icon name="search" />} prefixDecorative />
      <p role="status" className="component-helper">{visible.length ? `${visible.length}개 프로젝트` : '검색 결과가 없습니다.'}</p>
      {!visible.length ? <Card><EmptyState icon={<Icon name="search" />} title="검색 결과가 없습니다" description="검색어를 바꾸거나 필터를 확인해 주세요." actions={<Button variant="outline" onClick={() => { setQuery(''); input.current?.focus(); }}>검색 초기화</Button>} /></Card> : <List>{visible.map(item => <ListItem key={item.id}>{item.name}</ListItem>)}</List>}
    </Section>
    <Section id="empty-state-pattern-permission" numbered={false} title="권한 없음" description="데이터가 없는 것과 구분되도록 볼 수 없는 이유와 권한을 요청할 곳을 알려줍니다.">
      <Card><EmptyState icon={<Icon name="lock" />} title="이 프로젝트를 볼 권한이 없습니다" description="프로젝트 관리자에게 조회 권한을 요청하세요." /></Card>
    </Section>
  </>;
}

export const usage = `import { Button, Card, EmptyState, Icon } from '@idenflu/idf-ui-react';

<Card>
  <EmptyState
    icon={<Icon name="grid" />}
    title="아직 프로젝트가 없습니다"
    description="첫 프로젝트를 만들고 작업을 시작해 보세요."
    actions={<Button onClick={openProjectForm}><Icon name="plus" />프로젝트 만들기</Button>}
  />
</Card>`;
