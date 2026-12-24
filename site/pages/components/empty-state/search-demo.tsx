import * as React from "react";
import { Box, Button, EmptyState, List, ListItem, TextField } from "@idenflu/idf-ui-react";
import { SearchIcon } from "@idenflu/idf-ui-react/icons";

const teams = ["디자인팀", "개발팀", "품질관리팀", "물류운영팀"];

/** The status text stays mounted, so only its change is announced while focus stays in the field. */
export function SearchAnnouncementDemo() {
  const [query, setQuery] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null);
  const visible = teams.filter((team) => team.includes(query.trim()));
  return (
    <Box display="grid" gap={12} maxWidth={480}>
      <TextField
        ref={input}
        type="search"
        label="팀 검색"
        placeholder="예: 영업"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p role="status" className="component-helper">
        {visible.length ? `팀 ${visible.length}개` : "검색 결과가 없습니다."}
      </p>
      {visible.length ? (
        <List>
          {visible.map((team) => (
            <ListItem key={team}>{team}</ListItem>
          ))}
        </List>
      ) : (
        <EmptyState
          size="sm"
          icon={<SearchIcon />}
          title="조건에 맞는 팀이 없습니다"
          description="팀 이름의 일부만 입력해 보세요."
          actions={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                input.current?.focus();
              }}
            >
              검색 초기화
            </Button>
          }
        />
      )}
    </Box>
  );
}

export const searchCode = `import { useRef, useState } from 'react';
import { Box, Button, Caption, EmptyState, List, ListItem, TextField } from '@idenflu/idf-ui-react';
import { SearchIcon } from '@idenflu/idf-ui-react/icons';

const teams = ['디자인팀', '개발팀', '품질관리팀', '물류운영팀'];

export function TeamSearch() {
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const visible = teams.filter(team => team.includes(query.trim()));
  return (
    <Box display="grid" gap={12} maxWidth={480}>
      <TextField ref={input} type="search" label="팀 검색" placeholder="예: 영업"
                 value={query} onChange={event => setQuery(event.target.value)} />
      {/* 항상 표시되는 요소의 문구만 바꿔야 스크린리더가 변경을 읽습니다. */}
      <Caption as="p" role="status">
        {visible.length ? \`팀 \${visible.length}개\` : '검색 결과가 없습니다.'}
      </Caption>
      {visible.length ? (
        <List>{visible.map(team => <ListItem key={team}>{team}</ListItem>)}</List>
      ) : (
        <EmptyState
          size="sm"
          icon={<SearchIcon />}
          title="조건에 맞는 팀이 없습니다"
          description="팀 이름의 일부만 입력해 보세요."
          actions={
            // 누른 버튼이 사라지므로 포커스를 검색 필드로 옮깁니다.
            <Button variant="outline" onClick={() => { setQuery(''); input.current?.focus(); }}>
              검색 초기화
            </Button>
          }
        />
      )}
    </Box>
  );
}`;
