import * as React from "react";
import {
  Button,
  CodeBlock,
  FilterBar,
  MultiSelect,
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
import { RotateIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import {
  defaultCriteria,
  filterProjects,
  optionLabel,
  sameCriteria,
  statusOptions,
  teamOptions,
  type ProjectCriteria,
} from "./sample-data";

const statusPrefix = "status:";

/** Conditions of the last successful query, as FilterBar summary items. */
export function appliedProjectFilters(criteria: ProjectCriteria): FilterBarFilter[] {
  return [
    ...(criteria.keyword
      ? [{ id: "keyword", label: "검색어", value: criteria.keyword }]
      : []),
    ...(criteria.team !== "all"
      ? [{ id: "team", label: "담당 팀", value: optionLabel(teamOptions, criteria.team) }]
      : []),
    ...statusOptions
      .filter((option) => criteria.statuses.includes(option.value))
      .map((option) => ({
        id: `${statusPrefix}${option.value}`,
        label: "상태",
        value: option.label,
      })),
  ];
}

export function SubmitFilterDemo() {
  const [keyword, setKeyword] = React.useState(defaultCriteria.keyword);
  const [team, setTeam] = React.useState(defaultCriteria.team);
  const [statuses, setStatuses] = React.useState<string[]>(defaultCriteria.statuses);
  const [applied, setApplied] = React.useState<ProjectCriteria>(defaultCriteria);
  const [loading, setLoading] = React.useState(false);
  const [queries, setQueries] = React.useState(0);
  const timer = React.useRef<number | null>(null);
  React.useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    []
  );

  // One query at a time. The summary changes only when the query succeeds.
  const query = (next: ProjectCriteria) => {
    if (timer.current !== null) return false;
    setLoading(true);
    setQueries((count) => count + 1);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setApplied(next);
      setLoading(false);
    }, 600);
    return true;
  };
  const search = () => {
    query({ keyword: keyword.trim(), team, statuses });
  };
  // Removing a condition queries the other applied conditions, not the fields being edited.
  const remove = (filter: FilterBarFilter) => {
    const status = filter.id.startsWith(statusPrefix)
      ? filter.id.slice(statusPrefix.length)
      : null;
    const next = {
      keyword: filter.id === "keyword" ? "" : applied.keyword,
      team: filter.id === "team" ? "all" : applied.team,
      statuses: applied.statuses.filter((value) => value !== status),
    };
    if (!query(next)) return;
    if (filter.id === "keyword" && keyword.trim() === applied.keyword) setKeyword("");
    if (filter.id === "team" && team === applied.team) setTeam("all");
    if (status) setStatuses((current) => current.filter((value) => value !== status));
  };
  // The screen decides the defaults. Results that already use them are not queried again.
  const reset = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
      setLoading(false);
    }
    setKeyword(defaultCriteria.keyword);
    setTeam(defaultCriteria.team);
    setStatuses(defaultCriteria.statuses);
    if (!sameCriteria(applied, defaultCriteria)) query(defaultCriteria);
  };

  const rows = filterProjects(applied);
  const edited = !sameCriteria({ keyword: keyword.trim(), team, statuses }, applied);
  return (
    <Section
      id="filter-bar-submit"
      title="조회한 조건 표시"
      description="조건을 편집한 뒤 Enter나 검색으로 적용합니다. 결과와 적용된 조건은 조회가 끝난 뒤에만 바뀝니다. 상태 필드에서 ×를 누르면 선택만 지우고, 적용된 조건의 ×를 누르면 해당 조건을 빼고 다시 조회합니다."
    >
      <style>{".project-filter-status { --ids-text-muted: var(--ids-text); }"}</style>
      <FilterBar
        classNames={{ fields: "project-filter-fields", actions: "project-filter-actions" }}
        label="프로젝트 검색"
        onSubmit={search}
        filters={appliedProjectFilters(applied)}
        filtersLabel="적용된 조건"
        onFilterRemove={remove}
        actions={
          <>
            <Button variant="outline" onClick={reset}>
              <RotateIcon />
              초기화
            </Button>
            <Button type="submit" loading={loading}>
              <SearchIcon />
              검색
            </Button>
          </>
        }
      >
        <TextField
          label="프로젝트명"
          type="search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="이름 또는 ID"
          autoComplete="off"
        />
        <Select label="담당 팀" value={team} onValueChange={setTeam} options={teamOptions} />
        <MultiSelect
          classNames={{ trigger: "project-filter-status" }}
          label="상태"
          value={statuses}
          onValueChange={setStatuses}
          options={statusOptions}
          placeholder="전체 상태"
          presentation="inline"
          clearable={statuses.length > 0}
        />
      </FilterBar>
      <p className="component-helper" role="status">
        {loading
          ? `조회 중… · 조회 ${queries}회`
          : `조회 ${queries}회 · 결과 ${rows.length}건${
              edited ? " · 편집한 조건은 아직 적용하지 않았습니다." : ""
            }`}
      </p>
      <ProjectResults rows={rows} label="조회한 프로젝트" />
      <CodeBlock
        language="tsx"
        copy
        aria-label="조회한 조건을 표시하는 FilterBar 코드"
        code={submitFilterUsage}
      />
    </Section>
  );
}

export function ProjectResults({
  rows,
  label,
}: {
  rows: ReturnType<typeof filterProjects>;
  label: string;
}) {
  return (
    <TableContainer label={label}>
      <Table size="sm">
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
            <TableHeaderCell scope="col">담당 팀</TableHeaderCell>
            <TableHeaderCell scope="col">상태</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length ? (
            rows.map((project) => (
              <TableRow key={project.id}>
                <TableHeaderCell scope="row">{project.name}</TableHeaderCell>
                <TableCell>{optionLabel(teamOptions, project.team)}</TableCell>
                <TableCell>{optionLabel(statusOptions, project.status)}</TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={3}>조건에 맞는 프로젝트가 없습니다.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export const submitFilterUsage = `import { useEffect, useRef, useState } from 'react';
import { Button, FilterBar, MultiSelect, Select, TextField,
         type FilterBarFilter } from '@idenflu/idf-ui-react';
import { RotateIcon, SearchIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

type Criteria = { keyword: string; team: string; statuses: string[] };
const defaults: Criteria = { keyword: '', team: 'all', statuses: [] };
const teams = [{ value: 'all', label: '전체 팀' }, { value: 'product', label: '프로덕트 디자인' },
               { value: 'platform', label: '플랫폼 개발' }];
const statuses = [{ value: 'active', label: '진행 중' }, { value: 'review', label: '검토 중' },
                  { value: 'done', label: '완료' }];
const label = (options: { value: string; label: string }[], value: string) =>
  options.find(option => option.value === value)?.label ?? value;
const same = (a: Criteria, b: Criteria) => JSON.stringify(a) === JSON.stringify(b);

export function ProjectSearch({ fetchProjects }: { fetchProjects: (criteria: Criteria) => Promise<void> }) {
  // Fields hold the conditions being edited; applied holds the last successful query.
  const [keyword, setKeyword] = useState(defaults.keyword);
  const [team, setTeam] = useState(defaults.team);
  const [selected, setSelected] = useState<string[]>(defaults.statuses);
  const [applied, setApplied] = useState<Criteria>(defaults);
  const [loading, setLoading] = useState(false);
  const request = useRef(0), pending = useRef(false);
  useEffect(() => () => { request.current++; }, []);

  // One query at a time; the summary changes only when it succeeds.
  const query = (next: Criteria) => {
    if (pending.current) return false;
    const id = ++request.current;
    pending.current = true;
    setLoading(true);
    fetchProjects(next)
      .then(() => { if (id === request.current) setApplied(next); })
      .finally(() => {
        if (id !== request.current) return;
        pending.current = false;
        setLoading(false);
      });
    return true;
  };
  const remove = (filter: FilterBarFilter) => {
    const status = filter.id.startsWith('status:') ? filter.id.slice(7) : null;
    const queried = query({
      keyword: filter.id === 'keyword' ? '' : applied.keyword,
      team: filter.id === 'team' ? 'all' : applied.team,
      statuses: applied.statuses.filter(value => value !== status),
    });
    if (!queried) return;
    if (filter.id === 'keyword' && keyword.trim() === applied.keyword) setKeyword('');
    if (filter.id === 'team' && team === applied.team) setTeam('all');
    if (status) setSelected(current => current.filter(value => value !== status));
  };
  // Defaults come from the screen; results that already use them are not queried again.
  const reset = () => {
    request.current++;
    pending.current = false;
    setLoading(false);
    setKeyword(defaults.keyword);
    setTeam(defaults.team);
    setSelected(defaults.statuses);
    if (!same(applied, defaults)) query(defaults);
  };
  const filters: FilterBarFilter[] = [
    ...(applied.keyword ? [{ id: 'keyword', label: '검색어', value: applied.keyword }] : []),
    ...(applied.team !== 'all' ? [{ id: 'team', label: '담당 팀', value: label(teams, applied.team) }] : []),
    ...applied.statuses.map(value => ({ id: 'status:' + value, label: '상태', value: label(statuses, value) })),
  ];

  return (
    <>
      <style>{".project-filter-status { --ids-text-muted: var(--ids-text); }"}</style>
      <FilterBar label="프로젝트 검색"
                 classNames={{ fields: "project-filter-fields", actions: "project-filter-actions" }}
                 onSubmit={() => query({ keyword: keyword.trim(), team, statuses: selected })}
                 filters={filters} filtersLabel="적용된 조건" onFilterRemove={remove}
                 actions={<>
                   <Button variant="outline" onClick={reset}><RotateIcon />초기화</Button>
                   <Button type="submit" loading={loading}><SearchIcon />검색</Button>
                 </>}>
        <TextField label="프로젝트명" type="search" value={keyword}
                   onChange={event => setKeyword(event.target.value)} />
        <Select label="담당 팀" value={team} onValueChange={setTeam} options={teams} />
        <MultiSelect classNames={{ trigger: "project-filter-status" }} label="상태" value={selected} onValueChange={setSelected}
                     options={statuses} placeholder="전체 상태"
                     presentation="inline" clearable={selected.length > 0} />
      </FilterBar>
    </>
  );
}`;
