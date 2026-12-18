import * as React from "react";
import { Button, Icon, List, ListItem, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ButtonLink } from "../../../components/ButtonLink";
import { projects } from "../projects";

export function EmptyStatePattern() {
  const [query,setQuery] = React.useState('모바일 앱');
  const visible = projects.filter(item => item.name.includes(query.trim()));
  return <>
    <Section title="데이터 없음" description="처음 방문한 화면에서는 아직 데이터가 없는 이유와 다음 행동을 함께 안내합니다.">
      <div className="empty-example react-pattern-empty"><Icon name="grid" size={32} className="empty-icon" /><h3>아직 프로젝트가 없어요</h3><p>첫 프로젝트를 만들고 작업을 시작해보세요.</p><ButtonLink href="#/patterns/form/project"><Icon name="plus" />프로젝트 만들기</ButtonLink></div>
    </Section>
    <Section title="검색 결과 없음" description="검색어를 바꾸거나 초기화하면 목록을 다시 표시합니다.">
      <TextField label="프로젝트 검색" type="search" value={query} onChange={event => setQuery(event.target.value)} prefix={<Icon name="search" />} prefixDecorative />
      <p role="status" className="component-helper">{visible.length ? `${visible.length}개 프로젝트` : '검색 결과가 없습니다.'}</p>
      {!visible.length ? <div className="empty-example react-pattern-empty"><Icon name="search" size={32} className="empty-icon" /><h3>검색 결과가 없습니다</h3><p>검색어를 바꾸거나 필터를 확인해주세요.</p><div><Button variant="outline" onClick={() => setQuery('')}>검색 초기화</Button></div></div> : <List>{visible.map(item => <ListItem key={item.id}>{item.name}</ListItem>)}</List>}
    </Section>
  </>;
}

export const usage = '<div>\n  <h3>아직 프로젝트가 없어요</h3>\n  <p>첫 프로젝트를 만들고 작업을 시작해보세요.</p>\n  <Button onClick={openProjectForm}>프로젝트 만들기</Button>\n</div>';
