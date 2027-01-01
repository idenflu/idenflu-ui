import * as React from "react";
import {
  FilterBar,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TextField,
  type FilterBarFilter,
} from "@idenflu/idf-ui-react";
import { SearchIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { members, optionLabel, teamOptions } from "./sample-data";

export function LiveFilterDemo() {
  const [query, setQuery] = React.useState("");
  const [team, setTeam] = React.useState("all");
  // The list follows the fields, so the applied conditions are the field values.
  const keyword = query.trim();
  const visible = members.filter(
    (member) =>
      `${member.name} ${member.email}`
        .toLocaleLowerCase()
        .includes(keyword.toLocaleLowerCase()) &&
      (team === "all" || member.team === team)
  );
  const filters: FilterBarFilter[] = [
    ...(keyword ? [{ id: "query", label: "검색어", value: keyword }] : []),
    ...(team !== "all"
      ? [{ id: "team", label: "소속 팀", value: optionLabel(teamOptions, team) }]
      : []),
  ];
  return (
    <Section
      id="filter-bar-live"
      title="입력 즉시 반영"
      description="onSubmit 없이 사용하면 검색 버튼 없이 값을 바꿀 때마다 목록이 바뀝니다. Enter는 아무것도 제출하지 않고, 필터 초기화는 두 조건을 한 번에 기본값으로 되돌립니다."
    >
      <ExampleFrame language="tsx" label="입력 즉시 반영하는 FilterBar 코드" code={liveFilterUsage}>
        <FilterBar
          label="멤버 필터"
          filters={filters}
          filtersLabel="적용된 조건"
          onFilterRemove={(filter) =>
            filter.id === "query" ? setQuery("") : setTeam("all")
          }
          onFiltersClear={() => {
            setQuery("");
            setTeam("all");
          }}
        >
          <TextField
            label="멤버 검색"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            prefix={<SearchIcon />}
            prefixDecorative
            placeholder="이름 또는 이메일"
          />
          <Select label="소속 팀" value={team} onValueChange={setTeam} options={teamOptions} />
        </FilterBar>
        <p className="component-helper" role="status">
          전체 {members.length}명 중 {visible.length}명을 표시합니다.
        </p>
        <TableContainer label="검색한 멤버">
          <Table size="sm">
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">이름</TableHeaderCell>
                <TableHeaderCell scope="col">이메일</TableHeaderCell>
                <TableHeaderCell scope="col">소속 팀</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length ? (
                visible.map((member) => (
                  <TableRow key={member.id}>
                    <TableHeaderCell scope="row">{member.name}</TableHeaderCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>{optionLabel(teamOptions, member.team)}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3}>검색 결과가 없습니다.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </ExampleFrame>
    </Section>
  );
}

export const liveFilterUsage = `import { useState } from 'react';
import { FilterBar, Select, TextField, type FilterBarFilter } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const teams = [{ value: 'all', label: '전체 팀' }, { value: 'product', label: '프로덕트 디자인' },
               { value: 'platform', label: '플랫폼 개발' }];

export function MemberSearch({ members }: { members: { id: string; name: string; email: string; team: string }[] }) {
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState('all');
  const keyword = query.trim();
  const visible = members.filter(member =>
    (member.name + ' ' + member.email).toLowerCase().includes(keyword.toLowerCase()) &&
    (team === 'all' || member.team === team));
  // Without onSubmit the list follows the fields, so the applied conditions are their values.
  const filters: FilterBarFilter[] = [
    ...(keyword ? [{ id: 'query', label: '검색어', value: keyword }] : []),
    ...(team !== 'all' ? [{ id: 'team', label: '소속 팀',
                             value: teams.find(option => option.value === team)?.label ?? team }] : []),
  ];

  return <>
    <FilterBar label="멤버 필터" filters={filters} filtersLabel="적용된 조건"
               onFilterRemove={filter => filter.id === 'query' ? setQuery('') : setTeam('all')}
               onFiltersClear={() => { setQuery(''); setTeam('all'); }}>
      <TextField label="멤버 검색" type="search" value={query}
                 onChange={event => setQuery(event.target.value)} />
      <Select label="소속 팀" value={team} onValueChange={setTeam} options={teams} />
    </FilterBar>
    <p role="status">전체 {members.length}명 중 {visible.length}명을 표시합니다.</p>
  </>;
}`;
